import { useState } from "react";
import { Container, Grid, Group, Stack, Title } from "@mantine/core";
import { IconCalendarMonth, IconHistory } from "@tabler/icons-react";

import UserHeader from "@/components/UserHeader";
import AvailabilityPromptDrawer from "@/components/AvailabilityPromptDrawer";
import EventsFilter from "./EventsFilter";
import EventsGameList from "./EventsGameList";
import { useEventsData } from "../hooks/useEventsData";

/**
 * DesktopEvents - Desktop view for the /events route.
 *
 * @param {Object} props
 * @param {Object} props.teams - Object containing `managing` and `playing` team arrays
 * @param {Array} [props.attendance] - User attendance records
 * @param {Object} [props.user] - Current user object
 * @param {string} [props.userId] - Current user ID
 * @returns {JSX.Element}
 */
export default function DesktopEvents({
    teams,
    attendance = [],
    user,
    userId,
}) {
    const [rsvpGame, setRsvpGame] = useState(null);
    const [rsvpDrawerOpened, setRsvpDrawerOpened] = useState(false);

    const handleRsvpClick = (game) => {
        setRsvpGame(game);
        setRsvpDrawerOpened(true);
    };

    const {
        teamsData,
        teamsById,
        attendanceMap,
        nextGameIds,
        filterId,
        onFilterChange,
        showFilters,
        onToggleFilters,
        onCloseFilters,
        filteredFutureGames,
        filteredPastGames,
    } = useEventsData({ teams, attendance });

    return (
        <Container size="xl">
            <UserHeader subText="Track your game history">
                <EventsFilter
                    teamsData={teamsData}
                    filterId={filterId}
                    onFilterChange={onFilterChange}
                    showFilters={showFilters}
                    onToggleFilters={onToggleFilters}
                    onCloseFilters={onCloseFilters}
                />
            </UserHeader>

            <Grid gap="xl" mt="xl">
                <Grid.Col span={{ base: 12, md: 6 }}>
                    <Stack gap="md">
                        <Group gap="xs">
                            <IconCalendarMonth
                                size={28}
                                color="var(--mantine-color-lime-6)"
                            />
                            <Title order={2}>Upcoming Games</Title>
                        </Group>
                        <EventsGameList
                            games={filteredFutureGames}
                            variant="upcoming"
                            teamsById={teamsById}
                            attendanceMap={attendanceMap}
                            nextGameIds={nextGameIds}
                            onRsvpClick={handleRsvpClick}
                            height="70vh"
                        />
                    </Stack>
                </Grid.Col>

                <Grid.Col span={{ base: 12, md: 6 }}>
                    <Stack gap="md">
                        <Group gap="xs">
                            <IconHistory
                                size={28}
                                color="var(--mantine-color-gray-6)"
                            />
                            <Title order={2}>Past Games</Title>
                        </Group>
                        <EventsGameList
                            games={filteredPastGames}
                            variant="past"
                            teamsById={teamsById}
                            height="70vh"
                        />
                    </Stack>
                </Grid.Col>
            </Grid>

            <AvailabilityPromptDrawer
                opened={rsvpDrawerOpened}
                onClose={() => setRsvpDrawerOpened(false)}
                game={rsvpGame}
                player={user}
                userId={userId}
                teamId={rsvpGame?.teamId}
                initialStatus={
                    rsvpGame ? attendanceMap[rsvpGame.$id || rsvpGame.id] : null
                }
            />
        </Container>
    );
}
