import { useOutletContext } from "react-router";
import { getUserTeams } from "@/loaders/teams";
import { getAttendanceByUserId } from "@/loaders/users";
import { appwriteClientContext } from "@/contexts/router";

import MobileEvents from "./components/MobileEvents";
import DesktopEvents from "./components/DesktopEvents";

export async function loader({ context }) {
    const client = context.get(appwriteClientContext);
    const { managing, playing, userId } = await getUserTeams({ client });
    const attendance = userId
        ? await getAttendanceByUserId({ userId, client })
        : [];
    return { userId, teams: { managing, playing }, attendance };
}

export default function EventsList({ loaderData }) {
    const { isDesktop, user } = useOutletContext();
    const teams = loaderData?.teams;
    const attendance = loaderData?.attendance;
    const userId = loaderData?.userId || user?.$id;

    if (isDesktop) {
        return (
            <DesktopEvents
                teams={teams}
                attendance={attendance}
                user={user}
                userId={userId}
            />
        );
    }

    return (
        <MobileEvents
            teams={teams}
            attendance={attendance}
            user={user}
            userId={userId}
        />
    );
}
