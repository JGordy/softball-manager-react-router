import { client, ensureClientJWT, resetClientJWT } from "../client";

jest.mock("appwrite", () => ({
    Client: jest.fn().mockImplementation(() => ({
        setEndpoint: jest.fn().mockReturnThis(),
        setProject: jest.fn().mockReturnThis(),
        setJWT: jest.fn().mockReturnThis(),
    })),
    Databases: jest.fn(),
    Account: jest.fn(),
    Teams: jest.fn(),
    Avatars: jest.fn(),
}));

describe("Appwrite client JWT helper", () => {
    beforeEach(() => {
        resetClientJWT();
        jest.clearAllMocks();
        global.fetch = jest.fn();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("fetches /api/session, sets JWT on client, and caches it", async () => {
        global.fetch.mockResolvedValueOnce({
            ok: true,
            json: jest.fn().mockResolvedValue({ jwt: "jwt-123" }),
        });

        const first = await ensureClientJWT();
        const second = await ensureClientJWT();

        expect(first).toBe("jwt-123");
        expect(second).toBe("jwt-123");
        expect(global.fetch).toHaveBeenCalledTimes(1);
        expect(client.setJWT).toHaveBeenCalledWith("jwt-123");
    });

    it("deduplicates concurrent calls to ensureClientJWT", async () => {
        let resolveFetch;
        global.fetch.mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    resolveFetch = resolve;
                }),
        );

        const p1 = ensureClientJWT();
        const p2 = ensureClientJWT();
        resolveFetch({
            ok: true,
            json: jest.fn().mockResolvedValue({ jwt: "concurrent-jwt" }),
        });

        const [r1, r2] = await Promise.all([p1, p2]);
        expect(r1).toBe("concurrent-jwt");
        expect(r2).toBe("concurrent-jwt");
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    it("refreshes the JWT after the 14-minute TTL expires", async () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2026-12-05T00:00:00Z"));

        global.fetch
            .mockResolvedValueOnce({
                ok: true,
                json: jest.fn().mockResolvedValue({ jwt: "jwt-1" }),
            })
            .mockResolvedValueOnce({
                ok: true,
                json: jest.fn().mockResolvedValue({ jwt: "jwt-2" }),
            });

        expect(await ensureClientJWT()).toBe("jwt-1");

        // Advance 14 minutes + 1ms
        jest.advanceTimersByTime(14 * 60 * 1000 + 1);

        expect(await ensureClientJWT()).toBe("jwt-2");
        expect(global.fetch).toHaveBeenCalledTimes(2);
        expect(client.setJWT).toHaveBeenLastCalledWith("jwt-2");
    });

    it("returns null and does not call setJWT when /api/session fails or returns null", async () => {
        global.fetch.mockResolvedValueOnce({ ok: false });
        expect(await ensureClientJWT()).toBeNull();
        expect(client.setJWT).not.toHaveBeenCalled();

        resetClientJWT();
        global.fetch.mockResolvedValueOnce({
            ok: true,
            json: jest.fn().mockResolvedValue({ jwt: null }),
        });
        expect(await ensureClientJWT()).toBeNull();
        expect(client.setJWT).not.toHaveBeenCalled();
    });

    it("does not clear a newer pendingJwtPromise when resetClientJWT is called mid-flight", async () => {
        let resolveFirst;
        let resolveSecond;
        global.fetch
            .mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        resolveFirst = resolve;
                    }),
            )
            .mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        resolveSecond = resolve;
                    }),
            );

        const firstPromise = ensureClientJWT();
        resetClientJWT();
        const secondPromise = ensureClientJWT();

        expect(global.fetch).toHaveBeenCalledTimes(2);

        resolveFirst({
            ok: true,
            json: jest.fn().mockResolvedValue({ jwt: "stale-jwt" }),
        });
        await firstPromise;

        // Resolving the first request must not clear the newer pendingJwtPromise
        const thirdPromise = ensureClientJWT();
        expect(global.fetch).toHaveBeenCalledTimes(2);

        resolveSecond({
            ok: true,
            json: jest.fn().mockResolvedValue({ jwt: "fresh-jwt" }),
        });
        expect(await secondPromise).toBe("fresh-jwt");
        expect(await thirdPromise).toBe("fresh-jwt");
        expect(client.setJWT).toHaveBeenLastCalledWith("fresh-jwt");
    });
});
