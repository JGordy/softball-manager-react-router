import {
    normalizeOpponentName,
    isTrackableOpponent,
    areSimilarOpponentNames,
    findSimilarOpponents,
    resolveGameResult,
    computeHeadToHeadSummary,
} from "../opponents";

describe("app/utils/opponents", () => {
    describe("normalizeOpponentName", () => {
        it("trims, collapses whitespace, normalizes smart quotes, and lowercases", () => {
            expect(normalizeOpponentName("  Trinity   Thrashers  ")).toBe(
                "trinity thrashers",
            );
            expect(normalizeOpponentName("Joe\u2019s Joes")).toBe("joe's joes");
            expect(normalizeOpponentName("")).toBe("");
            expect(normalizeOpponentName(null)).toBe("");
        });
    });

    describe("isTrackableOpponent", () => {
        it("returns false for practices, team hangouts, empty, and TBD", () => {
            expect(
                isTrackableOpponent({
                    eventType: "practice",
                    opponent: "Practice",
                }),
            ).toBe(false);
            expect(
                isTrackableOpponent({
                    eventType: "team_hangout",
                    opponent: "Postgame",
                }),
            ).toBe(false);
            expect(
                isTrackableOpponent({ eventType: "game", opponent: "TBD" }),
            ).toBe(false);
            expect(
                isTrackableOpponent({ eventType: "game", opponent: "   " }),
            ).toBe(false);
        });

        it("returns true for valid game opponents", () => {
            expect(
                isTrackableOpponent({
                    eventType: "game",
                    opponent: "Kirkwood",
                }),
            ).toBe(true);
            expect(
                isTrackableOpponent({
                    eventType: "playoffs",
                    opponent: "Trinity Gold",
                }),
            ).toBe(true);
        });
    });

    describe("areSimilarOpponentNames & findSimilarOpponents", () => {
        it("detects punctuation differences, substrings, and typos", () => {
            expect(
                areSimilarOpponentNames(
                    { name: "Joe's Joes" },
                    { name: "Joes Joes" },
                ),
            ).toBe(true);
            expect(
                areSimilarOpponentNames(
                    { name: "Red" },
                    { name: "Trinity Red" },
                ),
            ).toBe(true);
            expect(
                areSimilarOpponentNames(
                    { name: "Kirkwood" },
                    { name: "Kirkwod" },
                ),
            ).toBe(true);
            expect(
                areSimilarOpponentNames(
                    { name: "Kirkwood" },
                    { name: "Oakhurst" },
                ),
            ).toBe(false);
        });

        it("suggests merging lower-count opponent into higher-count opponent", () => {
            const suggestions = findSimilarOpponents([
                { $id: "1", name: "Red", gameCount: 1 },
                { $id: "2", name: "Trinity Red", gameCount: 4 },
                { $id: "3", name: "Oakhurst", gameCount: 2 },
            ]);

            expect(suggestions).toHaveLength(1);
            expect(suggestions[0].source.$id).toBe("1");
            expect(suggestions[0].target.$id).toBe("2");
        });
    });

    describe("resolveGameResult & computeHeadToHeadSummary", () => {
        it("resolves explicit results and falls back to numeric score comparison", () => {
            expect(resolveGameResult({ result: "won" })).toBe("won");
            expect(resolveGameResult({ result: "draw" })).toBe("tie");
            expect(resolveGameResult({ score: "12", opponentScore: "7" })).toBe(
                "won",
            );
            expect(resolveGameResult({ score: "5", opponentScore: "13" })).toBe(
                "lost",
            );
            expect(resolveGameResult({ score: "8", opponentScore: "8" })).toBe(
                "tie",
            );
            expect(resolveGameResult({ score: null })).toBeNull();
        });

        it("computes W-L-T, runs, averages, and streak including legacy score-only games", () => {
            const games = [
                {
                    $id: "g3",
                    gameDate: "2026-06-15T23:30:00Z",
                    score: "15",
                    opponentScore: "14",
                    result: "won",
                },
                {
                    $id: "g2",
                    gameDate: "2026-05-01T23:30:00Z",
                    score: "10",
                    opponentScore: "6",
                    result: "won",
                },
                {
                    $id: "g1",
                    gameDate: "2025-05-04T16:00:00Z",
                    score: "5",
                    opponentScore: "13",
                    result: "lost",
                    playerChart: null,
                },
            ];

            const summary = computeHeadToHeadSummary(games);
            expect(summary).toEqual({
                totalGames: 3,
                completedGames: 3,
                wins: 2,
                losses: 1,
                ties: 0,
                runsFor: 30,
                runsAgainst: 33,
                avgRunsFor: 10,
                avgRunsAgainst: 11,
                streak: "W2",
            });
        });
    });
});
