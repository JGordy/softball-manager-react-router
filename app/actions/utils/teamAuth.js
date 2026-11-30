import { Query } from "node-appwrite";
import { getTeamMembers } from "@/utils/teams.js";
import { readDocument } from "@/utils/databases";

/**
 * Verifies that the requesting user has manager or owner roles for a team.
 *
 * @param {string} teamId - Team ID to check
 * @param {object} client - Appwrite client object
 * @returns {Promise<{success: boolean, user?: object, message?: string}>}
 */
export async function verifyManager(teamId, client) {
    if (!client) {
        throw new Error(
            "A constructed 'client' object is strictly required for authorization.",
        );
    }

    try {
        const { account } = client;
        const user = await account.get();

        // Optimize: Query specifically for the current user's membership
        // This is faster and avoids pagination issues in large teams
        const memberships = await getTeamMembers({
            teamId,
            queries: [Query.equal("userId", [user.$id])],
        });
        const userMembership = memberships.memberships[0];

        const isManager =
            userMembership?.roles.includes("manager") ||
            userMembership?.roles.includes("owner");

        if (!isManager) {
            return {
                success: false,
                message: "You do not have permission to perform this action.",
            };
        }

        return { success: true, user };
    } catch (error) {
        console.error("[verifyManager] Authorization check failed:", error);
        return {
            success: false,
            message: "Failed to verify permissions.",
        };
    }
}

/**
 * Verifies that a team has an active Pro subscription (or sponsorship) before
 * allowing access to premium AI features. The subscription data lives exclusively
 * in the `subscriptions` collection; no client‑side prefs are consulted.
 *
 * @param {Object} params
 * @param {string} params.teamId - The team to check.
 * @param {Array<string>} [params.managerIds] - Optional list of manager IDs for multi‑team plans.
 * @param {object} params.client - Appwrite client (admin or session) used for DB reads.
 *
 * @returns {Promise<{success: boolean, message?: string}>}
 */
export async function verifyTeamProAccess({ teamId, managerIds = [], client }) {
    if (!client) {
        throw new Error(
            "A constructed 'client' object is strictly required for authorization.",
        );
    }

    if (!teamId) {
        return { success: false, message: "teamId is required." };
    }

    try {
        // The subscription document is keyed by the teamId for simplicity.
        // It contains at least an `isActive` boolean flag.
        const subscription = await readDocument(
            "subscriptions",
            teamId,
            [],
            client,
        );

        if (subscription && subscription.isActive) {
            return { success: true };
        }

        // If no direct subscription, optionally check managerIds for multi‑team plans.
        // This is a lightweight fallback; real logic may involve more complex look‑ups.
        if (managerIds.length > 0) {
            // Attempt to find any active subscription where the manager is listed.
            // For the mock implementation we simply return false, as the real DB
            // schema is not defined in the test environment.
            // In production this would query the `subscriptions` collection with
            // appropriate filters (e.g., managerId array contains managerIds).
        }

        return {
            success: false,
            message: "No active Pro subscription found for this team.",
        };
    } catch (err) {
        console.error("[verifyTeamProAccess] Error checking subscription:", err);
        return {
            success: false,
            message: "Failed to verify team Pro access.",
        };
    }
}
