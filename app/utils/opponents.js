/**
 * Shared utilities for normalizing opponent names, detecting duplicate opponents,
 * and computing head-to-head matchup statistics.
 */

const NON_OPPONENT_EVENT_TYPES = new Set(["practice", "team_hangout"]);

/**
 * Normalizes an opponent name for deduplication and matching.
 * Trims whitespace, collapses internal spaces, converts curly apostrophes/quotes
 * to straight equivalents, and lowercases.
 *
 * @param {string} name - Raw opponent name.
 * @returns {string} Normalized opponent key.
 */
export function normalizeOpponentName(name) {
    if (!name || typeof name !== "string") return "";
    return name
        .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
        .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
}

/**
 * Determines whether a game/event represents a trackable opponent matchup
 * (excludes practices, team hangouts, blank names, and "TBD" placeholders).
 *
 * @param {Object} params
 * @param {string} [params.eventType] - Event type ("game", "practice", etc.).
 * @param {string} [params.opponent] - Opponent name string.
 * @returns {boolean} True if this event has a trackable opponent.
 */
export function isTrackableOpponent({ eventType, opponent }) {
    if (eventType && NON_OPPONENT_EVENT_TYPES.has(eventType)) {
        return false;
    }
    const normalized = normalizeOpponentName(opponent);
    if (!normalized || normalized === "tbd" || normalized === "practice") {
        return false;
    }
    return true;
}

/**
 * Strips punctuation and common filler words for fuzzy duplicate comparison.
 *
 * @param {string} name
 * @returns {string}
 */
