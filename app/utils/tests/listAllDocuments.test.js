import { Query } from "node-appwrite";
import { listDocuments } from "@/utils/databases";
import { listAllDocuments } from "../listAllDocuments";

jest.mock("@/utils/databases", () => ({
    listDocuments: jest.fn(),
}));

describe("listAllDocuments", () => {
    const mockClient = { tablesDB: { id: "mock-db" } };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("returns single page without Query.offset when rows fit within pageSize", async () => {
        listDocuments.mockResolvedValueOnce({
            rows: [{ $id: "1" }, { $id: "2" }],
            total: 2,
        });

        const rows = await listAllDocuments(
            "games",
            [Query.equal("teamId", "t1")],
            mockClient,
            100,
        );

        expect(rows).toHaveLength(2);
        expect(Query.offset).not.toHaveBeenCalled();
    });

    it("paginates with Query.offset until all matching rows are fetched", async () => {
        listDocuments
            .mockResolvedValueOnce({
                rows: [{ $id: "1" }, { $id: "2" }],
                total: 3,
            })
            .mockResolvedValueOnce({
                rows: [{ $id: "3" }],
                total: 3,
            });

        const rows = await listAllDocuments("games", [], mockClient, 2);

        expect(rows.map((r) => r.$id)).toEqual(["1", "2", "3"]);
        expect(Query.offset).toHaveBeenCalledWith(2);
        expect(listDocuments).toHaveBeenCalledTimes(2);
    });
});
