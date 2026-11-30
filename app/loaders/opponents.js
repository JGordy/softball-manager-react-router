import { Query } from "node-appwrite";
import { listDocuments, readDocument } from "@/utils/databases";
import { parsePlayerChart } from "@/routes/gameday/utils/gamedayUtils";
import { computeHeadToHeadSummary, resolveGameResult } from "@/utils/opponents";
import { calculateGameStats, calculateTeamTotals } from "@/utils/stats";

/**
 * Fetches all rows for a collection/query pair using Appwrite offset pagination.
 * Safely stops after a single page when `Query.offset` is unavailable in unit test mocks.
 *
 * @param {string} tableId
 * @param {Array} baseQueries
 * @param {Object} client
 * @param {number} [pageSize=100]
 * @returns {Promise<Array<Object>>}
 */
async function listAllDocuments(tableId, baseQueries, client, pageSize = 100) {
    const rows = [];
    let offset = 0;

    while (true) {
        const queries = [...baseQueries, Query.limit(pageSize)];
        if (offset > 0 && typeof Query.offset === "function") {
            queries.push(Query.offset(offset));
        }

        const res = await listDocuments(tableId, queries, client);
        const batch = res?.rows || [];
        rows.push(...batch);

        if (
            batch.length < pageSize ||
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
 * Determines whether a game should be included in past/completed matchup history.
 * Includes games whose date is in the past, or games explicitly marked final/scored.
 *
 * @param {Object} game
 * @param {number} [nowMs=Date.now()]
 * @returns {boolean}
 */
function isPastOrCompletedGame(game, nowMs = Date.now()) {
    if (!game) return false;
    if (game.gameFinal) return true;
    if (resolveGameResult(game) !== null) return true;
    const gameTime = new Date(game.gameDate || 0).getTime();
    return gameTime > 0 && gameTime < nowMs;
}

/**
 * Loads all tracked opponents for a team, enriched with game count,
 * W-L-T record, and most recent game date.
 *
 * @param {Object} params
 * @param {string} params.teamId - Owning team ID.
 * @param {string} [params.query=""] - Optional search filter string.
 * @param {Object} params.client - Session Appwrite client.
 * @returns {Promise<Array<Object>>} Sorted, enriched opponent records.
 */
export async function getTeamOpponents({ teamId, query = "", client }) {
    if (!teamId || !client) return [];

    const [opponents, games] = await Promise.all([
        listAllDocuments(
            "opponents",
            [Query.equal("teamId", teamId)],
            client,
            200,
        ),
        listAllDocuments("games", [Query.equal("teamId", teamId)], client, 250),
    ]);

    const gamesByOpponent = new Map();
    for (const game of games) {
        if (!game.opponentId) continue;
        if (!gamesByOpponent.has(game.opponentId)) {
            gamesByOpponent.set(game.opponentId, []);
        }
        gamesByOpponent.get(game.opponentId).push(game);
    }

    const normalizedFilter = query.trim().toLowerCase();

    const enriched = opponents
        .filter((opp) =>
            normalizedFilter
                ? (opp.name || "").toLowerCase().includes(normalizedFilter)
                : true,
        )
        .map((opp) => {
            const oppGames = gamesByOpponent.get(opp.$id) || [];
            const pastGames = oppGames.filter((g) => isPastOrCompletedGame(g));
            const summary = computeHeadToHeadSummary(pastGames);

            const sortedAll = [...oppGames].sort(
                (a, b) =>
                    new Date(b.gameDate || 0).getTime() -
                    new Date(a.gameDate || 0).getTime(),
            );

            return {
                ...opp,
                gameCount: oppGames.length,
                pastGameCount: pastGames.length,
                wins: summary.wins,
                losses: summary.losses,
                ties: summary.ties,
                lastPlayedDate: sortedAll[0]?.gameDate || null,
            };
        });

    return enriched.sort((a, b) => {
        const timeA = a.lastPlayedDate
            ? new Date(a.lastPlayedDate).getTime()
            : 0;
        const timeB = b.lastPlayedDate
            ? new Date(b.lastPlayedDate).getTime()
            : 0;
        if (timeB !== timeA) return timeB - timeA;
        if (b.gameCount !== a.gameCount) return b.gameCount - a.gameCount;
        return (a.name || "").localeCompare(b.name || "");
    });
}

/**
 * Loads a lightweight head-to-head summary for the Previous Matchups badge/button
 * without fetching any game_logs.
 *
 * @param {Object} params
 * @param {string} params.teamId - Team ID.
 * @param {string} params.opponentId - Opponent document ID.
 * @param {string} [params.excludeGameId] - Current game ID to exclude from prior matchups.
 * @param {Object} params.client - Session Appwrite client.
 * @returns {Promise<Object|null>} Summary object or null if unavailable.
 */
export async function getPreviousMatchupsSummary({
    teamId,
    opponentId,
    excludeGameId,
    client,
}) {
    if (!teamId || !opponentId || !client) return null;

    try {
        const games = await listAllDocuments(
            "games",
            [
                Query.equal("teamId", teamId),
                Query.equal("opponentId", opponentId),
                Query.orderDesc("gameDate"),
            ],
            client,
            100,
        );

        const pastGames = games.filter(
            (g) => g.$id !== excludeGameId && isPastOrCompletedGame(g),
        );

        return {
            opponentId,
            ...computeHeadToHeadSummary(pastGames),
        };
    } catch (error) {
        console.warn(
            "[getPreviousMatchupsSummary] Failed to load matchup summary:",
            error?.message || error,
        );
        return null;
    }
}

/**
 * Loads the full list of previous games and head-to-head summary against an opponent.
 *
 * @param {Object} params
 * @param {string} params.teamId - Team ID.
 * @param {string} params.opponentId - Opponent document ID.
 * @param {string} [params.excludeGameId] - Current game ID to exclude.
 * @param {Object} params.client - Session Appwrite client.
 * @returns {Promise<Object>} Matchup history payload (`opponent`, `summary`, `games`).
 */
export async function getMatchupHistory({
    teamId,
    opponentId,
    excludeGameId,
    client,
}) {
    if (!teamId || !opponentId || !client) {
        return { opponent: null, summary: null, games: [] };
    }

    const [opponentDoc, gameDocs, seasonDocs] = await Promise.all([
        readDocument("opponents", opponentId, [], client).catch(() => null),
        listAllDocuments(
            "games",
            [
                Query.equal("teamId", teamId),
                Query.equal("opponentId", opponentId),
                Query.orderDesc("gameDate"),
            ],
            client,
            100,
        ),
        listAllDocuments(
            "seasons",
            [Query.equal("teamId", teamId)],
            client,
            100,
        ),
    ]);

    const seasonMap = new Map(
        seasonDocs.map((s) => [s.$id, s.seasonName || ""]),
    );

    const pastGameDocs = gameDocs.filter(
        (g) => g.$id !== excludeGameId && isPastOrCompletedGame(g),
    );

    const pastGames = pastGameDocs.map((game) => {
        const parsedChart = parsePlayerChart(game.playerChart);
        const hasLineup = Boolean(
            Array.isArray(parsedChart) && parsedChart.length > 0,
        );
        const hasScore =
            game.score !== null &&
            game.score !== undefined &&
            game.score !== "" &&
            game.opponentScore !== null &&
            game.opponentScore !== undefined &&
            game.opponentScore !== "";

        return {
            $id: game.$id,
            teamId: game.teamId,
            gameDate: game.gameDate,
            timeZone: game.timeZone,
            isHomeGame: game.isHomeGame,
            opponent: game.opponent,
            opponentId: game.opponentId,
            score: game.score,
            opponentScore: game.opponentScore,
            result: resolveGameResult(game),
            eventType: game.eventType,
            gameFinal: game.gameFinal,
            opponentScoringMode: game.opponentScoringMode,
            seasonId: game.seasonId || game.seasons,
            seasonName: seasonMap.get(game.seasonId || game.seasons) || "",
            hasLineup,
            hasScore,
            hasRecap: Boolean(game.recap),
        };
    });

    const summary = computeHeadToHeadSummary(pastGames);
    const logs = await fetchLogsForGames(
        pastGameDocs.map((g) => g.$id),
        client,
    );
    const batting = computeSeriesBattingSummary(pastGameDocs, logs);

    return {
        opponent: opponentDoc,
        summary: {
            ...summary,
            batting,
        },
        games: pastGames,
    };
}

/**
 * Batch-fetches game_logs documents for a list of game IDs.
 *
 * @param {Array<string>} gameIds
 * @param {Object} client
 * @returns {Promise<Array<Object>>}
 */
async function fetchLogsForGames(gameIds, client) {
    if (!Array.isArray(gameIds) || gameIds.length === 0 || !client) {
        return [];
    }

    const batchSize = 25;
    const fetchedLogs = [];

    for (let i = 0; i < gameIds.length; i += batchSize) {
        const batch = gameIds.slice(i, i + batchSize);
        let offset = 0;
        let batchFetched = 0;
        const limit = 100;
        let hasMore = true;

        while (hasMore) {
            const queries = [Query.equal("gameId", batch), Query.limit(limit)];
            if (offset > 0 && typeof Query.offset === "function") {
                queries.push(Query.offset(offset));
            }
            const res = await listDocuments("game_logs", queries, client).catch(
                () => null,
            );

            const rows = res?.rows || [];
            fetchedLogs.push(...rows);
            batchFetched += rows.length;

            if (
                rows.length < limit ||
                batchFetched >= (res?.total || 0) ||
                typeof Query.offset !== "function"
            ) {
                hasMore = false;
            } else {
                offset += rows.length;
            }
        }
    }

    return fetchedLogs;
}

/**
 * Aggregates our team's batting slash line and counting stats across all
 * historical games against this opponent that have game_logs.
 *
 * @param {Array<Object>} games
 * @param {Array<Object>} logs
 * @returns {Object|null}
 */
function computeSeriesBattingSummary(games, logs) {
    if (!Array.isArray(games) || !Array.isArray(logs) || logs.length === 0) {
        return null;
    }

    const logsByGame = new Map();
    for (const log of logs) {
        if (!log?.gameId) continue;
        if (!logsByGame.has(log.gameId)) {
            logsByGame.set(log.gameId, []);
        }
        logsByGame.get(log.gameId).push(log);
    }

    let loggedGames = 0;
    const allPlayerStats = [];

    for (const game of games) {
        const gameLogs = logsByGame.get(game.$id) || [];
        if (gameLogs.length === 0) continue;

        const parsedChart = parsePlayerChart(game.playerChart) || [];
        const stats = calculateGameStats(
            gameLogs,
            parsedChart,
            false,
            game.isHomeGame,
            true,
        );
        const hasBattingPlays = stats.some((s) => s.PA > 0);
        if (!hasBattingPlays) continue;

        loggedGames += 1;
        allPlayerStats.push(...stats);
    }

    if (loggedGames === 0) {
        return null;
    }

    const totals = calculateTeamTotals(allPlayerStats);
    if (totals.PA === 0) {
        return null;
    }

    return {
        loggedGames,
        PA: totals.PA,
        AB: totals.AB,
        H: totals.H,
        R: totals.R,
        RBI: totals.RBI,
        BB: totals.BB,
        K: totals.K,
        HR: totals.HR,
        AVG: totals.AVG,
        OBP: totals.OBP,
        SLG: totals.SLG,
        OPS: totals.OPS,
    };
}

/**
 * Lazy-loads the full game details, parsed lineups, and game_logs for a single
 * historical matchup game.
 *
 * @param {Object} params
 * @param {string} params.gameId - Past game ID.
 * @param {Object} params.client - Session Appwrite client.
 * @returns {Promise<Object>} Game details, parsed playerChart/opponentChart, and chronological logs.
 */
export async function getMatchupGameLogs({ gameId, client }) {
    if (!gameId || !client) {
        return {
            game: null,
            playerChart: null,
            opponentChart: null,
            logs: [],
        };
    }

    const [game, logs] = await Promise.all([
        readDocument("games", gameId, [], client),
        listAllDocuments(
            "game_logs",
            [Query.equal("gameId", gameId), Query.orderAsc("$createdAt")],
            client,
            200,
        ),
    ]);

    const playerChart = parsePlayerChart(game?.playerChart) ?? null;
    const opponentChart = parsePlayerChart(game?.opponentLineup) ?? null;

    return {
        game,
        playerChart,
        opponentChart,
        logs,
    };
}
