import { ID, Permission, Role, Query } from "node-appwrite";
import {
    createDocument,
    deleteDocument,
    listDocuments,
    readDocument,
    updateDocument,
} from "@/utils/databases.js";
import { hasBadWords } from "@/utils/badWordsApi";
import { normalizeOpponentName } from "@/utils/opponents";
import { verifyManager } from "./utils/teamAuth.js";

/**
 * Finds an existing opponent record for a team by normalized name,
 * or creates a new team-scoped opponent document if none exists.
 *
 * @param {Object} params
 * @param {string} params.name - Raw opponent display name.
 * @param {string} params.teamId - Owning team ID.
 * @param {Object} params.client - Session Appwrite client.
 * @returns {Promise<Object|null>} Opponent document or null if inputs invalid.
 */
export async function findOrCreateOpponent({ name, teamId, client }) {
    if (!client) {
        throw new Error(
            "A constructed 'client' object is strictly required for authorization.",
        );
    }

    const cleanName = (name || "").trim().replace(/\s+/g, " ");
    const normalizedName = normalizeOpponentName(cleanName);

    if (!teamId || !normalizedName) return null;

    const existing = await listDocuments(
        "opponents",
        [
            Query.equal("teamId", teamId),
            Query.equal("normalizedName", normalizedName),
            Query.limit(1),
        ],
        client,
    );

    if (existing?.rows?.length > 0) {
        return existing.rows[0];
    }

    if (await hasBadWords(cleanName)) {
        const error = new Error(
            "Opponent name contains inappropriate language. Please choose a different name.",
        );
        error.code = 400;
        throw error;
    }

    const permissions = [
        Permission.read(Role.team(teamId)),
        Permission.update(Role.team(teamId, "manager")),
        Permission.delete(Role.team(teamId, "manager")),
    ];

    try {
        return await createDocument(
            "opponents",
            ID.unique(),
            {
                teamId,
                name: cleanName,
                normalizedName,
            },
            permissions,
            client,
        );
    } catch (error) {
        // Handle unique index race condition by fetching the existing record
        if (error?.code === 409) {
            const retry = await listDocuments(
                "opponents",
                [
                    Query.equal("teamId", teamId),
                    Query.equal("normalizedName", normalizedName),
                    Query.limit(1),
                ],
                client,
            );
            if (retry?.rows?.length > 0) {
                return retry.rows[0];
            }
        }
        throw error;
    }
}

/**
 * Lists all games for a team linked to a specific opponentId using pagination.
 *
 * @param {Object} params
 * @param {string} params.teamId
 * @param {string} params.opponentId
 * @param {Object} params.client
 * @returns {Promise<Array<Object>>}
 */
async function listGamesForOpponent({ teamId, opponentId, client }) {
    const rows = [];
    const limit = 100;
    let offset = 0;

    while (true) {
        const queries = [
            Query.equal("teamId", teamId),
            Query.equal("opponentId", opponentId),
            Query.limit(limit),
        ];
        if (offset > 0 && typeof Query.offset === "function") {
            queries.push(Query.offset(offset));
        }

        const res = await listDocuments("games", queries, client);
        const batch = res?.rows || [];
        rows.push(...batch);

        if (
            batch.length < limit ||
            rows.length >= (res?.total ?? rows.length) ||
            typeof Query.offset !== "function"
        ) {
            break;
        }
        offset += batch.length;
    }

    return rows;
}

/**
 * Updates games in small batches while guarding against legacy empty-string `seasons` relationships.
 *
 * @param {Array<Object>} games
 * @param {Object} dataToApply
 * @param {Object} client
 * @returns {Promise<number>} Count of updated games.
 */
async function batchUpdateOpponentGames(games, dataToApply, client) {
    const batchSize = 5;
    let updatedCount = 0;

    for (let i = 0; i < games.length; i += batchSize) {
        const batch = games.slice(i, i + batchSize);
        const results = await Promise.allSettled(
            batch.map((game) => {
                const payload = { ...dataToApply };
                if (game.seasons === "" || Array.isArray(game.seasons)) {
                    payload.seasons = game.seasonId || null;
                }
                return updateDocument("games", game.$id, payload, client);
            }),
        );
        updatedCount += results.filter((r) => r.status === "fulfilled").length;
    }

    return updatedCount;
}

/**
 * Renames an opponent and cascades the updated display name to linked games.
 * Restricted to team managers and owners.
 *
 * @param {Object} params
 * @param {string} params.opponentId - Opponent ID to rename.
 * @param {string} params.name - New opponent name.
 * @param {string} params.teamId - Team ID.
 * @param {Object} params.client - Session Appwrite client.
 * @returns {Promise<Object>} Action result object.
 */
