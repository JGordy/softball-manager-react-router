import { Box, Card, Center, ScrollArea, Text } from "@mantine/core";
import { UpcomingEventCard, MostRecentGameCard } from "@/components/EventCards";

/**
 * EventsGameList - Renders upcoming or past game cards using the unified dashboard card design.
 *
 * @param {Object} props
 * @param {Array} props.games - List of game objects to render
 * @param {"upcoming" | "past"} props.variant - Whether these are upcoming or past games
 * @param {Object} [props.teamsById] - Map of teamId -> team object (with isManager)
 * @param {Object} [props.attendanceMap] - Map of gameId -> attendance status
 * @param {Set<string>} [props.nextGameIds] - Set of game IDs that are the next upcoming game per team
 * @param {(game: Object) => void} [props.onRsvpClick] - Callback when RSVP button is clicked
 * @param {string} [props.height] - Optional ScrollArea height
 * @returns {JSX.Element}
 */
export default function EventsGameList({
    games = [],
    variant,
    teamsById = {},
    attendanceMap = {},
    nextGameIds,
    onRsvpClick,
    height = null,
}) {
    if (!games.length) {
        return (
            <Card padding="lg" radius="md" mt="md">
                <Center>
                    <Text>No games currently listed.</Text>
                </Center>
            </Card>
        );
    }

    const content = (
        <Box pt={4} pb={24} px={4}>
            {games.map((game) => {
                const gameId = game.$id || game.id;
                const activeTeam = teamsById[game.teamId];

                if (variant === "upcoming") {
                    const showPrimaryActions = nextGameIds
                        ? nextGameIds.has(gameId)
                        : true;
                    return (
                        <UpcomingEventCard
                            key={gameId}
                            game={game}
                            activeTeam={activeTeam}
                            attendanceStatus={attendanceMap[gameId]}
                            showPrimaryActions={showPrimaryActions}
                            showTeamColor
                            softActions
                            onRsvpClick={() => onRsvpClick?.(game)}
                        />
                    );
                }

                return (
                    <MostRecentGameCard
                        key={gameId}
                        game={game}
                        activeTeam={activeTeam}
                        showTeamColor
                        softActions
                    />
                );
            })}
        </Box>
    );

    if (height && height !== "auto") {
        return <ScrollArea h={height}>{content}</ScrollArea>;
    }

    return content;
}
