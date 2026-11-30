import { verifyManager, verifyTeamProAccess } from "@/actions/utils/teamAuth";
import { readDocument } from "@/utils/databases";

jest.mock("@/utils/databases", () => ({
    readDocument: jest.fn(),
}));

describe("teamAuth utilities", () => {
    const mockClient = {
        account: {
            get: jest.fn().mockResolvedValue({ $id: "user123" }),
        },
    };

    describe("verifyManager", () => {
        it("throws when client is missing", async () => {
            await expect(verifyManager("team1")).rejects.toThrow(
                "A constructed 'client' object is strictly required for authorization.",
            );
        });
    });

    describe("verifyTeamProAccess", () => {
        it("returns false when no subscription exists", async () => {
            readDocument.mockRejectedValueOnce(new Error("Not found"));
            const result = await verifyTeamProAccess({
                teamId: "team-no-sub",
                client: mockClient,
            });
            expect(result.success).toBe(false);
            expect(result.message).toMatch(/No active Pro subscription/);
        });

        it("returns true when an active subscription is found", async () => {
            readDocument.mockResolvedValueOnce({ isActive: true });
            const result = await verifyTeamProAccess({
                teamId: "team-with-sub",
                client: mockClient,
            });
            expect(result.success).toBe(true);
        });
    });
});