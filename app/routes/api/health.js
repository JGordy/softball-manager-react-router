import { Query } from "node-appwrite";

import { createAdminClient } from "@/utils/appwrite/server";

const NO_STORE_HEADERS = {
    "Cache-Control": "no-store",
};

/**
 * Verify Appwrite backend reachability and credentials using a minimal query.
 *
 * @param {Request} request - Incoming HTTP request
 * @returns {Promise<"ok" | "error">} Status of the Appwrite connectivity check
 */
async function checkAppwriteHealth(request) {
    try {
        const { databases } = createAdminClient(request);
        await databases.list({ queries: [Query.limit(1)], total: false });
        return "ok";
    } catch (error) {
        console.error("Appwrite health check failed:", error);
        return "error";
    }
}

/**
 * Public health check endpoint for Appwrite Monitors and hosting probes.
 * Supports `?check=appwrite` for a deeper Appwrite connectivity check while
 * keeping the default `GET /api/health` response lightweight and DB-free.
 *
 * @param {{ request: Request }} args - React Router loader arguments
 * @returns {Promise<Response>} JSON health payload with 200 or 503 status
 */
export async function loader({ request }) {
    const url = new URL(request.url);
    const check = url.searchParams.get("check");
    const timestamp = new Date().toISOString();
    const uptime = process.uptime();

    if (check === "appwrite") {
        const appwriteStatus = await checkAppwriteHealth(request);
        const isHealthy = appwriteStatus === "ok";

        return Response.json(
            {
                status: isHealthy ? "ok" : "error",
                timestamp,
                uptime,
                checks: {
                    appwrite: appwriteStatus,
                },
            },
            {
                status: isHealthy ? 200 : 503,
                headers: NO_STORE_HEADERS,
            },
        );
    }

    return Response.json(
        {
            status: "ok",
            timestamp,
            uptime,
        },
        {
            status: 200,
            headers: NO_STORE_HEADERS,
        },
    );
}
