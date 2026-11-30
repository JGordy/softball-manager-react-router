import { loader } from "../matchups";
import { getMatchupHistory, getMatchupGameLogs } from "@/loaders/opponents";
import { userContext, appwriteClientContext } from "@/contexts/router";
import { getTeamMembers } from "@/utils/teams";

jest.mock("@/loaders/opponents", () => ({
    getMatchupHistory: jest.fn(),
    getMatchupGameLogs: jest.fn(),
}));

jest.mock("@/utils/teams", () => ({
    getTeamMembers: jest.fn(),
}));

describe("matchups API", () => {
    let mockUser;
    let mockClient;
    let localContext;

    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "error").mockImplementation(() => {});

        mockUser = { $id: "user1" };
        mockClient = { tablesDB: {} };
        getTeamMembers.mockResolvedValue({
            memberships: [{ userId: "user1", roles: ["player"] }],
        });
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

        const request = new Request(
            "http://localhost/api/matchups?teamId=t1&opponentId=opp1",
        );
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ error: "Unauthorized" });
    });

    it("returns 400 when neither gameId nor teamId/opponentId is provided", async () => {
        const request = new Request("http://localhost/api/matchups?teamId=t1");
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({
            error: "teamId and opponentId (or gameId) are required",
        });
    });

    it("returns lazy-loaded game logs when gameId is provided", async () => {
        const mockLogsData = {
            game: { $id: "g1" },
            playerChart: [],
            opponentChart: null,
            logs: [{ $id: "l1" }],
        };
        getMatchupGameLogs.mockResolvedValue(mockLogsData);

        const request = new Request("http://localhost/api/matchups?gameId=g1");
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual(mockLogsData);
        expect(getMatchupGameLogs).toHaveBeenCalledWith({
            gameId: "g1",
            client: mockClient,
        });
    });

    it("returns matchup history when teamId and opponentId are provided", async () => {
        const mockHistory = {
            opponent: { $id: "opp1", name: "Kirkwood" },
            summary: { totalGames: 2, wins: 1, losses: 1 },
            games: [{ $id: "g1" }],
        };
        getMatchupHistory.mockResolvedValue(mockHistory);

        const request = new Request(
            "http://localhost/api/matchups?teamId=t1&opponentId=opp1&excludeGameId=g2",
        );
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual(mockHistory);
        expect(getMatchupHistory).toHaveBeenCalledWith({
            teamId: "t1",
            opponentId: "opp1",
            excludeGameId: "g2",
            client: mockClient,
        });
    });

    it("returns 403 when user is not a member of the requested team", async () => {
        getTeamMembers.mockResolvedValueOnce({ memberships: [] });

        const request = new Request(
            "http://localhost/api/matchups?teamId=t1&opponentId=opp1",
        );
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({ error: "Forbidden" });
        expect(getMatchupHistory).not.toHaveBeenCalled();
    });

    it("returns 500 when loader throws", async () => {
        getMatchupHistory.mockRejectedValue(new Error("DB failure"));

        const request = new Request(
            "http://localhost/api/matchups?teamId=t1&opponentId=opp1",
        );
        const response = await loader({ request, context: localContext });

        expect(response.status).toBe(500);
        expect(await response.json()).toEqual({
            error: "Failed to load matchup history",
        });
    });
});