function toComparisonKey(name) {
    return normalizeOpponentName(name)
        .replace(/['"`.,!?&-]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Computes Levenshtein edit distance between two short strings.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function levenshteinDistance(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;

    const prev = Array.from({ length: n + 1 }, (_, j) => j);
    const curr = new Array(n + 1);

    for (let i = 1; i <= m; i++) {
        curr[0] = i;
        for (let j = 1; j <= n; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            curr[j] = Math.min(
                curr[j - 1] + 1,
                prev[j] + 1,
                prev[j - 1] + cost,
            );
        }
        for (let j = 0; j <= n; j++) {
            prev[j] = curr[j];
        }
    }

    return prev[n];
}

/**
 * Checks whether two opponent records are likely duplicates based on
 * punctuation-insensitive equality, substring containment, or small edit distance.
 *
 * @param {Object} a - First opponent object with `name`.
 * @param {Object} b - Second opponent object with `name`.
 * @returns {boolean} True if the two opponents look like potential duplicates.
 */
export function areSimilarOpponentNames(a, b) {
    const keyA = toComparisonKey(a?.name);
    const keyB = toComparisonKey(b?.name);

    if (!keyA || !keyB) return false;
    if (keyA === keyB) return true;

    const shorter = keyA.length <= keyB.length ? keyA : keyB;
    const longer = keyA.length <= keyB.length ? keyB : keyA;

    // Substring containment (require at least 3 chars so short words don't over-match)
    if (shorter.length >= 3 && longer.includes(shorter)) {
        return true;
    }

    // Small typo distance for comparable-length names
    if (shorter.length >= 4 && Math.abs(keyA.length - keyB.length) <= 2) {
        const dist = levenshteinDistance(keyA, keyB);
        const maxAllowed = shorter.length >= 7 ? 2 : 1;
        if (dist <= maxAllowed) return true;
    }

    return false;
}

/**
 * Identifies candidate duplicate opponent pairs within a team's opponent list.
 * Returns pairs ordered with the higher-game-count opponent suggested as `target`.
 *
 * @param {Array<Object>} opponents - Array of opponent documents (optionally with `gameCount`).
 * @returns {Array<{source: Object, target: Object, reason: string}>} Suggested merge pairs.
 */
export function findSimilarOpponents(opponents = []) {
    if (!Array.isArray(opponents) || opponents.length < 2) return [];

    const suggestions = [];
    const seenPairs = new Set();

    for (let i = 0; i < opponents.length; i++) {
        for (let j = i + 1; j < opponents.length; j++) {
            const oppA = opponents[i];
            const oppB = opponents[j];

            if (!areSimilarOpponentNames(oppA, oppB)) continue;

            const pairKey = [oppA.$id, oppB.$id].sort().join(":");
            if (seenPairs.has(pairKey)) continue;
            seenPairs.add(pairKey);

            const countA = oppA.gameCount ?? 0;
            const countB = oppB.gameCount ?? 0;

            // Keep the opponent with more games (or longer/more descriptive name on tie)
            const keepA =
                countA !== countB
                    ? countA > countB
                    : (oppA.name?.length || 0) >= (oppB.name?.length || 0);

            suggestions.push({
                target: keepA ? oppA : oppB,
                source: keepA ? oppB : oppA,
                reason: "Similar name",
            });
        }
    }

    return suggestions;
}

/**
 * Resolves the result ("won", "lost", "tie", or null) for a game,
 * falling back to numeric score comparison if `result` wasn't persisted.
 *
 * @param {Object} game
 * @returns {"won"|"lost"|"tie"|null}
 */
export function resolveGameResult(game) {
    if (!game) return null;
    if (
        game.result === "won" ||
        game.result === "lost" ||
        game.result === "tie"
    ) {
        return game.result;
    }
    if (game.result === "draw") return "tie";

    const score = parseInt(String(game.score ?? "").trim(), 10);
    const oppScore = parseInt(String(game.opponentScore ?? "").trim(), 10);
    if (Number.isNaN(score) || Number.isNaN(oppScore)) return null;

    if (score > oppScore) return "won";
    if (score < oppScore) return "lost";
    return "tie";
}

/**
 * Computes head-to-head series summary metrics for a list of past games
 * against a single opponent (sorted any order). Includes legacy score-only games.
 *
 * @param {Array<Object>} games - Array of game documents.
 * @returns {Object} Summary stats: totalGames, completedGames, wins, losses, ties, runsFor, runsAgainst, avgRunsFor, avgRunsAgainst, streak.
 */
export function computeHeadToHeadSummary(games = []) {
    const sortedDesc = [...games].sort(
        (a, b) =>
            new Date(b.gameDate || 0).getTime() -
            new Date(a.gameDate || 0).getTime(),
    );

    let wins = 0;
    let losses = 0;
    let ties = 0;
    let completedGames = 0;
    let runsFor = 0;
    let runsAgainst = 0;
    let scoredGames = 0;

    for (const game of sortedDesc) {
        const res = resolveGameResult(game);
        if (res === "won") {
            wins++;
            completedGames++;
        } else if (res === "lost") {
            losses++;
            completedGames++;
        } else if (res === "tie") {
            ties++;
            completedGames++;
        }

        const score = parseInt(String(game.score ?? "").trim(), 10);
        const oppScore = parseInt(String(game.opponentScore ?? "").trim(), 10);
        if (!Number.isNaN(score) && !Number.isNaN(oppScore)) {
            runsFor += score;
            runsAgainst += oppScore;
            scoredGames++;
        }
    }

    // Calculate current streak from most recent completed game
    let streak = null;
    let streakType = null;
    let streakCount = 0;
    for (const game of sortedDesc) {
        const res = resolveGameResult(game);
        if (!res) continue;
        if (!streakType) {
            streakType = res;
            streakCount = 1;
        } else if (res === streakType) {
            streakCount++;
        } else {
            break;
        }
    }

    if (streakType && streakCount > 0) {
        const prefix =
            streakType === "won" ? "W" : streakType === "lost" ? "L" : "T";
        streak = `${prefix}${streakCount}`;
    }

    return {
        totalGames: sortedDesc.length,
        completedGames,
        wins,
        losses,
        ties,
        runsFor,
        runsAgainst,
        avgRunsFor:
            scoredGames > 0 ? Number((runsFor / scoredGames).toFixed(1)) : 0,
        avgRunsAgainst:
            scoredGames > 0
                ? Number((runsAgainst / scoredGames).toFixed(1))
                : 0,
        streak,
    };
}
