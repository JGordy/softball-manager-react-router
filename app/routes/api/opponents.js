import { getTeamOpponents } from "@/loaders/opponents";
import { userContext, appwriteClientContext } from "@/contexts/router";

/**
 * Resource route returning team-scoped opponent records for search/autocomplete.
 * GET /api/opponents?teamId=...&q=...
 */
export async function loader({ request, context }) {
    const sessionClient = context.get(appwriteClientContext);
    const user = context.get(userContext);

    if (!user || !sessionClient) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const teamId = url.searchParams.get("teamId");
    const query = url.searchParams.get("q") || "";

    if (!teamId) {
        return Response.json(
            { error: "teamId query parameter is required" },
            { status: 400 },
        );
    }

    try {
        const opponents = await getTeamOpponents({
            teamId,
            query,
            client: sessionClient,
        });
        return Response.json({ opponents });
    } catch (error) {
        console.error("Error fetching opponents:", error);
        return Response.json(
            { error: "Failed to fetch opponents" },
            { status: 500 },
        );
    }
}
