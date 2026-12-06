import {
    Client,
    Account,
    Databases,
    TablesDB,
    Teams,
    Users,
    Messaging,
    Functions,
} from "node-appwrite";
import { appwriteConfig } from "./config.js";

// Cookie configuration
const COOKIE_NAME = "appwrite-session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

/**
 * Serialize a session secret into a Set-Cookie header
 * We manually create the cookie to ensure the raw JWT session secret is stored, not a JSON-encoded value.
 */
export function serializeSessionCookie(secret) {
    const isProduction = process.env.NODE_ENV === "production";
    const parts = [
        `${COOKIE_NAME}=${secret}`,
        `Max-Age=${COOKIE_MAX_AGE}`,
        `Path=/`,
        `HttpOnly`,
        `SameSite=Lax`,
    ];

    if (isProduction) {
        parts.push("Secure");
    }

    return parts.join("; ");
}

/**
 * Parse the session secret from the Cookie header
 */
export function parseSessionCookie(cookieHeader) {
    if (!cookieHeader) return null;

    const cookies = cookieHeader.split(";").map((c) => c.trim());
    const sessionCookie = cookies.find((c) => c.startsWith(`${COOKIE_NAME}=`));

    if (!sessionCookie) return null;

    return sessionCookie.substring(COOKIE_NAME.length + 1);
}

/**
 * Check if a URL origin is potentially trustworthy for Appwrite's OTP-Token header.
 * Allows https:, or http: on localhost / loopback addresses.
 *
 * @param {string} candidate - Raw origin or URL string
 * @returns {string | null} Normalized bare origin or null if invalid/untrusted
 */
function normalizeTrustedOrigin(candidate) {
    if (!candidate || candidate === "null") {
        return null;
    }

    try {
        const parsed = new URL(candidate);
        const isHttps = parsed.protocol === "https:";
        const isLocalhost =
            parsed.protocol === "http:" &&
            (parsed.hostname === "localhost" ||
                parsed.hostname.endsWith(".localhost") ||
                parsed.hostname === "127.0.0.1" ||
                parsed.hostname === "[::1]");

        if (!isHttps && !isLocalhost) {
            return null;
        }

        return parsed.origin;
    } catch {
        return null;
    }
}

/**
 * Forward the incoming request's Origin header onto an Appwrite client so
 * Appwrite can attach the origin-bound OTP-Token header to verification and
 * recovery emails.
 *
 * @param {Client} client - Appwrite client instance
 * @param {Request | null} [request] - Incoming HTTP request
 */
function applyRequestOrigin(client, request) {
    if (!request || typeof client?.addHeader !== "function") {
        return;
    }

    const headerOrigin =
        typeof request.headers?.get === "function"
            ? request.headers.get("origin")
            : null;
    const origin =
        normalizeTrustedOrigin(headerOrigin) ||
        normalizeTrustedOrigin(request.url);

    if (origin) {
        client.addHeader("Origin", origin);
    }
}

/**
 * Creates an Appwrite client configured with a user session
 * This should be used in loaders/actions to make authenticated requests
 */
export async function createSessionClient(request) {
    appwriteConfig.validate();

    const client = new Client()
        .setEndpoint(appwriteConfig.endpoint)
        .setProject(appwriteConfig.projectId);

    // Get session from cookie
    const cookieHeader = request.headers.get("Cookie");
    const session = parseSessionCookie(cookieHeader);

    if (session) {
        client.setSession(session);
    }

    applyRequestOrigin(client, request);

    return {
        get account() {
            return new Account(client);
        },
        get databases() {
            return new Databases(client);
        },
        get tablesDB() {
            return new TablesDB(client);
        },
        get teams() {
            return new Teams(client);
        },
        get users() {
            return new Users(client);
        },
        get messaging() {
            return new Messaging(client);
        },
        get functions() {
            return new Functions(client);
        },
        get client() {
            return client;
        },
    };
}

/**
 * Creates an Appwrite client configured with a specific session secret
 * Useful for acting on behalf of a user when the session cookie hasn't been set yet (e.g., during registration)
 *
 * @param {string} secret - Appwrite session secret
 * @param {Request | null} [request=null] - Optional incoming request to forward Origin header
 */
export function createSessionClientFromSecret(secret, request = null) {
    appwriteConfig.validate();

    const client = new Client()
        .setEndpoint(appwriteConfig.endpoint)
        .setProject(appwriteConfig.projectId)
        .setSession(secret);

    applyRequestOrigin(client, request);

    return {
        get account() {
            return new Account(client);
        },
        get databases() {
            return new Databases(client);
        },
        get tablesDB() {
            return new TablesDB(client);
        },
        get teams() {
            return new Teams(client);
        },
        get users() {
            return new Users(client);
        },
        get messaging() {
            return new Messaging(client);
        },
        get functions() {
            return new Functions(client);
        },
        get client() {
            return client;
        },
    };
}

/**
 * Forward end-user User-Agent and IP headers onto an API-key Appwrite client.
 * Appwrite ignores forwarded headers on session-authenticated clients, so this
 * should only be called for API-key clients created per request.
 *
 * @param {Client} client - Appwrite client configured with an API key
 * @param {Request | null} [request] - Incoming HTTP request
 */
function applyForwardedRequestMetadata(client, request) {
    const headers = request?.headers;
    if (!headers || typeof headers.get !== "function") {
        return;
    }

    const userAgent = headers.get("user-agent");
    if (userAgent) {
        client.setForwardedUserAgent(userAgent);
    }

    // Assumes a trusted reverse proxy (e.g., Render) sanitizes/prepends x-forwarded-for
    const forwardedFor = headers.get("x-forwarded-for");
    const clientIp =
        forwardedFor?.split(",")[0]?.trim() ||
        headers.get("x-real-ip")?.trim() ||
        "";

    if (clientIp) {
        client.setForwardedIP(clientIp);
    }
}

/**
 * Creates an admin Appwrite client (for operations that don't require user session)
 * Use sparingly - only when you need to perform admin operations
 *
 * @param {Request | null} [request=null] - Optional incoming request to forward client IP/User-Agent
 */
export function createAdminClient(request = null) {
    appwriteConfig.validate(true); // Require API key for admin operations

    const client = new Client()
        .setEndpoint(appwriteConfig.endpoint)
        .setProject(appwriteConfig.projectId)
        .setKey(appwriteConfig.apiKey); // API Key for server-side operations

    if (request) {
        applyForwardedRequestMetadata(client, request);
        applyRequestOrigin(client, request);
    }

    return {
        get account() {
            return new Account(client);
        },
        get databases() {
            return new Databases(client);
        },
        get tablesDB() {
            return new TablesDB(client);
        },
        get teams() {
            return new Teams(client);
        },
        get users() {
            return new Users(client);
        },
        get messaging() {
            return new Messaging(client);
        },
        get functions() {
            return new Functions(client);
        },
        get client() {
            return client;
        },
    };
}
