import { useState } from "react";
import { Container, Group, Tabs } from "@mantine/core";
import { IconCalendarMonth } from "@tabler/icons-react";

import UserHeader from "@/components/UserHeader";
import TabsWrapper from "@/components/TabsWrapper";
import AvailabilityPromptDrawer from "@/components/AvailabilityPromptDrawer";
import EventsFilter from "./EventsFilter";
import EventsGameList from "./EventsGameList";
import { useEventsData } from "../hooks/useEventsData";

/**
 * MobileEvents - Mobile view for the /events route.
 *
 * @param {Object} props
 * @param {Object} props.teams - Object containing `managing` and `playing` team arrays
 * @param {Array} [props.attendance] - User attendance records
 * @param {Object} [props.user] - Current user object
 * @param {string} [props.userId] - Current user ID
 * @returns {JSX.Element}
 */
export default function MobileEvents({ teams, attendance = [], user, userId }) {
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
        hasFutureGames,
    } = useEventsData({ teams, attendance });

    return (
        <Container>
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

            <TabsWrapper defaultValue={hasFutureGames ? "upcoming" : "past"}>
                <Tabs.Tab value="upcoming">
                    <Group gap="xs" align="center" justify="center">
                        <IconCalendarMonth size={16} />
                        Upcoming
                    </Group>
                </Tabs.Tab>
                <Tabs.Tab value="past">
                    <Group gap="xs" align="center" justify="center">
                        <IconCalendarMonth size={16} />
                        Past
                    </Group>
                </Tabs.Tab>

                <Tabs.Panel value="upcoming" pt="md">
                    <EventsGameList
                        games={filteredFutureGames}
                        variant="upcoming"
                        teamsById={teamsById}
                        attendanceMap={attendanceMap}
                        nextGameIds={nextGameIds}
                        onRsvpClick={handleRsvpClick}
                        height="65vh"
                    />
                </Tabs.Panel>
                <Tabs.Panel value="past" pt="md">
                    <EventsGameList
                        games={filteredPastGames}
                        variant="past"
                        teamsById={teamsById}
                        height="65vh"
                    />
                </Tabs.Panel>
            </TabsWrapper>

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
