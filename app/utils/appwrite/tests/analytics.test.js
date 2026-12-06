import {
    sanitizeAnalyticsProps,
    buildSanitizedFullUrl,
    getAppwriteTracking,
    resetAppwriteTracking,
    trackAppwriteEvent,
    trackAppwritePageView,
} from "../analytics";
import { ensureClientJWT } from "../client";
import { Analytics, Tracking } from "appwrite";

const mockTrack = jest.fn();
const mockPageview = jest.fn();

jest.mock("appwrite", () => ({
    Analytics: jest.fn().mockImplementation(() => ({})),
    Tracking: jest.fn().mockImplementation(() => ({
        track: mockTrack,
        pageview: mockPageview,
    })),
}));

jest.mock("../client", () => ({
    client: {},
    ensureClientJWT: jest.fn().mockResolvedValue("mock-jwt"),
}));

describe("Appwrite Analytics adapter", () => {
    const originalEnv = process.env;

    beforeEach(() => {
        jest.clearAllMocks();
        resetAppwriteTracking();
        process.env = {
            ...originalEnv,
            NODE_ENV: "production",
            VITE_APPWRITE_ANALYTICS_PROPERTY_ID: "prop-123",
            VITE_APPWRITE_HOST_URL: "https://nyc.cloud.appwrite.io/v1",
            VITE_APPWRITE_PROJECT_ID: "proj-123",
        };
    });

    afterAll(() => {
        process.env = originalEnv;
    });

    describe("sanitizeAnalyticsProps", () => {
        it("filters null/undefined, stringifies objects, and caps at 16 keys", () => {
            const input = {
                nil: null,
                undef: undefined,
                nested: { a: 1 },
            };
            for (let i = 1; i <= 20; i += 1) {
                input[`k${i}`] = `v${i}`;
            }

            const result = sanitizeAnalyticsProps(input);
            expect(result.nil).toBeUndefined();
            expect(result.undef).toBeUndefined();
            expect(result.nested).toBe('{"a":1}');
            expect(Object.keys(result)).toHaveLength(16);
        });

        it("returns undefined for empty or non-object inputs", () => {
            expect(sanitizeAnalyticsProps(undefined)).toBeUndefined();
            expect(sanitizeAnalyticsProps(null)).toBeUndefined();
            expect(sanitizeAnalyticsProps([])).toBeUndefined();
            expect(sanitizeAnalyticsProps({ a: undefined })).toBeUndefined();
        });
    });

    describe("buildSanitizedFullUrl", () => {
        it("prepends window.location.origin for root-relative paths", () => {
            expect(buildSanitizedFullUrl("/team/:teamId")).toBe(
                `${window.location.origin}/team/:teamId`,
            );
        });
    });

    describe("getAppwriteTracking", () => {
        it("caches a single Tracking instance for the configured propertyId", () => {
            const t1 = getAppwriteTracking();
            const t2 = getAppwriteTracking();

            expect(t1).not.toBeNull();
            expect(t1).toBe(t2);
            expect(Analytics).toHaveBeenCalledTimes(1);
            expect(Tracking).toHaveBeenCalledWith(
                expect.any(Object),
                "prop-123",
            );
        });

        it("returns null if propertyId is missing", () => {
            delete process.env.VITE_APPWRITE_ANALYTICS_PROPERTY_ID;
            expect(getAppwriteTracking()).toBeNull();
        });
    });

    describe("trackAppwriteEvent", () => {
        it("awaits ensureClientJWT and sends sanitized props in production", async () => {
            await trackAppwriteEvent("Save Lineup", {
                teamId: "t1",
                ignored: undefined,
            });

            expect(ensureClientJWT).toHaveBeenCalledTimes(1);
            expect(mockTrack).toHaveBeenCalledWith("Save Lineup", {
                props: { teamId: "t1" },
            });
        });

        it("does not send live events in non-production environments", async () => {
            process.env.NODE_ENV = "development";
            const logSpy = jest
                .spyOn(console, "log")
                .mockImplementation(() => {});

            await trackAppwriteEvent("Save Lineup", { teamId: "t1" });

            expect(mockTrack).not.toHaveBeenCalled();
            expect(logSpy).toHaveBeenCalledWith(
                '[Appwrite Analytics] Track Event: "Save Lineup"',
                { teamId: "t1" },
            );
            logSpy.mockRestore();
        });
    });

    describe("trackAppwritePageView", () => {
        it("awaits ensureClientJWT, sends full sanitized URL pageview, and fires entity events", async () => {
            await trackAppwritePageView("/team/:teamId/events/:eventId", {
                teamId: "t1",
                eventId: "e1",
            });

            const expectedUrl = `${window.location.origin}/team/:teamId/events/:eventId`;
            expect(ensureClientJWT).toHaveBeenCalledTimes(1);
            expect(mockPageview).toHaveBeenCalledWith(expectedUrl);
            expect(mockTrack).toHaveBeenCalledWith("view_team", {
                url: expectedUrl,
                props: { teamId: "t1" },
            });
            expect(mockTrack).toHaveBeenCalledWith("view_event", {
                url: expectedUrl,
                props: { eventId: "e1" },
            });
        });
    });
});
