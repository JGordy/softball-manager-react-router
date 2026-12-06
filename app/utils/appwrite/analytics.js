import { Analytics, Tracking } from "appwrite";
import { client, ensureClientJWT } from "./client";

const MAX_PROPS_KEYS = 16;

export const ENTITY_EVENT_MAP = [
    ["teamId", "view_team"],
    ["userId", "view_user"],
    ["seasonId", "view_season"],
    ["eventId", "view_event"],
];

let cachedTracking = null;
let cachedPropertyId = null;

/**
 * Returns the configured Appwrite Analytics Property ID, if any.
 *
 * @returns {string | undefined}
 */
export function getAppwritePropertyId() {
    return import.meta.env.VITE_APPWRITE_ANALYTICS_PROPERTY_ID;
}

/**
 * Returns true when Appwrite Analytics should send live events (production + configured).
 *
 * @returns {boolean}
 */
export function isAppwriteAnalyticsEnabled() {
    return Boolean(
        import.meta.env.PROD &&
        getAppwritePropertyId() &&
        import.meta.env.VITE_APPWRITE_HOST_URL &&
        import.meta.env.VITE_APPWRITE_PROJECT_ID,
    );
}

/**
 * Returns a cached browser Tracking instance for Appwrite Analytics, or null if unavailable.
 *
 * @returns {Tracking | null}
 */
export function getAppwriteTracking() {
    if (typeof window === "undefined") {
        return null;
    }

    const propertyId = getAppwritePropertyId();
    if (
        !propertyId ||
        !import.meta.env.VITE_APPWRITE_HOST_URL ||
        !import.meta.env.VITE_APPWRITE_PROJECT_ID
    ) {
        return null;
    }

    if (!cachedTracking || cachedPropertyId !== propertyId) {
        cachedTracking = new Tracking(new Analytics(client), propertyId);
        cachedPropertyId = propertyId;
    }

    return cachedTracking;
}

/**
 * Resets the cached Tracking singleton (primarily for unit tests).
 */
export function resetAppwriteTracking() {
    cachedTracking = null;
    cachedPropertyId = null;
}

/**
 * Normalizes event metadata into flat stringifiable key/value props capped at 16 pairs
 * to match Appwrite Analytics' 32-entry alternating [key, value] limit.
 *
 * @param {Record<string, unknown>} [data]
 * @returns {Record<string, string | number | boolean> | undefined}
 */
export function sanitizeAnalyticsProps(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return undefined;
    }

    const entries = Object.entries(data)
        .filter(([, value]) => value !== undefined && value !== null)
        .slice(0, MAX_PROPS_KEYS)
        .map(([key, value]) => [
            key,
            typeof value === "object" ? JSON.stringify(value) : value,
        ]);

    if (entries.length === 0) {
        return undefined;
    }

    return Object.fromEntries(entries);
}

/**
 * Builds a full URL from a sanitized route path so Appwrite receives an origin-qualified URL.
 *
 * @param {string} sanitizedPath
 * @returns {string}
 */
export function buildSanitizedFullUrl(sanitizedPath) {
    if (
        typeof window !== "undefined" &&
        window.location?.origin &&
        sanitizedPath.startsWith("/")
    ) {
        return `${window.location.origin}${sanitizedPath}`;
    }

    return sanitizedPath;
}

/**
 * Tracks a custom event with Appwrite Analytics, awaiting JWT authentication first
 * so signed-in sessions are attributed without blocking the caller.
 *
 * @param {string} name
 * @param {Record<string, unknown>} [data]
 * @param {{ url?: string }} [options]
 * @returns {Promise<void>}
 */
export async function trackAppwriteEvent(name, data, options = {}) {
    if (!isAppwriteAnalyticsEnabled()) {
        if (import.meta.env.DEV && getAppwritePropertyId()) {
            console.log(`[Appwrite Analytics] Track Event: "${name}"`, data);
        }
        return;
    }

    const tracking = getAppwriteTracking();
    if (!tracking) {
        return;
    }

    try {
        await ensureClientJWT();
        const props = sanitizeAnalyticsProps(data);
        const eventOptions = {};
        if (props) {
            eventOptions.props = props;
        }
        if (options.url) {
            eventOptions.url = options.url;
        }

        tracking.track(
            name,
            Object.keys(eventOptions).length > 0 ? eventOptions : undefined,
        );
    } catch (error) {
        console.error("Error tracking event with Appwrite Analytics:", error);
    }
}

/**
 * Tracks a sanitized SPA pageview and high-value entity events with Appwrite Analytics.
 *
 * @param {string} sanitizedPath
 * @param {Record<string, string>} [whitelistedParams]
 * @returns {Promise<void>}
 */
export async function trackAppwritePageView(
    sanitizedPath,
    whitelistedParams = {},
) {
    if (!isAppwriteAnalyticsEnabled()) {
        if (import.meta.env.DEV && getAppwritePropertyId()) {
            console.log(
                `[Appwrite Analytics] Pageview: "${sanitizedPath}"`,
                whitelistedParams,
            );
        }
        return;
    }

    const tracking = getAppwriteTracking();
    if (!tracking) {
        return;
    }

    try {
        await ensureClientJWT();
        const fullUrl = buildSanitizedFullUrl(sanitizedPath);
        tracking.pageview(fullUrl);

        for (const [paramKey, eventName] of ENTITY_EVENT_MAP) {
            const value = whitelistedParams[paramKey];
            if (value) {
                tracking.track(eventName, {
                    url: fullUrl,
                    props: { [paramKey]: value },
                });
            }
        }
    } catch (error) {
        console.error("Appwrite Analytics pageview tracking failed:", error);
    }
}
