import { loader } from "../opponents";
import { getTeamOpponents } from "@/loaders/opponents";
import { userContext, appwriteClientContext } from "@/contexts/router";

jest.mock("@/loaders/opponents", () => ({
    getTeamOpponents: jest.fn(),
}));

describe("opponents API", () => {
    let mockUser;
    let mockClient;
    let localContext;

    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "error").mockImplementation(() => {});

        mockUser = { $id: "user1" };
        mockClient = { tablesDB: {} };
        localContext = {
            get: jest.fn((ctx) => {
                if (ctx === userContext) return mockUser;
                if (ctx === appwriteClientContext) return mockClient;
                return null;
            }),
        };
    });

    afterEach(() => {
        console.error.mockRestore();
    });

    it("returns 401 when user or session client is missing", async () => {
        mockUser = null;

        const request = new Request("http://localhost/api/opponents?teamId=t1");
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ error: "Unauthorized" });
    });

    it("returns 400 when teamId is missing", async () => {
        const request = new Request("http://localhost/api/opponents");
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({
            error: "teamId query parameter is required",
        });
    });

    it("returns opponents for a team and optional query filter", async () => {
        const opponents = [{ $id: "opp1", name: "Kirkwood" }];
        getTeamOpponents.mockResolvedValue(opponents);

        const request = new Request(
            "http://localhost/api/opponents?teamId=t1&q=kirk",
        );
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ opponents });
        expect(getTeamOpponents).toHaveBeenCalledWith({
            teamId: "t1",
            query: "kirk",
            client: mockClient,
        });
    });

    it("returns 500 when fetching opponents throws", async () => {
        getTeamOpponents.mockRejectedValue(new Error("DB failure"));

        const request = new Request("http://localhost/api/opponents?teamId=t1");
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(500);
        expect(await response.json()).toEqual({
            error: "Failed to fetch opponents",
        });
    });
});
