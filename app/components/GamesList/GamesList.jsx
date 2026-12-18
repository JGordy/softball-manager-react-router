import { useMemo, useState } from "react";
import { Box, Card, Center, ScrollArea, Text } from "@mantine/core";
import { DateTime } from "luxon";

import { UpcomingEventCard, MostRecentGameCard } from "@/components/EventCards";
import AvailabilityPromptDrawer from "@/components/AvailabilityPromptDrawer";
import useHydrated from "@/hooks/useHydrated";

/**
 * Derives whether a game already has a saved lineup.
 * @param {Object} game - Game document
 * @returns {boolean}
 */
function hasSavedLineup(game) {
    if (typeof game.hasLineup === "boolean") {
        return game.hasLineup;
    }
    return !!(
        game.playerChart &&
        game.playerChart !== "null" &&
        game.playerChart !== "[]"
    );
}

/**
 * GamesList - Renders a sorted list of upcoming and past games using EventCards.
 *
 * @param {Object} props
 * @param {Array} props.games - List of game documents
 * @param {string} [props.primaryColor] - Team primary branding color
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
    const [rsvpGame, setRsvpGame] = useState(null);
    const [rsvpDrawerOpened, setRsvpDrawerOpened] = useState(false);

    const attendanceMap = useMemo(() => {
        const map = {};
        (attendance || []).forEach((item) => {
            if (item?.gameId) {
                map[item.gameId] = item.status;
            }
        });
        return map;
    }, [attendance]);

    if (!games.length) {
        return (
            <Card padding="lg" radius="md" mt="md">
                <Center>
                    <Text>No games currently listed.</Text>
                </Center>
            </Card>
        );
    }

    const today = isMounted ? DateTime.local() : null;

    const sortedGames = [...games].sort((a, b) => {
        const zoneA = a.timeZone || today?.zoneName || "UTC";
        const zoneB = b.timeZone || today?.zoneName || "UTC";

        const dateA = DateTime.fromISO(a.gameDate, { zone: "utc" }).setZone(
            zoneA,
        );
        const dateB = DateTime.fromISO(b.gameDate, { zone: "utc" }).setZone(
            zoneB,
        );

        if (today) {
            const isPastA = dateA.startOf("day") < today.startOf("day");
            const isPastB = dateB.startOf("day") < today.startOf("day");

            if (isPastA && !isPastB) return 1;
            if (!isPastA && isPastB) return -1;

            // If both are past, sort descending (most recent first)
            if (isPastA && isPastB) {
                return dateB - dateA;
            }
        }

        // Both are future (or pre-mount deterministic order), sort by sortOrder
        if (sortOrder === "dsc") return dateB.toMillis() - dateA.toMillis();
        return dateA.toMillis() - dateB.toMillis();
    });

    const checkIsPast = (game) => {
        if (!today) return false;
        const zone = game.timeZone || today.zoneName || "UTC";
        const dt = DateTime.fromISO(game.gameDate, { zone: "utc" }).setZone(
            zone,
        );
        return dt.startOf("day") < today.startOf("day");
    };

    const nextUpcomingGame = sortedGames.find(
        (g) => g.eventType !== "practice" && !checkIsPast(g),
    );
    const nextUpcomingGameId = nextUpcomingGame?.$id;

    const effectiveUserId = userId || user?.$id;
    const handleRsvpClick = (game) => {
        setRsvpGame(game);
        setRsvpDrawerOpened(true);
    };

    const content = (
        <Box pt={4} pb={24} px={4}>
            {sortedGames.map((game) => {
                const enrichedGame = {
                    ...game,
                    primaryColor: game.primaryColor || primaryColor,
                    teamName: game.teamName || teamName,
                    hasLineup: hasSavedLineup(game),
                };
                const activeTeam = {
                    $id: game.teamId,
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
                        onRsvpClick={() => handleRsvpClick(enrichedGame)}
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
                <AvailabilityPromptDrawer
                    opened={rsvpDrawerOpened}
                    onClose={() => setRsvpDrawerOpened(false)}
                    game={rsvpGame}
                    player={user}
                    userId={effectiveUserId}
                    teamId={rsvpGame?.teamId}
                    initialStatus={
                        rsvpGame ? attendanceMap[rsvpGame.$id] : null
                    }
                />
            )}
        </>
    );
}
