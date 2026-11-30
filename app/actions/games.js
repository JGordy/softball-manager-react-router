import { ID, Permission, Role, Query } from "node-appwrite";
import * as Sentry from "@sentry/react-router";

import {
    createDocument,
    deleteDocument,
    readDocument,
    updateDocument,
    listDocuments,
} from "@/utils/databases.js";
import { combineDateTime } from "@/utils/dateTime";
import { hasBadWords } from "@/utils/badWordsApi";
import { getNotifiableTeamMembers } from "@/utils/teams.js";

import { findOrCreatePark } from "@/actions/parks";
import { findOrCreateOpponent } from "@/actions/opponents";
import { isTrackableOpponent, normalizeOpponentName } from "@/utils/opponents";

import { getTeamMembers } from "@/utils/teams.js";
import { createAdminClient } from "@/utils/appwrite/server";

import { removeEmptyValues } from "./utils/formUtils";

import { updatePlayerAttendance } from "./attendance";
import {
    sendGameFinalNotification,
    sendAwardVoteNotification,
} from "./notifications";
import { generateGameRecapBackground } from "./recap.js";

function computeResult(score, opponentScore) {
    const a = parseInt(String(score).trim(), 10);
    const b = parseInt(String(opponentScore).trim(), 10);

    if (Number.isNaN(a) || Number.isNaN(b)) return undefined;

    if (a > b) return "won";
    if (a < b) return "lost";
    return "tie";
}

/**
 * Resolves `opponent` and `opponentId` fields for createSingleGame / updateGame.
 * Links an existing opponent by ID when its name matches, or finds/creates a
 * team-scoped opponent document when a new name is entered.
 *
 * @param {Object} params
 * @param {string} [params.opponent] - Submitted opponent name.
 * @param {string} [params.opponentId] - Submitted opponent ID (if selected from combobox).
 * @param {string} [params.eventType] - Event type.
 * @param {string} [params.teamId] - Owning team ID.
 * @param {Object} params.client - Session Appwrite client.
 * @returns {Promise<{opponent: string|null, opponentId: string|null}>}
 */
async function resolveOpponentFields({
    opponent,
    opponentId,
    eventType,
    teamId,
    client,
}) {
    if (!isTrackableOpponent({ eventType, opponent })) {
        return {
            opponent: opponent ? String(opponent).trim() : null,
            opponentId: null,
        };
    }

    const cleanName = String(opponent).trim().replace(/\s+/g, " ");
    const normalizedInput = normalizeOpponentName(cleanName);

    if (opponentId && teamId) {
        try {
            const existing = await readDocument(
                "opponents",
                opponentId,
                [],
                client,
            );
            if (
                existing &&
                existing.teamId === teamId &&
                existing.normalizedName === normalizedInput
            ) {
                return {
                    opponent: existing.name,
                    opponentId: existing.$id,
                };
            }
        } catch (_err) {
            // Fall through to findOrCreateOpponent if ID cannot be read
        }
    }

    if (teamId) {
        const oppDoc = await findOrCreateOpponent({
            name: cleanName,
            teamId,
            client,
        });
        if (oppDoc?.$id) {
            return {
                opponent: oppDoc.name,
                opponentId: oppDoc.$id,
            };
        }
    }

    return {
        opponent: cleanName,
        opponentId: null,
    };
}

/**
 * Initializes attendance records for a game based on user default availability preferences.
 */
async function initializeDefaultAttendance(gameId, teamId) {
    if (!teamId) return;

    try {
        const { users } = createAdminClient();
        const memberships = await getTeamMembers({ teamId });

        const memberUserIds = memberships.memberships
            .filter((m) => m.userId)
            .map((m) => m.userId);

        // Fetch all user preferences in parallel
        const prefsResults = await Promise.allSettled(
            memberUserIds.map((userId) =>
                users.getPrefs({ userId }).then((prefs) => ({ userId, prefs })),
            ),
        );

        const adminClient = createAdminClient();
        const attendanceUpdates = [];

        for (const result of prefsResults) {
            if (result.status === "fulfilled") {
                const { userId, prefs } = result.value;
                let defaultAvailability = prefs?.defaultAvailability || {};

                if (typeof defaultAvailability === "string") {
                    try {
                        defaultAvailability = JSON.parse(defaultAvailability);
                    } catch (_e) {
                        defaultAvailability = {};
                    }
                }

                if (defaultAvailability[teamId] === "accepted") {
                    attendanceUpdates.push(
                        updatePlayerAttendance({
                            values: {
                                playerId: userId,
                                status: "accepted",
                                teamId,
                                updatedBy: "system-default",
                            },
                            eventId: gameId,
                            client: adminClient,
                            bypassAuth: true,
                        }),
                    );
                }
            } else {
                console.warn(
                    "Failed to fetch preferences for a user during attendance initialization:",
                    result.reason,
                );
            }
        }

        // Wait for all attendance updates (started above) to complete
        if (attendanceUpdates.length > 0) {
            await Promise.all(attendanceUpdates);
        }
    } catch (error) {
        console.error("Error in initializeDefaultAttendance:", error);
    }
}

