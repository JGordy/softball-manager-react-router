import { render, act } from "@testing-library/react";
import PresenceTracker from "../PresenceTracker";
import { client, ensureClientJWT } from "@/utils/appwrite/client";
import { Realtime } from "appwrite";

// Mock the global client and shared JWT helper
jest.mock("@/utils/appwrite/client", () => ({
    client: {
        setJWT: jest.fn(),
    },
    ensureClientJWT: jest.fn(),
}));

// Mock the appwrite library
const mockUpsertPresence = jest.fn();
jest.mock("appwrite", () => ({
    Realtime: jest.fn().mockImplementation(() => ({
        upsertPresence: mockUpsertPresence,
    })),
    ID: {
        unique: jest.fn(() => "mock-presence-id"),
    },
    Permission: {
        read: jest.fn(() => "read"),
    },
    Role: {
        users: jest.fn(() => "users"),
    },
}));

describe("PresenceTracker", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("ensures client JWT and calls upsertPresence when authenticated", async () => {
        ensureClientJWT.mockResolvedValueOnce("mock-jwt-token");

        await act(async () => {
            render(<PresenceTracker />);
        });

        expect(ensureClientJWT).toHaveBeenCalledTimes(1);
        expect(Realtime).toHaveBeenCalledWith(client);
        expect(mockUpsertPresence).toHaveBeenCalledWith({
            presenceId: "mock-presence-id",
            status: "online",
            permissions: ["read"],
        });
    });

    it("does not call upsertPresence if ensureClientJWT returns null", async () => {
        ensureClientJWT.mockResolvedValueOnce(null);

        await act(async () => {
            render(<PresenceTracker />);
        });

        expect(ensureClientJWT).toHaveBeenCalledTimes(1);
        expect(mockUpsertPresence).not.toHaveBeenCalled();
    });
});
