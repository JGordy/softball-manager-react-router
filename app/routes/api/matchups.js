import { Query } from "node-appwrite";
import { getMatchupHistory, getMatchupGameLogs } from "@/loaders/opponents";
import { userContext, appwriteClientContext } from "@/contexts/router";
import { getTeamMembers } from "@/utils/teams";

/**
 * Resource route returning previous matchup history or lazy-loaded game logs
 * for a selected past matchup game.
 *
 * Modes:
 * - GET /api/matchups?gameId=... -> returns { game, playerChart, opponentChart, logs }
 * - GET /api/matchups?teamId=...&opponentId=...&excludeGameId=... -> returns { opponent, summary, games }
 */
export async function loader({ request, context }) {
    const sessionClient = context.get(appwriteClientContext);
    const user = context.get(userContext);

    if (!user || !sessionClient) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const gameId = url.searchParams.get("gameId");
    const teamId = url.searchParams.get("teamId");
    const opponentId = url.searchParams.get("opponentId");
    const excludeGameId = url.searchParams.get("excludeGameId") || undefined;

    try {
        if (gameId) {
            const logsData = await getMatchupGameLogs({
                gameId,
                client: sessionClient,
            });
            return Response.json(logsData);
        }

        if (!teamId || !opponentId) {
            return Response.json(
                { error: "teamId and opponentId (or gameId) are required" },
                { status: 400 },
            );
        }

        const memberships = await getTeamMembers({
            teamId,
            queries: [Query.equal("userId", [user.$id])],
        });
        if (!memberships?.memberships?.length) {
            return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const history = await getMatchupHistory({
            teamId,
            opponentId,
            excludeGameId,
            client: sessionClient,
        });
        return Response.json(history);
    } catch (error) {
        console.error("Error fetching matchup data:", error);
        return Response.json(
            { error: "Failed to load matchup history" },
            { status: 500 },
        );
    }
}