export async function createSingleGame({
    values,
    client,
    teamId: passedTeamId,
}) {
    const {
        gameDate,
        gameTime,
        isHomeGame,
        opponent,
        opponentId: submittedOpponentId,
        teamId: valuesTeamId,
        locationDetails,
        eventType,
        ...gameData
    } = values;

    const teamId = passedTeamId || valuesTeamId;

    let parsedLocationDetails = null;
    try {
        parsedLocationDetails = locationDetails
            ? JSON.parse(locationDetails)
            : null;
    } catch (e) {
        console.error("Error parsing locationDetails:", e);
    }

    try {
        if (!client) {
            throw new Error(
                "A constructed 'client' object is strictly required for authorization.",
            );
        }
        // Check opponent name for inappropriate language
        if (opponent && (await hasBadWords(opponent))) {
            return {
                success: false,
                status: 400,
                message:
                    "Opponent name contains inappropriate language. Please choose a different name.",
            };
        }

        let parkId = null;
        let location = gameData.location || null;

        if (parsedLocationDetails?.placeId) {
            const parkResponse = await findOrCreatePark({
                values: parsedLocationDetails,
                placeId: parsedLocationDetails.placeId,
                client: client,
            });

            if (parkResponse) {
                parkId = parkResponse.$id;
            }
        }

        // If location matches season location, don't persist it at the game level
        if (values.seasonId && location) {
            try {
                const season = await readDocument(
                    "seasons",
                    values.seasonId,
                    [],
                    client,
                );
                if (season?.location === location) {
                    location = null;
                    parkId = null;
                }
            } catch (e) {
                console.error("Error fetching season for location check:", e);
            }
        }

        const permissions = teamId
            ? [
                  Permission.read(Role.team(teamId)), // Team members can read
                  Permission.update(Role.team(teamId, "scorekeeper")), //  Scorekeepers, Managers, and Owners can update
                  Permission.delete(Role.team(teamId, "manager")), // Managers, and Owners can delete
              ]
            : [];

        const updatedGameDate = combineDateTime(
            gameDate,
            gameTime,
            values.timeZone,
        );

        if (!updatedGameDate) {
            return {
                success: false,
                status: 400,
                message: "Game date and start time are required.",
            };
        }

        const resolvedSeasonId = values.seasonId || null;

        const { opponent: resolvedOpponent, opponentId: resolvedOpponentId } =
            await resolveOpponentFields({
                opponent,
                opponentId: submittedOpponentId,
                eventType,
                teamId,
                client,
            });

        const updatedGameData = {
            ...gameData,
            location,
            isHomeGame: isHomeGame === "true",
            gameDate: updatedGameDate,
            opponent: resolvedOpponent,
            ...(resolvedOpponentId && {
                opponentId: resolvedOpponentId,
            }),
            teamId,
            parkId,
            eventType: eventType || "game",
            seasonId: resolvedSeasonId,
            seasons: resolvedSeasonId,
        };

        const createdGame = await createDocument(
            "games",
            ID.unique(),
            updatedGameData,
            permissions,
            client,
        );

        // Initialize attendance based on user defaults
        await initializeDefaultAttendance(createdGame.$id, teamId);

        return {
            response: { game: createdGame },
            status: 201,
            success: true,
            message: "Game created successfully!",
            event: {
                name: "game-created",
                data: {
                    gameId: createdGame.$id,
                },
            },
        };
    } catch (error) {
        console.error("Error creating game:", error);
        Sentry.captureException(error, {
            tags: { action: "createSingleGame" },
            extra: { teamId, seasonId: values?.seasonId },
        });
        return {
            success: false,
            status: error?.code || 500,
            message: "Failed to create game. Please try again.",
        };
    }
}

