import { useEffect } from "react";
import { useLocation, useMatches } from "react-router";
import {
    trackUmamiPageView,
    trackAppwriteRoutePageView,
} from "@/utils/analytics";

const WHITELISTED_PARAMS = ["teamId", "userId", "seasonId", "eventId"];

/**
 * Sanitizes the current route path by replacing dynamic parameter values with
 * placeholder names (e.g. /team/123 -> /team/:teamId) and extracts whitelisted params.
 *
 * @param {string} pathname
 * @param {Array<{ params?: Record<string, string> }>} matches
 * @returns {{ url: string, whitelistedParams: Record<string, string> }}
 */
export function getSanitizedRouteData(pathname, matches) {
    const allParams = matches.reduce((acc, match) => {
        return { ...acc, ...match.params };
    }, {});

    let url = pathname;

    // Sorting by length handles potential nested substring issues
    const paramsToReplace = Object.entries(allParams)
        .filter(([, value]) => Boolean(value))
        .sort((a, b) => b[1].length - a[1].length);

    paramsToReplace.forEach(([key, value]) => {
        url = url.replaceAll(value, `:${key}`);
    });

    const whitelistedParams = WHITELISTED_PARAMS.reduce((acc, key) => {
        if (allParams[key] !== undefined) {
            acc[key] = allParams[key];
        }
        return acc;
    }, {});

    return { url, whitelistedParams };
}

/**
 * Route-aware analytics tracker component that sanitizes dynamic route params
 * and dispatches pageview and entity events to both Umami and Appwrite Analytics.
 *
 * @returns {null} This component does not render any visual elements.
 */
export const AnalyticsTracker = () => {
    const location = useLocation();
    const matches = useMatches();

    useEffect(() => {
        const { url, whitelistedParams } = getSanitizedRouteData(
            location.pathname,
            matches,
        );

        // Fire Appwrite Analytics immediately (bundled SDK, no script polling needed)
        trackAppwriteRoutePageView(url, whitelistedParams);

        // Fire Umami if loaded; otherwise poll briefly for async script hydration
        if (trackUmamiPageView(url, whitelistedParams)) {
            return undefined;
        }

        let timeoutId;
        const intervalId = setInterval(() => {
            if (trackUmamiPageView(url, whitelistedParams)) {
                clearInterval(intervalId);
                clearTimeout(timeoutId);
            }
        }, 500);

        timeoutId = setTimeout(() => {
            clearInterval(intervalId);
        }, 5000);

        return () => {
            clearInterval(intervalId);
            clearTimeout(timeoutId);
        };
    }, [location.pathname, matches]);

    return null;
};

export default AnalyticsTracker;
