import { Box, Card, Center, ScrollArea, Text } from "@mantine/core";
import { DateTime } from "luxon";

import { UpcomingEventCard, MostRecentGameCard } from "@/components/EventCards";
import AvailabilityPromptDrawer from "@/components/AvailabilityPromptDrawer";
import useHydrated from "@/hooks/useHydrated";
import useRsvpDrawer from "@/hooks/useRsvpDrawer";

/**
 * GamesList - Renders a sorted list of upcoming and past games using EventCards.
 *
 * @param {Object} props
 * @param {Array} props.games - List of game documents
 * @param {string} [props.primaryColor] - Team primary branding color
 * @param {string} [props.teamId] - Fallback team ID when not attached to each game
 * @param {string} [props.teamName] - Team name fallback when not attached to each game
 * @param {boolean} [props.isManager=false] - Whether current user manages the team
 * @param {Array} [props.attendance=[]] - Current user's attendance records
 * @param {Object} [props.user] - Current user object
 * @param {string} [props.userId] - Current user ID
 * @param {string|null} [props.height=null] - Optional ScrollArea height
 * @param {"asc"|"dsc"} [props.sortOrder="asc"] - Sort order for upcoming games
 * @param {boolean} [props.showTeamColor=true] - Whether to tint date pills with team color
 * @param {boolean} [props.softActions=true] - Whether to render softer action badges
 * @returns {JSX.Element}
 */
export default function GamesList({
    games = [],
    primaryColor,
    teamId,
    teamName,
    isManager = false,
    attendance = [],
    user,
    userId,
    height = null,
    sortOrder = "asc",
    showTeamColor = true,
    softActions = true,
}) {
    const isMounted = useHydrated();
    const { attendanceMap, effectiveUserId, openRsvp, rsvpDrawerProps } =
        useRsvpDrawer({ attendance, user, userId, fallbackTeamId: teamId });

    if (!games.length) {
        return (
            <Card padding="lg" radius="md" mt="md">
                <Center>
                    <Text>No games currently listed.</Text>
                </Center>
            </Card>
        );
    }

    const refNow = isMounted ? DateTime.local() : DateTime.utc();

    const sortedGames = [...games].sort((a, b) => {
        const zoneA = a.timeZone || (isMounted ? refNow.zoneName : "UTC");
        const zoneB = b.timeZone || (isMounted ? refNow.zoneName : "UTC");

        const dateA = DateTime.fromISO(a.gameDate, { zone: "utc" }).setZone(
            zoneA,
        );
        const dateB = DateTime.fromISO(b.gameDate, { zone: "utc" }).setZone(
            zoneB,
        );

        const isPastA = dateA.startOf("day") < refNow.startOf("day");
        const isPastB = dateB.startOf("day") < refNow.startOf("day");

        if (isPastA && !isPastB) return 1;
        if (!isPastA && isPastB) return -1;

        if (isPastA && isPastB) {
            return dateB - dateA;
        }

        if (sortOrder === "dsc") return dateB.toMillis() - dateA.toMillis();
        return dateA.toMillis() - dateB.toMillis();
    });

    const checkIsPast = (game) => {
        const zone = game.timeZone || (isMounted ? refNow.zoneName : "UTC");
        const dt = DateTime.fromISO(game.gameDate, { zone: "utc" }).setZone(
            zone,
        );
        return dt.startOf("day") < refNow.startOf("day");
    };

    const nextUpcomingGameId = sortedGames.find(
        (g) => g.eventType !== "practice" && !checkIsPast(g),
    )?.$id;

    const content = (
        <Box pt={4} pb={24} px={4}>
            {sortedGames.map((game) => {
                const enrichedGame = {
                    ...game,
                    primaryColor: game.primaryColor || primaryColor,
                    teamName: game.teamName || teamName,
                    teamId: game.teamId || teamId,
                };
                const activeTeam = {
                    $id: enrichedGame.teamId,
                    name: enrichedGame.teamName,
                    primaryColor: enrichedGame.primaryColor,
                    isManager,
                };

                if (checkIsPast(game)) {
                    return (
                        <MostRecentGameCard
                            key={game.$id}
                            game={enrichedGame}
                            activeTeam={activeTeam}
                            showTeamColor={showTeamColor}
                            softActions={softActions}
                        />
                    );
                }

                return (
                    <UpcomingEventCard
                        key={game.$id}
                        game={enrichedGame}
                        activeTeam={activeTeam}
                        attendanceStatus={attendanceMap[game.$id]}
                        showPrimaryActions={game.$id === nextUpcomingGameId}
                        showTeamColor={showTeamColor}
                        softActions={softActions}
                        onRsvpClick={
                            effectiveUserId
                                ? () => openRsvp(enrichedGame)
                                : undefined
                        }
                    />
                );
            })}
        </Box>
    );

    return (
        <>
            {height && height !== "auto" ? (
                <ScrollArea h={height}>{content}</ScrollArea>
            ) : (
                content
            )}

            {effectiveUserId && (
                <AvailabilityPromptDrawer {...rsvpDrawerProps} />
            )}
        </>
    );
}