export async function renameOpponent({ opponentId, name, teamId, client }) {
    if (!opponentId || !teamId) {
        return {
            success: false,
            status: 400,
            message: "Opponent ID and Team ID are required.",
        };
    }

    const cleanName = (name || "").trim().replace(/\s+/g, " ");
    const normalizedName = normalizeOpponentName(cleanName);

    if (!normalizedName) {
        return {
            success: false,
            status: 400,
            message: "Opponent name cannot be empty.",
        };
    }

    try {
        const auth = await verifyManager(teamId, client);
        if (!auth.success) {
            return { success: false, status: 403, message: auth.message };
        }

        if (await hasBadWords(cleanName)) {
            return {
                success: false,
                status: 400,
                message:
                    "Opponent name contains inappropriate language. Please choose a different name.",
            };
        }

        const existingDoc = await readDocument(
            "opponents",
            opponentId,
            [],
            client,
        );
        if (!existingDoc || existingDoc.teamId !== teamId) {
            return {
                success: false,
                status: 404,
                message: "Opponent not found for this team.",
            };
        }

        const conflict = await listDocuments(
            "opponents",
            [
                Query.equal("teamId", teamId),
                Query.equal("normalizedName", normalizedName),
                Query.limit(1),
            ],
            client,
        );
        const conflictingDoc = (conflict?.rows || []).find(
            (r) => r.$id !== opponentId,
        );
        if (conflictingDoc) {
            return {
                success: false,
                status: 409,
                message: `"${conflictingDoc.name}" already exists. Use Merge Opponents to combine them.`,
            };
        }

        const updatedOpponent = await updateDocument(
            "opponents",
            opponentId,
            { name: cleanName, normalizedName },
            client,
        );

        const games = await listGamesForOpponent({
            teamId,
            opponentId,
            client,
        });
        const updatedGamesCount = await batchUpdateOpponentGames(
            games,
            { opponent: cleanName },
            client,
        );
        const failedGamesCount = games.length - updatedGamesCount;

        if (failedGamesCount > 0) {
            console.warn(
                `[renameOpponent] ${failedGamesCount} of ${games.length} game(s) failed to sync opponent name for ${opponentId}.`,
            );
        }

        return {
            success: true,
            status: 200,
            partialSync: failedGamesCount > 0,
            updatedGamesCount,
            failedGamesCount,
            message:
                failedGamesCount > 0
                    ? `Renamed opponent to "${cleanName}", though ${failedGamesCount} game${failedGamesCount === 1 ? "" : "s"} failed to update display name.`
                    : `Renamed opponent to "${cleanName}".`,
            opponent: updatedOpponent,
        };
    } catch (error) {
        console.error("[renameOpponent] Error:", error);
        return {
            success: false,
            status: error?.code || 500,
            message: error?.message || "Failed to rename opponent.",
        };
    }
}

/**
 * Merges a source opponent into a target opponent, reassigning all linked games
 * to the target opponent and deleting the source opponent document.
 * Restricted to team managers and owners.
 *
 * @param {Object} params
 * @param {string} params.sourceOpponentId - Opponent ID to merge and remove.
 * @param {string} params.targetOpponentId - Opponent ID to keep.
 * @param {string} params.teamId - Team ID.
 * @param {Object} params.client - Session Appwrite client.
 * @returns {Promise<Object>} Action result object.
 */
export async function mergeOpponents({
    sourceOpponentId,
    targetOpponentId,
    teamId,
    client,
}) {
    if (!sourceOpponentId || !targetOpponentId || !teamId) {
        return {
            success: false,
            status: 400,
            message:
                "Source opponent, target opponent, and team ID are required.",
        };
    }

    if (sourceOpponentId === targetOpponentId) {
        return {
            success: false,
            status: 400,
            message: "Cannot merge an opponent into itself.",
        };
    }

    try {
        const auth = await verifyManager(teamId, client);
        if (!auth.success) {
            return { success: false, status: 403, message: auth.message };
        }

        const [sourceDoc, targetDoc] = await Promise.all([
            readDocument("opponents", sourceOpponentId, [], client),
            readDocument("opponents", targetOpponentId, [], client),
        ]);

        if (
            !sourceDoc ||
            !targetDoc ||
            sourceDoc.teamId !== teamId ||
            targetDoc.teamId !== teamId
        ) {
            return {
                success: false,
                status: 404,
                message: "One or both opponents were not found for this team.",
            };
        }

        const gamesToMove = await listGamesForOpponent({
            teamId,
            opponentId: sourceOpponentId,
            client,
        });

        const updatedGamesCount = await batchUpdateOpponentGames(
            gamesToMove,
            {
                opponentId: targetOpponentId,
                opponent: targetDoc.name,
            },
            client,
        );

        if (updatedGamesCount < gamesToMove.length) {
            const failedGamesCount = gamesToMove.length - updatedGamesCount;
            console.error(
                `[mergeOpponents] Only ${updatedGamesCount} of ${gamesToMove.length} games updated; keeping source opponent ${sourceOpponentId}.`,
            );
            return {
                success: false,
                status: 500,
                partialUpdate: true,
                updatedGamesCount,
                failedGamesCount,
                message: `Only ${updatedGamesCount} of ${gamesToMove.length} games could be reassigned. "${sourceDoc.name}" was kept so links are not lost—please retry the merge.`,
            };
        }

        await deleteDocument("opponents", sourceOpponentId, client);

        return {
            success: true,
            status: 200,
            merged: true,
            updatedGamesCount,
            message: `Merged "${sourceDoc.name}" into "${targetDoc.name}" (${updatedGamesCount} game${updatedGamesCount === 1 ? "" : "s"} updated).`,
        };
    } catch (error) {
        console.error("[mergeOpponents] Error:", error);
        return {
            success: false,
            status: error?.code || 500,
            message: error?.message || "Failed to merge opponents.",
        };
    }
}
