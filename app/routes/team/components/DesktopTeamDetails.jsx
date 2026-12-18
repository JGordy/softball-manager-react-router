import { useMemo, useState } from "react";
import { Grid, Title, Box, Card, Text, Stack, Group } from "@mantine/core";
import { Link } from "react-router";
import { DateTime } from "luxon";

import { UpcomingEventCard, MostRecentGameCard } from "@/components/EventCards";
import AvailabilityPromptDrawer from "@/components/AvailabilityPromptDrawer";
import getGames from "@/utils/getGames";

import DesktopRosterTable from "./DesktopRosterTable";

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

export default function DesktopTeamDetails({
    team,
    players,
    managerIds,
    managerView,
    user,
    teamLogs,
    attendance = [],
}) {
    const { seasons } = team;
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

    // Use getGames to pull future and past games for this team
    const { futureGames, pastGames } = getGames({
        teams: [team],
        teamId: team.$id,
    });

    const upcomingGames = futureGames?.slice(0, 3) || [];
    const recentGames = pastGames?.slice(0, 3) || [];
    const nextUpcomingGameId = upcomingGames.find(
        (g) => g.eventType !== "practice",
    )?.$id;

    const activeTeam = {
        $id: team.$id,
        name: team.name,
        primaryColor: team.primaryColor,
        isManager: managerView,
    };

    const handleRsvpClick = (game) => {
        setRsvpGame(game);
        setRsvpDrawerOpened(true);
    };

    const today = DateTime.local();
    const inProgressSeasons =
        seasons?.filter(
            (season) =>
                DateTime.fromISO(season.startDate) <= today &&
                DateTime.fromISO(season.endDate) >= today,
        ) || [];
    const upcomingSeasons =
        seasons
            ?.filter((season) => DateTime.fromISO(season.startDate) > today)
            .sort(
                (a, b) =>
                    DateTime.fromISO(a.startDate).toMillis() -
                    DateTime.fromISO(b.startDate).toMillis(),
            ) || [];
    const pastSeasons =
        seasons
            ?.filter(
                (season) =>
                    DateTime.fromISO(season.endDate).toMillis() <
                    today.toMillis(),
            )
            .sort(
                (a, b) =>
                    DateTime.fromISO(b.endDate).toMillis() -
                    DateTime.fromISO(a.endDate).toMillis(),
            ) || [];

    const sortedSeasons = [
        ...inProgressSeasons,
        ...upcomingSeasons,
        ...pastSeasons,
    ];

    return (
        <Box mt="lg">
            <Grid gap="xl" align="flex-start">
                <Grid.Col
                    span={{ base: 12, lg: 7 }}
                    className="tour-roster-section-desktop"
                >
                    <Title order={4} mb="md">
                        Team Roster
                    </Title>
                    <DesktopRosterTable
                        players={players}
                        managerIds={managerIds}
                        managerView={managerView}
                        user={user}
                        teamLogs={teamLogs}
                        teamId={team.$id}
                    />
                </Grid.Col>

                <Grid.Col span={{ base: 12, lg: 5 }}>
                    <Stack gap="xl">
                        {upcomingGames.length > 0 && (
                            <Box>
                                <Title order={4} mb="md">
                                    Upcoming Games
                                </Title>
                                <Box pt={4} px={4}>
                                    {upcomingGames.map((game) => {
                                        const enrichedGame = {
                                            ...game,
                                            hasLineup: hasSavedLineup(game),
                                        };
                                        return (
                                            <UpcomingEventCard
                                                key={game.$id}
                                                game={enrichedGame}
                                                activeTeam={activeTeam}
                                                attendanceStatus={
                                                    attendanceMap[game.$id]
                                                }
                                                showPrimaryActions={
                                                    game.$id ===
                                                    nextUpcomingGameId
                                                }
                                                showTeamColor
                                                softActions
                                                onRsvpClick={() =>
                                                    handleRsvpClick(
                                                        enrichedGame,
                                                    )
                                                }
                                            />
                                        );
                                    })}
                                </Box>
                            </Box>
                        )}

                        <Box>
                            <Group justify="space-between" mb="md">
                                <Title order={4}>Recent Results</Title>
                            </Group>
                            {recentGames.length > 0 ? (
                                <Box pt={4} px={4}>
                                    {recentGames.map((game) => (
                                        <MostRecentGameCard
                                            key={game.$id}
                                            game={game}
                                            activeTeam={activeTeam}
                                            showTeamColor
                                            softActions
                                        />
                                    ))}
                                </Box>
                            ) : (
                                <Card radius="md">
                                    <Text c="dimmed">No past games found.</Text>
                                </Card>
                            )}
                        </Box>

                        {sortedSeasons.length > 0 && (
                            <Box className="tour-seasons-overview">
                                <Title order={4} mb="md">
                                    Seasons Overview
                                </Title>
                                <Stack gap="sm">
                                    {sortedSeasons.map((s) => (
                                        <Card
                                            key={s.$id}
                                            radius="md"
                                            p="sm"
                                            component={Link}
                                            to={`/season/${s.$id}`}
                                            style={{ textDecoration: "none" }}
                                        >
                                            <Group justify="space-between">
                                                <div>
                                                    <Text fw={600}>
                                                        {s.seasonName}
                                                    </Text>
                                                    <Text size="xs" c="dimmed">
                                                        {DateTime.fromISO(
                                                            s.startDate,
                                                        ).toFormat(
                                                            "MMM d",
                                                        )}{" "}
                                                        -{" "}
                                                        {DateTime.fromISO(
                                                            s.endDate,
                                                        ).toFormat(
                                                            "MMM d, yyyy",
                                                        )}
                                                    </Text>
                                                </div>
                                                <Text size="xs" c="dimmed">
                                                    {s.games?.length || 0} games
                                                </Text>
                                            </Group>
                                        </Card>
                                    ))}
                                </Stack>
                            </Box>
                        )}
                    </Stack>
                </Grid.Col>
            </Grid>

            {user?.$id && (
                <AvailabilityPromptDrawer
                    opened={rsvpDrawerOpened}
                    onClose={() => setRsvpDrawerOpened(false)}
                    game={rsvpGame}
                    player={user}
                    userId={user.$id}
                    teamId={rsvpGame?.teamId || team.$id}
                    initialStatus={
                        rsvpGame ? attendanceMap[rsvpGame.$id] : null
                    }
                />
            )}
        </Box>
    );
}
