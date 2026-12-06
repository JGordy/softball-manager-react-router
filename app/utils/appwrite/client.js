import { Client, Databases, Account, Teams, Avatars } from "appwrite";

const client = new Client();

const endpoint = import.meta.env.VITE_APPWRITE_HOST_URL;
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID;

if (endpoint && projectId) {
    client.setEndpoint(endpoint).setProject(projectId);
    // Let the SDK handle the Realtime endpoint automatically based on the API endpoint
} else {
    console.error(
        "Appwrite client configuration error: VITE_APPWRITE_HOST_URL or VITE_APPWRITE_PROJECT_ID is not defined. " +
            "Please ensure these environment variables are set.",
    );
}

const JWT_REFRESH_MS = 14 * 60 * 1000;
const ANON_CACHE_MS = 60 * 1000;

let cachedJwt = null;
let jwtExpiresAt = 0;
let pendingJwtPromise = null;

/**
 * Clears the cached client JWT state so the next ensureClientJWT() call fetches a fresh token.
 */
export function resetClientJWT() {
    if (cachedJwt !== null) {
        client.setJWT("");
    }
    cachedJwt = null;
    jwtExpiresAt = 0;
    pendingJwtPromise = null;
}

/**
 * Ensures the shared Appwrite browser client has a valid, non-expired JWT when a user is signed in.
 * Deduplicates concurrent /api/session requests and refreshes before the 15-minute JWT expiry.
 *
 * @returns {Promise<string | null>} The active JWT, or null if unauthenticated or unavailable.
 */
export async function ensureClientJWT() {
    if (typeof window === "undefined") {
        return null;
    }

    if (Date.now() < jwtExpiresAt) {
        return cachedJwt;
    }

    if (pendingJwtPromise) {
        return pendingJwtPromise;
    }

    const currentPromise = (async () => {
        try {
            const sessionResponse = await fetch("/api/session");
            if (pendingJwtPromise !== currentPromise) {
                return null;
            }
            if (!sessionResponse.ok) {
                if (cachedJwt !== null) {
                    client.setJWT("");
                }
                cachedJwt = null;
                jwtExpiresAt = Date.now() + ANON_CACHE_MS;
                return null;
            }

            const { jwt } = await sessionResponse.json();
            if (pendingJwtPromise !== currentPromise) {
                return null;
            }
            if (jwt) {
                client.setJWT(jwt);
                cachedJwt = jwt;
                jwtExpiresAt = Date.now() + JWT_REFRESH_MS;
                return jwt;
            }

            if (cachedJwt !== null) {
                client.setJWT("");
            }
            cachedJwt = null;
            jwtExpiresAt = Date.now() + ANON_CACHE_MS;
            return null;
        } catch {
            if (pendingJwtPromise === currentPromise) {
                if (cachedJwt !== null) {
                    client.setJWT("");
                }
                cachedJwt = null;
                jwtExpiresAt = Date.now() + ANON_CACHE_MS;
            }
            return null;
        } finally {
            if (pendingJwtPromise === currentPromise) {
                pendingJwtPromise = null;
            }
        }
    })();

    pendingJwtPromise = currentPromise;
    return currentPromise;
}

export const databases = new Databases(client);
export const account = new Account(client);
export const teams = new Teams(client);
export const avatars = new Avatars(client);
export { client };
