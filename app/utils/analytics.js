import {
    trackAppwriteEvent,
    trackAppwritePageView,
} from "./appwrite/analytics";
import { ensureClientJWT, resetClientJWT } from "./appwrite/client";

const ENTITY_EVENT_MAP = [
    ["teamId", "view_team"],
    ["userId", "view_user"],
    ["seasonId", "view_season"],
    ["eventId", "view_event"],
];

/**
 * Safely track a custom event across configured analytics providers (Umami + Appwrite Analytics).
 *
 * @param {string} name - The name of the event (e.g., 'Save Lineup')
 * @param {Object} [data] - Optional metadata for the event (e.g., { teamId: '123' })
 */
export const trackEvent = (name, data) => {
    try {
        if (typeof window !== "undefined" && window.umami) {
            window.umami.track(name, data);
        } else if (import.meta.env.DEV) {
            // Log to console in dev mode for debugging
            console.log(`[Umami Analytics] Track Event: "${name}"`, data);
        }
    } catch (error) {
        console.error("Error tracking event with Umami:", error);
    }

    try {
        void trackAppwriteEvent(name, data);
    } catch (error) {
        console.error("Error tracking event with Appwrite Analytics:", error);
    }
};

/**
 * Track a sanitized SPA pageview and entity events with Umami if loaded.
 *
 * @param {string} url - Sanitized route path (e.g., '/team/:teamId')
 * @param {Record<string, string>} [whitelistedParams]
 * @returns {boolean} True if Umami was available and tracked the pageview.
 */
export const trackUmamiPageView = (url, whitelistedParams = {}) => {
    if (
        typeof window === "undefined" ||
        !window.umami ||
        typeof window.umami.track !== "function"
    ) {
        return false;
    }

    try {
        window.umami.track({ url, ...whitelistedParams });

        for (const [paramKey, eventName] of ENTITY_EVENT_MAP) {
            const value = whitelistedParams[paramKey];
            if (value) {
                window.umami.track(eventName, { [paramKey]: value });
            }
        }
        return true;
    } catch (error) {
        console.error("Umami tracking failed:", error);
        return false;
    }
};

/**
 * Track a sanitized SPA pageview and entity events with Appwrite Analytics.
 *
 * @param {string} url - Sanitized route path (e.g., '/team/:teamId')
 * @param {Record<string, string>} [whitelistedParams]
 */
export const trackAppwriteRoutePageView = (url, whitelistedParams = {}) => {
    try {
        void trackAppwritePageView(url, whitelistedParams);
    } catch (error) {
        console.error("Appwrite Analytics tracking failed:", error);
    }
};

/**
 * Identify the current user with a unique ID.
 * Updates Umami and refreshes the Appwrite client JWT so subsequent Appwrite events
 * are attributed to the signed-in user.
 *
 * @param {string} userId - The unique user ID (e.g., Appwrite $id)
 */
export const identifyUser = (userId) => {
    try {
        if (typeof window !== "undefined" && window.umami) {
            window.umami.identify(userId);
        } else if (import.meta.env.DEV) {
            console.log(`[Umami Analytics] Identify User: "${userId}"`);
        }
    } catch (error) {
        console.error("Error identifying user with Umami:", error);
    }

    try {
        resetClientJWT();
        void ensureClientJWT();
    } catch (error) {
        console.error("Error refreshing Appwrite JWT for analytics:", error);
    }
};