export async function createGames({ values, client }) {
    const { games: generatedGames, timeZone } = values;
    let games = JSON.parse(generatedGames);

    // Get teamId from the first game (all games have the same teamId)
    const teamId = games[0]?.teamId;

    try {
        if (!client) {
            throw new Error(
                "A constructed 'client' object is strictly required for authorization.",
            );
        }
        const permissions = teamId
            ? [
                  Permission.read(Role.team(teamId)), // Team members can read
                  Permission.update(Role.team(teamId, "scorekeeper")), //  Scorekeepers, Managers, and Owners can update
                  Permission.delete(Role.team(teamId, "manager")), // Managers, and Owners can delete
              ]
            : [];

        const createdGames = [];

        for (const game of games) {
            const createdGame = await createDocument(
                "games",
                ID.unique(),
                {
                    ...game,
                    teamId,
                    timeZone,
                    // Ensure both seasonId and seasons are set
                    seasonId: game.seasonId || game.seasons,
                    seasons: game.seasons || game.seasonId,
                },
                permissions,
                client,
            );

            createdGames.push(createdGame);
        }

        // Initialize attendance for all created games in parallel
        if (teamId) {
            await Promise.all(
                createdGames.map((createdGame) =>
                    initializeDefaultAttendance(createdGame.$id, teamId),
                ),
            );
        }

        return {
            response: { games: createdGames },
            status: 201,
            success: true,
            message: `${createdGames.length} games created successfully!`,
            event: {
                name: "games-generated",
                data: {
                    teamId,
                },
            },
        };
    } catch (error) {
        console.error("Error creating games:", error);
        throw error;
    }
}

