import { listDocuments, readDocument } from "@/utils/databases";
import {
    getTeamOpponents,
    getPreviousMatchupsSummary,
    getMatchupHistory,
    getMatchupGameLogs,
} from "../opponents";

jest.mock("@/utils/databases", () => ({
    listDocuments: jest.fn(),
    readDocument: jest.fn(),
}));

describe("app/loaders/opponents", () => {
    const mockClient = { tablesDB: { id: "mock-db" } };

    beforeEach(() => {
        jest.clearAllMocks();
        listDocuments.mockReset();
        readDocument.mockReset();
        jest.spyOn(console, "warn").mockImplementation(() => {});
    });

    afterEach(() => {
        console.warn.mockRestore();
    });

    describe("getTeamOpponents", () => {
        it("returns opponents enriched with counts, record, and sorted by recency", async () => {
            listDocuments
                .mockResolvedValueOnce({
                    rows: [
                        { $id: "opp1", teamId: "team1", name: "Kirkwood" },
                        { $id: "opp2", teamId: "team1", name: "Oakhurst" },
                    ],
                })
                .mockResolvedValueOnce({
                    rows: [
                        {
                            $id: "g1",
                            opponentId: "opp1",
                            gameDate: "2025-05-04T16:00:00Z",
                            score: "5",
                            opponentScore: "13",
                            result: "lost",
                        },
                        {
                            $id: "g2",
                            opponentId: "opp2",
                            gameDate: "2026-11-15T21:45:00Z",
                            score: "10",
                            opponentScore: "4",
                            result: "won",
                        },
                    ],
                });

            const result = await getTeamOpponents({
                teamId: "team1",
                client: mockClient,
            });

            expect(result).toHaveLength(2);
            expect(result[0].$id).toBe("opp2");
            expect(result[0].wins).toBe(1);
            expect(result[1].$id).toBe("opp1");
            expect(result[1].losses).toBe(1);
        });

        it("filters by query string", async () => {
            listDocuments
                .mockResolvedValueOnce({
                    rows: [
                        { $id: "opp1", teamId: "team1", name: "Kirkwood" },
                        { $id: "opp2", teamId: "team1", name: "Oakhurst" },
                    ],
                })
                .mockResolvedValueOnce({ rows: [] });

            const result = await getTeamOpponents({
                teamId: "team1",
                query: "kirk",
                client: mockClient,
            });

            expect(result).toHaveLength(1);
            expect(result[0].name).toBe("Kirkwood");
        });
    });

    describe("getPreviousMatchupsSummary", () => {
        it("excludes current game and future unplayed games", async () => {
            listDocuments.mockResolvedValueOnce({
                rows: [
                    {
                        $id: "current",
                        gameDate: "2099-01-01T18:00:00Z",
                        result: null,
                    },
                    {
                        $id: "futureOther",
                        gameDate: "2099-02-01T18:00:00Z",
                        result: null,
                    },
                    {
                        $id: "past1",
                        gameDate: "2026-06-01T18:00:00Z",
                        score: "12",
                        opponentScore: "8",
                        result: "won",
                    },
                ],
            });

            const summary = await getPreviousMatchupsSummary({
                teamId: "team1",
                opponentId: "opp1",
                excludeGameId: "current",
                client: mockClient,
            });

            expect(summary).toEqual(
                expect.objectContaining({
                    opponentId: "opp1",
                    totalGames: 1,
                    wins: 1,
                    losses: 0,
                }),
            );
        });
    });

    describe("getMatchupHistory", () => {
        it("returns opponent doc, summary, and enriched past games with season names", async () => {
            readDocument.mockResolvedValueOnce({
                $id: "opp1",
                name: "Kirkwood",
            });
            listDocuments
                .mockResolvedValueOnce({
                    rows: [
                        {
                            $id: "g1",
                            teamId: "team1",
                            opponentId: "opp1",
                            opponent: "Kirkwood",
                            gameDate: "2025-05-04T16:00:00Z",
                            score: "5",
                            opponentScore: "13",
                            result: "lost",
                            playerChart: null,
                            seasons: "s1",
                        },
                    ],
                })
                .mockResolvedValueOnce({
                    rows: [{ $id: "s1", seasonName: "Spring 2025" }],
                })
                .mockResolvedValueOnce({
                    rows: [],
                    total: 0,
                });

            const res = await getMatchupHistory({
                teamId: "team1",
                opponentId: "opp1",
                client: mockClient,
            });

            expect(res.opponent.name).toBe("Kirkwood");
            expect(res.summary.losses).toBe(1);
            expect(res.summary.batting).toBeNull();
            expect(res.games[0]).toEqual(
                expect.objectContaining({
                    $id: "g1",
                    seasonName: "Spring 2025",
                    hasLineup: false,
                    hasScore: true,
                }),
            );
        });

        it("aggregates series batting metrics across games with game_logs", async () => {
            readDocument.mockResolvedValueOnce({
                $id: "opp1",
                name: "Kirkwood",
            });
            listDocuments
                .mockResolvedValueOnce({
                    rows: [
                        {
                            $id: "g2",
                            teamId: "team1",
                            opponentId: "opp1",
                            opponent: "Kirkwood",
                            gameDate: "2026-05-17T17:15:00Z",
                            isHomeGame: false,
                            score: "11",
                            opponentScore: "13",
                            result: "lost",
                            playerChart: JSON.stringify([
                                { $id: "p1", firstName: "Tom", lastName: "H" },
                            ]),
                            seasons: "s2",
                        },
                    ],
                })
                .mockResolvedValueOnce({
                    rows: [{ $id: "s2", seasonName: "Spring 2026" }],
                })
                .mockResolvedValueOnce({
                    rows: [
                        {
                            $id: "l1",
                            gameId: "g2",
                            playerId: "p1",
                            halfInning: "top",
                            eventType: "double",
                            rbi: 0,
                        },
                        {
                            $id: "l2",
                            gameId: "g2",
                            playerId: "p1",
                            halfInning: "top",
                            eventType: "walk",
                            rbi: 0,
                        },
                        {
                            $id: "l3",
                            gameId: "g2",
                            playerId: "p1",
                            halfInning: "top",
                            eventType: "out",
                            rbi: 0,
                        },
                        {
                            $id: "l4",
                            gameId: "g2",
                            playerId: "opp1",
                            halfInning: "bottom",
                            eventType: "homerun",
                            rbi: 1,
                        },
                    ],
                    total: 4,
                });

            const res = await getMatchupHistory({
                teamId: "team1",
                opponentId: "opp1",
                client: mockClient,
            });

            expect(res.summary.batting).toEqual(
                expect.objectContaining({
                    loggedGames: 1,
                    PA: 3,
                    AB: 2,
                    H: 1,
                    BB: 1,
                    AVG: ".500",
                    OBP: ".667",
                    SLG: "1.000",
                    OPS: "1.667",
                }),
            );
        });
    });

    describe("getMatchupGameLogs", () => {
        it("returns parsed playerChart, opponentChart, and logs", async () => {
            readDocument.mockResolvedValueOnce({
                $id: "g1",
                playerChart: JSON.stringify([{ $id: "p1", firstName: "Joe" }]),
                opponentLineup: JSON.stringify([
                    { $id: "OPP_BAT_1", firstName: "Batter", lastName: "1" },
                ]),
            });
            listDocuments.mockResolvedValueOnce({
                rows: [{ $id: "log1", eventType: "single" }],
            });

            const res = await getMatchupGameLogs({
                gameId: "g1",
                client: mockClient,
            });

            expect(res.playerChart).toHaveLength(1);
            expect(res.opponentChart).toHaveLength(1);
            expect(res.logs).toHaveLength(1);
        });
    });
});
