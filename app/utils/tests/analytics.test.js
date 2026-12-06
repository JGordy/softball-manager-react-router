import {
    trackEvent,
    identifyUser,
    trackUmamiPageView,
    trackAppwriteRoutePageView,
} from "../analytics";
import {
    trackAppwriteEvent,
    trackAppwritePageView,
} from "../appwrite/analytics";
import { ensureClientJWT, resetClientJWT } from "../appwrite/client";

jest.mock("../appwrite/analytics", () => ({
    ENTITY_EVENT_MAP: [
        ["teamId", "view_team"],
        ["userId", "view_user"],
        ["seasonId", "view_season"],
        ["eventId", "view_event"],
    ],
    trackAppwriteEvent: jest.fn().mockResolvedValue(undefined),
    trackAppwritePageView: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("../appwrite/client", () => ({
    ensureClientJWT: jest.fn().mockResolvedValue("refreshed-jwt"),
    resetClientJWT: jest.fn(),
}));

describe("analytics utility", () => {
    let originalUmami;
    let consoleLogSpy;
    let consoleErrorSpy;

    beforeEach(() => {
        originalUmami = window.umami;
        consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});
        consoleErrorSpy = jest
            .spyOn(console, "error")
            .mockImplementation(() => {});

        jest.clearAllMocks();
        delete window.umami;
    });

    afterEach(() => {
        window.umami = originalUmami;
        consoleLogSpy.mockRestore();
        consoleErrorSpy.mockRestore();
    });

    it("should call both window.umami.track and trackAppwriteEvent", () => {
        const mockTrack = jest.fn();
        window.umami = { track: mockTrack };

        const eventName = "Test Event";
        const eventData = { foo: "bar" };

        trackEvent(eventName, eventData);

        expect(mockTrack).toHaveBeenCalledWith(eventName, eventData);
        expect(trackAppwriteEvent).toHaveBeenCalledWith(eventName, eventData);
        expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it("should log to console in dev mode if window.umami is missing and still call Appwrite", () => {
        const eventName = "Dev Event";
        const eventData = { env: "dev" };

        trackEvent(eventName, eventData);

        expect(consoleLogSpy).toHaveBeenCalledWith(
            `[Umami Analytics] Track Event: "${eventName}"`,
            eventData,
        );
        expect(trackAppwriteEvent).toHaveBeenCalledWith(eventName, eventData);
    });

    it("should still call trackAppwriteEvent if Umami throws", () => {
        window.umami = {
            track: () => {
                throw new Error("Umami Failed");
            },
        };

        trackEvent("Failing Event", { teamId: "t1" });

        expect(consoleErrorSpy).toHaveBeenCalledWith(
            "Error tracking event with Umami:",
            expect.any(Error),
        );
        expect(trackAppwriteEvent).toHaveBeenCalledWith("Failing Event", {
            teamId: "t1",
        });
    });

    describe("pageviews", () => {
        it("trackUmamiPageView sends sanitized URL and entity events", () => {
            const mockTrack = jest.fn();
            window.umami = { track: mockTrack };

            const ok = trackUmamiPageView("/team/:teamId", { teamId: "t1" });

            expect(ok).toBe(true);
            expect(mockTrack).toHaveBeenCalledWith({
                url: "/team/:teamId",
                teamId: "t1",
            });
            expect(mockTrack).toHaveBeenCalledWith("view_team", {
                teamId: "t1",
            });
        });

        it("trackAppwriteRoutePageView delegates to trackAppwritePageView", () => {
            trackAppwriteRoutePageView("/team/:teamId", { teamId: "t1" });
            expect(trackAppwritePageView).toHaveBeenCalledWith(
                "/team/:teamId",
                { teamId: "t1" },
            );
        });
    });

    describe("identifyUser", () => {
        it("should call window.umami.identify and refresh Appwrite client JWT", () => {
            const mockIdentify = jest.fn();
            window.umami = { identify: mockIdentify };

            identifyUser("user-123");

            expect(mockIdentify).toHaveBeenCalledWith("user-123");
            expect(resetClientJWT).toHaveBeenCalledTimes(1);
            expect(ensureClientJWT).toHaveBeenCalledTimes(1);
        });

        it("should log in dev mode if window.umami is missing and still refresh Appwrite JWT", () => {
            identifyUser("dev-user-123");

            expect(consoleLogSpy).toHaveBeenCalledWith(
                `[Umami Analytics] Identify User: "dev-user-123"`,
            );
            expect(resetClientJWT).toHaveBeenCalledTimes(1);
            expect(ensureClientJWT).toHaveBeenCalledTimes(1);
        });
    });
});