export async function updateGame({ values, eventId, client }) {
    const { opponent, locationDetails } = values;

    // Removes undefined or empty string values from data to update
    let dataToUpdate = removeEmptyValues({ values });

    // Handle location clearing or updating
    if (Object.prototype.hasOwnProperty.call(values, "location")) {
        if (values.location === "") {
            dataToUpdate.location = null;
            dataToUpdate.parkId = null;
        } else {
            // Clear parkId for manual edits; it will be re-set if locationDetails are valid
            dataToUpdate.parkId = null;

            if (!client) {
                throw new Error(
                    "A constructed 'client' object is strictly required for authorization.",
                );
            }

            if (locationDetails) {
                try {
                    const parsedLocationDetails = JSON.parse(locationDetails);
                    if (parsedLocationDetails?.placeId) {
                        const parkResponse = await findOrCreatePark({
                            values: parsedLocationDetails,
                            placeId: parsedLocationDetails.placeId,
                            client: client,
                        });

                        if (parkResponse?.$id) {
                            dataToUpdate.parkId = parkResponse.$id;
                        }
                    }
                } catch (e) {
                    console.error("Error parsing locationDetails:", e);
                }
            }

            // If location matches season location, don't persist it at the game level
            if (values.seasonId) {
                try {
                    const season = await readDocument(
                        "seasons",
                        values.seasonId,
                        [],
                        client,
                    );
                    if (season?.location === values.location) {
                        dataToUpdate.location = null;
                        dataToUpdate.parkId = null;
                    }
                } catch (e) {
                    console.error(
                        "Error fetching season for location check:",
                        e,
                    );
                }
            }
        }
    }

    // Handle location notes clearing
    if (Object.prototype.hasOwnProperty.call(values, "locationNotes")) {
        if (values.locationNotes === "") {
            dataToUpdate.locationNotes = null;
        }
    }

    if (values.gameDate && values.gameTime) {
        const updatedGameDate = combineDateTime(
            values.gameDate,
            values.gameTime,
            values.timeZone,
        );

        if (!updatedGameDate) {
            return {
                success: false,
                status: 400,
                message: "Invalid game date or start time.",
            };
        }

        dataToUpdate.gameDate = updatedGameDate;
    }
    delete dataToUpdate.gameTime;

    if (values.isHomeGame) {
        dataToUpdate.isHomeGame = values.isHomeGame === "true";
    }

    // Ensure score and opponentScore are strings that represent valid integers
    ["score", "opponentScore"].forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(dataToUpdate, key)) {
            const value = dataToUpdate[key];

            const trimmedValue = String(value).trim();
            if (/^-?\d+$/.test(trimmedValue)) {
                // Keep as string (Appwrite stores strings in some places) but ensure trimmed
                dataToUpdate[key] = trimmedValue;
            } else {
                delete dataToUpdate[key]; // Delete invalid integer string
            }
        }
    });

    // If both scores are present, compute and set the result
    if (
        Object.prototype.hasOwnProperty.call(dataToUpdate, "score") &&
        Object.prototype.hasOwnProperty.call(dataToUpdate, "opponentScore")
    ) {
        const result = computeResult(
            dataToUpdate.score,
            dataToUpdate.opponentScore,
        );

        if (result) dataToUpdate.result = result;
    }

    // Normalize Boolean flags when provided from forms or API
    if (Object.prototype.hasOwnProperty.call(values, "countTowardsRecord")) {
        dataToUpdate.countTowardsRecord =
            values.countTowardsRecord === "true" ||
            values.countTowardsRecord === "on" ||
            values.countTowardsRecord === true;
    }

    if (Object.prototype.hasOwnProperty.call(values, "opponentLineupLocked")) {
        dataToUpdate.opponentLineupLocked =
            values.opponentLineupLocked === "true" ||
            values.opponentLineupLocked === "on" ||
            values.opponentLineupLocked === true;
    }

    if (Object.prototype.hasOwnProperty.call(values, "gameFinal")) {
        dataToUpdate.gameFinal =
            values.gameFinal === "true" ||
            values.gameFinal === "on" ||
            values.gameFinal === true;

        dataToUpdate.result = computeResult(
            dataToUpdate.score,
            dataToUpdate.opponentScore,
        );
    }

    delete dataToUpdate.locationDetails;

    try {
        // Check opponent name for inappropriate language
        if (opponent && (await hasBadWords(opponent))) {
            return {
                success: false,
                status: 400,
                message:
                    "Opponent name contains inappropriate language. Please choose a different name.",
            };
        }

        // Resolve opponent / opponentId when opponent fields are submitted
        const hasOpponentField =
            Object.prototype.hasOwnProperty.call(values, "opponent") ||
            Object.prototype.hasOwnProperty.call(values, "opponentId");

        if (hasOpponentField) {
            if (!values.opponent || values.opponent.trim() === "") {
                dataToUpdate.opponent = null;
                dataToUpdate.opponentId = null;
            } else {
                let resolvedTeamId = values.teamId;
                if (!resolvedTeamId && eventId && client) {
                    try {
                        const existingGame = await readDocument(
                            "games",
                            eventId,
                            [],
                            client,
                        );
                        resolvedTeamId = existingGame?.teamId;
                    } catch (err) {
                        console.warn(
                            "[updateGame] Failed to read game for teamId fallback:",
                            err?.message || err,
                        );
                    }
                }
                const oppResult = await resolveOpponentFields({
                    opponent: values.opponent,
                    opponentId: values.opponentId,
                    eventType: values.eventType,
                    teamId: resolvedTeamId,
                    client,
                });
                dataToUpdate.opponent = oppResult.opponent;
                if (
                    oppResult.opponentId ||
                    !isTrackableOpponent({
                        eventType: values.eventType,
                        opponent: values.opponent,
                    })
                ) {
                    dataToUpdate.opponentId = oppResult.opponentId;
                }
            }
        }

        const gameDetails = await updateDocument(
            "games",
            eventId,
            dataToUpdate,
            client,
        );

        // Send notification if game is finalized or score is updated
        const isSetFinal = dataToUpdate.gameFinal === true;
        const scoresProvided =
            Object.prototype.hasOwnProperty.call(dataToUpdate, "score") &&
            Object.prototype.hasOwnProperty.call(dataToUpdate, "opponentScore");

        if (isSetFinal || scoresProvided) {
            if (
                isSetFinal &&
                process.env.APPWRITE_GAME_AWARD_TALLY_FUNCTION_ID
            ) {
                try {
                    const adminClient = createAdminClient();
                    await adminClient.functions.createExecution(
                        process.env.APPWRITE_GAME_AWARD_TALLY_FUNCTION_ID,
                        JSON.stringify({
                            action: "evaluate_achievements",
                            gameId: eventId,
                        }),
                        true, // Asynchronous execution
                    );
                    console.log(
                        `Triggered achievement tally function async for game ${eventId}`,
                    );
                } catch (funcError) {
                    console.error(
                        "Error triggering evaluate_achievements function:",
                        funcError,
                    );
                }
            }

            if (isSetFinal) {
                // Only trigger recap generation if play-by-play logs exist
                listDocuments(
                    "game_logs",
                    [Query.equal("gameId", eventId), Query.limit(1)],
                    client,
                )
                    .then((logsResponse) => {
                        const hasLogs =
                            logsResponse?.total > 0 ||
                            (logsResponse?.rows &&
                                logsResponse.rows.length > 0);
                        if (hasLogs) {
                            generateGameRecapBackground({
                                eventId,
                                client,
                            }).catch((err) => {
                                console.error(
                                    "Error generating background game recap:",
                                    err,
                                );
                            });
                        } else {
                            console.log(
                                `updateGame: No game_logs found for game ${eventId}. Skipping recap generation.`,
                            );
                        }
                    })
                    .catch((err) => {
                        console.error(
                            "Error checking game_logs before recap generation:",
                            err,
                        );
                    });
            }

            try {
                // Get team members to notify
                const teamId = gameDetails.teamId;

                if (teamId) {
                    const userIds = await getNotifiableTeamMembers(teamId);

                    if (userIds.length > 0) {
                        const result = computeResult(
                            gameDetails.score,
                            gameDetails.opponentScore,
                        );

                        const scoreDisplay = `${result} ${
                            gameDetails.score || 0
                        } - ${gameDetails.opponentScore || 0}`;

                        await sendGameFinalNotification({
                            gameId: eventId,
                            teamId,
                            userIds,
                            opponent: gameDetails.opponent || "Opponent",
                            score: scoreDisplay,
                        });

                        // Send award vote reminder after 5.5 seconds
                        setTimeout(() => {
                            sendAwardVoteNotification({
                                gameId: eventId,
                                teamId,
                                userIds,
                                opponent: gameDetails.opponent || "Opponent",
                            }).catch((err) =>
                                console.error(
                                    "Error sending award vote notification:",
                                    err,
                                ),
                            );
                        }, 5500);
                    }
                }
            } catch (notifyError) {
                console.error(
                    "Error sending game final notification:",
                    notifyError,
                );
            }
        }

        return {
            response: { gameDetails },
            status: 204,
            success: true,
            message: "Game updated successfully!",
            event:
                isSetFinal || scoresProvided
                    ? {
                          name: "game-scored",
                          data: { eventId, teamId: gameDetails.teamId },
                      }
                    : undefined,
        };
    } catch (error) {
        console.error("Error updating game:", error);
        Sentry.captureException(error, {
            tags: { action: "updateGame" },
            extra: { eventId },
        });
        return {
            success: false,
            status: error?.code || 500,
            message: "Failed to update game. Please try again.",
        };
    }
}

