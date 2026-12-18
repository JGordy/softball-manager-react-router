import { useMemo, useState } from "react";
import { Link } from "react-router";

import {
    Box,
    Button,
    Card,
    Grid,
    Group,
    Text,
    Title,
    SimpleGrid,
} from "@mantine/core";

import getGames from "@/utils/getGames";
import { UpcomingEventCard, MostRecentGameCard } from "@/components/EventCards";
import AvailabilityPromptDrawer from "@/components/AvailabilityPromptDrawer";
import { getGameDayStatus } from "@/utils/dateTime";

export default function DesktopDashboard({
    teamList,
    activeTeamId,
    openAddTeamModal,
    user,
    userId,
    attendance = [],
}) {
    const activeTeam = teamList?.find((t) => t.$id === activeTeamId);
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

    // Compute games only for the active team
    const { futureGames, pastGames } = getGames({
        teams: teamList,
        teamId: activeTeamId,
    });

    // Find if there's a live game across both buckets
    const liveGame = [...(futureGames || []), ...(pastGames || [])].find(
        (g) => getGameDayStatus(g.gameDate, true) === "in progress",
    );

    // If we have a live game, promote it to the top of upcoming games
    // regardless of which bucket getGames put it in.
    let upcomingGames = futureGames?.slice(0, 4) || [];
    if (liveGame) {
        upcomingGames = [
            liveGame,
            ...futureGames.filter((g) => g.$id !== liveGame.$id).slice(0, 3),
        ];
    }

    const nextUpcomingGameId = upcomingGames.find(
        (g) => g.eventType !== "practice",
    )?.$id;

    // Recent games should exclude the promoted live game to avoid duplicates
    const recentGames =
        pastGames
            ?.filter((g) => !liveGame || g.$id !== liveGame.$id)
            .slice(0, 4) || [];

    const handleRsvpClick = (game) => {
        setRsvpGame(game);
        setRsvpDrawerOpened(true);
    };

    const effectiveUserId = userId || user?.$id;

    return (
        <Box mt="xl">
            {!teamList?.length ? (
                <Card radius="md" p="xl" ta="center">
                    <Text size="lg" mb="md">
                        You don't have any teams yet.
                    </Text>
                    <Button onClick={openAddTeamModal}>
                        Create your first team
                    </Button>
                </Card>
            ) : activeTeam ? (
                <Box>
                    <Group justify="space-between" align="center" mb="md">
                        <Title order={5}>Season Schedule overview</Title>
                        <Button
                            component={Link}
                            to={`/team/${activeTeam.$id}`}
                            variant="filled"
                            size="sm"
                            color={activeTeam.primaryColor}
                        >
                            View Full Team Details
                        </Button>
                    </Group>

                    <Grid gap="xl">
                        <Grid.Col span={{ base: 12, lg: 7 }}>
                            <Title order={5} mb="md">
                                Upcoming Games
                            </Title>
                            {upcomingGames.length > 0 ? (
                                <SimpleGrid cols={2} spacing="md">
                                    {upcomingGames.map((game) => (
                                        <UpcomingEventCard
                                            key={game.$id}
                                            game={game}
                                            activeTeam={activeTeam}
                                            attendanceStatus={
                                                attendanceMap[game.$id]
                                            }
                                            showPrimaryActions={
                                                game.$id === nextUpcomingGameId
                                            }
                                            showTeamColor
                                            softActions
                                            onRsvpClick={() =>
                                                handleRsvpClick(game)
                                            }
                                        />
                                    ))}
                                </SimpleGrid>
                            ) : (
                                <Card radius="md">
                                    <Text c="dimmed">
                                        No upcoming games scheduled.
                                    </Text>
                                </Card>
                            )}
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, lg: 5 }}>
                            <Title order={5} mb="md">
                                Recent Results
                            </Title>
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
                                    <Text c="dimmed">No recent results.</Text>
                                </Card>
                            )}
                        </Grid.Col>
                    </Grid>
                </Box>
            ) : null}

            {effectiveUserId && (
                <AvailabilityPromptDrawer
                    opened={rsvpDrawerOpened}
                    onClose={() => setRsvpDrawerOpened(false)}
                    game={rsvpGame}
                    player={user}
                    userId={effectiveUserId}
                    teamId={rsvpGame?.teamId || activeTeam?.$id}
                    initialStatus={
                        rsvpGame ? attendanceMap[rsvpGame.$id] : null
                    }
                />
            )}
        </Box>
    );
}
