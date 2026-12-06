import { render, act } from "@testing-library/react";
import { useLocation, useMatches } from "react-router";
import { AnalyticsTracker } from "./AnalyticsTracker";
import { trackAppwritePageView } from "@/utils/appwrite/analytics";

jest.mock("react-router", () => ({
    useLocation: jest.fn(),
    useMatches: jest.fn(),
}));

jest.mock("@/utils/appwrite/analytics", () => ({
    ENTITY_EVENT_MAP: [
        ["teamId", "view_team"],
        ["userId", "view_user"],
        ["seasonId", "view_season"],
        ["eventId", "view_event"],
    ],
    trackAppwriteEvent: jest.fn().mockResolvedValue(undefined),
    trackAppwritePageView: jest.fn().mockResolvedValue(undefined),
}));

describe("AnalyticsTracker", () => {
    let originalUmami;
    let mockTrack;

    beforeEach(() => {
        originalUmami = window.umami;
        mockTrack = jest.fn();
        window.umami = { track: mockTrack };

        useLocation.mockReturnValue({ pathname: "/test" });
        useMatches.mockReturnValue([]);

        jest.clearAllMocks();
        jest.useFakeTimers();
    });

    afterEach(() => {
        if (typeof originalUmami === "undefined") {
            delete window.umami;
        } else {
            window.umami = originalUmami;
        }
        jest.useRealTimers();
    });

    it("tracks page view on mount for both Umami and Appwrite", () => {
        render(<AnalyticsTracker />);
        expect(mockTrack).toHaveBeenCalledWith({ url: "/test" });
        expect(trackAppwritePageView).toHaveBeenCalledWith("/test", {});
    });

    it("replaces route params with placeholders and sends metadata to both providers", () => {
        useLocation.mockReturnValue({ pathname: "/team/123/events/456" });
        useMatches.mockReturnValue([
            { params: { teamId: "123", eventId: "456" } },
        ]);

        render(<AnalyticsTracker />);

        expect(mockTrack).toHaveBeenCalledWith(
            expect.objectContaining({
                url: "/team/:teamId/events/:eventId",
                teamId: "123",
                eventId: "456",
            }),
        );
        expect(mockTrack).toHaveBeenCalledWith("view_team", { teamId: "123" });
        expect(mockTrack).toHaveBeenCalledWith("view_event", {
            eventId: "456",
        });

        expect(trackAppwritePageView).toHaveBeenCalledWith(
            "/team/:teamId/events/:eventId",
            { teamId: "123", eventId: "456" },
        );
    });

    it("retries Umami if not available initially without duplicating Appwrite pageview", () => {
        delete window.umami;

        render(<AnalyticsTracker />);
        expect(mockTrack).not.toHaveBeenCalled();
        expect(trackAppwritePageView).toHaveBeenCalledTimes(1);

        window.umami = { track: mockTrack };

        act(() => {
            jest.advanceTimersByTime(500);
        });

        expect(mockTrack).toHaveBeenCalledWith({ url: "/test" });
        expect(trackAppwritePageView).toHaveBeenCalledTimes(1);
    });

    it("cleans up interval on unmount", () => {
        delete window.umami;
        const clearIntervalSpy = jest.spyOn(global, "clearInterval");

        const { unmount } = render(<AnalyticsTracker />);
        unmount();

        expect(clearIntervalSpy).toHaveBeenCalled();
        clearIntervalSpy.mockRestore();
    });
});