export async function deleteGame({ eventId, client }) {
    try {
        if (!client) {
            throw new Error(
                "A constructed 'client' object is strictly required for authorization.",
            );
        }

        // Appwrite row-level security handles manager/owner validation
        await deleteDocument("games", eventId, client);

        return {
            success: true,
            status: 200,
            message: "Game deleted successfully!",
            deleted: true,
        };
    } catch (error) {
        console.error("Error deleting game:", error);
        throw error;
    }
}

export async function deleteGames({ values, client }) {
    const { gameIds } = values;
    let ids = [];
    try {
        ids = typeof gameIds === "string" ? JSON.parse(gameIds) : gameIds;
        if (!Array.isArray(ids) || ids.length === 0) {
            return {
                success: false,
                status: 400,
                message: "No valid game IDs provided",
            };
        }
    } catch (e) {
        console.error("Error parsing gameIds:", e);
        return {
            success: false,
            status: 400,
            message: "Invalid game IDs format",
        };
    }

    let errors = [];

    try {
        if (!client) {
            throw new Error(
                "A constructed 'client' object is strictly required for authorization.",
            );
        }

        const batchSize = 5;
        let deletedCount = 0;

        for (let i = 0; i < ids.length; i += batchSize) {
            const batch = ids.slice(i, i + batchSize);
            const results = await Promise.allSettled(
                batch.map((id) => deleteDocument("games", id, client)),
            );

            results.forEach((result) => {
                if (result.status === "fulfilled") {
                    deletedCount++;
                } else {
                    errors.push(result.reason);
                }
            });
        }

        if (errors.length > 0) {
            console.error("Errors encountered while deleting games:", errors);
            return {
                success: deletedCount > 0,
                status: deletedCount > 0 ? 207 : 500,
                message: `${deletedCount} games deleted, ${errors.length} failed.`,
                deleted: deletedCount > 0,
            };
        }

        return {
            success: true,
            status: 200,
            message: `${deletedCount} games deleted successfully!`,
            deleted: true,
        };
    } catch (error) {
        console.error("Error deleting games:", error);
        console.warn("Errors array:", errors);
        throw error;
    }
}
