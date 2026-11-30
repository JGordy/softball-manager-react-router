import {
    createDocument,
    deleteDocument,
    listDocuments,
    readDocument,
    updateDocument,
} from "@/utils/databases.js";
import { hasBadWords } from "@/utils/badWordsApi";
import { verifyManager } from "../utils/teamAuth.js";
import {
    findOrCreateOpponent,
    renameOpponent,
    mergeOpponents,
} from "../opponents";

jest.mock("@/utils/databases.js", () => ({
    createDocument: jest.fn(),
    deleteDocument: jest.fn(),
    listDocuments: jest.fn(),
    readDocument: jest.fn(),
    updateDocument: jest.fn(),
}));

jest.mock("@/utils/badWordsApi", () => ({
    hasBadWords: jest.fn(),
}));

jest.mock("../utils/teamAuth.js", () => ({
    verifyManager: jest.fn(),
}));

describe("app/actions/opponents", () => {
    const mockClient = { tablesDB: { id: "mock-db" } };

    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "error").mockImplementation(() => {});
        hasBadWords.mockResolvedValue(false);
        verifyManager.mockResolvedValue({
            success: true,
            user: { $id: "mgr1" },
        });
    });

    afterEach(() => {
        console.error.mockRestore();
    });

    describe("findOrCreateOpponent", () => {
        it("returns existing opponent if normalizedName matches", async () => {
            const existing = {
                $id: "opp1",
                teamId: "team1",
                name: "Joe’s Joes",
                normalizedName: "joe's joes",
            };
            listDocuments.mockResolvedValueOnce({ rows: [existing] });

            const result = await findOrCreateOpponent({
                name: "  Joe's   Joes ",
                teamId: "team1",
                client: mockClient,
            });

            expect(result).toEqual(existing);
            expect(createDocument).not.toHaveBeenCalled();
        });

        it("creates new team-scoped opponent with team permissions when not found", async () => {
            listDocuments.mockResolvedValueOnce({ rows: [] });
            createDocument.mockResolvedValueOnce({
                $id: "opp_new",
                teamId: "team1",
                name: "Wildcats",
                normalizedName: "wildcats",
            });

            const result = await findOrCreateOpponent({
                name: "Wildcats",
                teamId: "team1",
                client: mockClient,
            });

            expect(result.$id).toBe("opp_new");
            expect(createDocument).toHaveBeenCalledWith(
                "opponents",
                expect.any(String),
                {
                    teamId: "team1",
                    name: "Wildcats",
                    normalizedName: "wildcats",
                },
                expect.arrayContaining([expect.stringContaining("team:team1")]),
                mockClient,
            );
        });

        it("rejects offensive opponent names before creating a new record", async () => {
            listDocuments.mockResolvedValueOnce({ rows: [] });
            hasBadWords.mockResolvedValueOnce(true);

            await expect(
                findOrCreateOpponent({
                    name: "BadWord Team",
                    teamId: "team1",
                    client: mockClient,
                }),
            ).rejects.toMatchObject({ code: 400 });

            expect(createDocument).not.toHaveBeenCalled();
        });
    });

    describe("renameOpponent", () => {
        it("rejects non-managers", async () => {
            verifyManager.mockResolvedValueOnce({
                success: false,
                message: "Forbidden",
            });

            const res = await renameOpponent({
                opponentId: "opp1",
                name: "New Name",
                teamId: "team1",
                client: mockClient,
            });

            expect(res.success).toBe(false);
            expect(res.status).toBe(403);
        });

        it("renames opponent and cascades display name onto team games", async () => {
            readDocument.mockResolvedValueOnce({
                $id: "opp1",
                teamId: "team1",
                name: "Old Name",
            });
            listDocuments
                .mockResolvedValueOnce({ rows: [] }) // conflict check
                .mockResolvedValueOnce({
                    rows: [
                        { $id: "g1", seasons: "s1" },
                        { $id: "g2", seasons: "", seasonId: "" },
                    ],
                });
            updateDocument.mockResolvedValue({ $id: "opp1", name: "New Name" });

            const res = await renameOpponent({
                opponentId: "opp1",
                name: "New Name",
                teamId: "team1",
                client: mockClient,
            });

            expect(res.success).toBe(true);
            expect(updateDocument).toHaveBeenCalledWith(
                "opponents",
                "opp1",
                { name: "New Name", normalizedName: "new name" },
                mockClient,
            );
            expect(updateDocument).toHaveBeenCalledWith(
                "games",
                "g1",
                { opponent: "New Name" },
                mockClient,
            );
            expect(updateDocument).toHaveBeenCalledWith(
                "games",
                "g2",
                { opponent: "New Name", seasons: null },
                mockClient,
            );
        });
        it("reports partialSync when any game fails to sync display name on rename", async () => {
            readDocument.mockResolvedValueOnce({
                $id: "opp1",
                teamId: "team1",
                name: "Old Name",
            });
            listDocuments
                .mockResolvedValueOnce({ rows: [] })
                .mockResolvedValueOnce({
                    rows: [
                        { $id: "g1", seasons: "s1" },
                        { $id: "g2", seasons: "s1" },
                    ],
                });
            updateDocument
                .mockResolvedValueOnce({ $id: "opp1", name: "New Name" })
                .mockResolvedValueOnce({ $id: "g1" })
                .mockRejectedValueOnce(new Error("Write failed"));
            jest.spyOn(console, "warn").mockImplementation(() => {});

            const res = await renameOpponent({
                opponentId: "opp1",
                name: "New Name",
                teamId: "team1",
                client: mockClient,
            });

            expect(res.success).toBe(true);
            expect(res.partialSync).toBe(true);
            expect(res.updatedGamesCount).toBe(1);
            expect(res.failedGamesCount).toBe(1);
            expect(res.message).toMatch(/1 game failed to update/i);
        });
    });

    describe("mergeOpponents", () => {
        it("reassigns source games to target opponent and deletes source", async () => {
            readDocument
                .mockResolvedValueOnce({
                    $id: "opp_src",
                    teamId: "team1",
                    name: "Grant Park Borrachos",
                })
                .mockResolvedValueOnce({
                    $id: "opp_tgt",
                    teamId: "team1",
                    name: "Grant Park - Borrachos",
                });
            listDocuments.mockResolvedValueOnce({
                rows: [{ $id: "g1", seasons: "s1" }],
            });
            updateDocument.mockResolvedValueOnce({ $id: "g1" });
            deleteDocument.mockResolvedValueOnce({});

            const res = await mergeOpponents({
                sourceOpponentId: "opp_src",
                targetOpponentId: "opp_tgt",
                teamId: "team1",
                client: mockClient,
            });

            expect(res.success).toBe(true);
            expect(res.updatedGamesCount).toBe(1);
            expect(updateDocument).toHaveBeenCalledWith(
                "games",
                "g1",
                {
                    opponentId: "opp_tgt",
                    opponent: "Grant Park - Borrachos",
                },
                mockClient,
            );
            expect(deleteDocument).toHaveBeenCalledWith(
                "opponents",
                "opp_src",
                mockClient,
            );
        });

        it("keeps source opponent and returns error when any game update fails", async () => {
            readDocument
                .mockResolvedValueOnce({
                    $id: "opp_src",
                    teamId: "team1",
                    name: "Grant Park Borrachos",
                })
                .mockResolvedValueOnce({
                    $id: "opp_tgt",
                    teamId: "team1",
                    name: "Grant Park - Borrachos",
                });
            listDocuments.mockResolvedValueOnce({
                rows: [
                    { $id: "g1", seasons: "s1" },
                    { $id: "g2", seasons: "s1" },
                ],
                total: 2,
            });
            updateDocument
                .mockResolvedValueOnce({ $id: "g1" })
                .mockRejectedValueOnce(new Error("Write failed"));

            const res = await mergeOpponents({
                sourceOpponentId: "opp_src",
                targetOpponentId: "opp_tgt",
                teamId: "team1",
                client: mockClient,
            });

            expect(res.success).toBe(false);
            expect(res.partialUpdate).toBe(true);
            expect(res.updatedGamesCount).toBe(1);
            expect(res.failedGamesCount).toBe(1);
            expect(deleteDocument).not.toHaveBeenCalled();
        });

        it("paginates across multiple batches when merging more than 100 games", async () => {
            const { Query } = require("node-appwrite");

            const page1 = Array.from({ length: 100 }, (_, i) => ({
                $id: `g${i}`,
                seasons: "s1",
            }));
            const page2 = [{ $id: "g100", seasons: "s1" }];

            readDocument
                .mockResolvedValueOnce({
                    $id: "opp_src",
                    teamId: "team1",
                    name: "Old",
                })
                .mockResolvedValueOnce({
                    $id: "opp_tgt",
                    teamId: "team1",
                    name: "Target",
                });
            listDocuments
                .mockResolvedValueOnce({ rows: page1, total: 101 })
                .mockResolvedValueOnce({ rows: page2, total: 101 });
            updateDocument.mockResolvedValue({ ok: true });
            deleteDocument.mockResolvedValueOnce({});

            const res = await mergeOpponents({
                sourceOpponentId: "opp_src",
                targetOpponentId: "opp_tgt",
                teamId: "team1",
                client: mockClient,
            });

            expect(res.success).toBe(true);
            expect(res.updatedGamesCount).toBe(101);
            expect(Query.offset).toHaveBeenCalledWith(100);
            expect(deleteDocument).toHaveBeenCalledWith(
                "opponents",
                "opp_src",
                mockClient,
            );
        });
    });
});
