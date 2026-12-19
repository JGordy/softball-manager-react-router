import { useMemo } from "react";
import {
    Badge,
    Card,
    Container,
    Group,
    Paper,
    Stack,
    Tabs,
    Text,
    ThemeIcon,
    Title,
} from "@mantine/core";

import {
    IconBallBaseball,
    IconInfoCircle,
    IconTable,
    IconActivity,
} from "@tabler/icons-react";

import BackButton from "@/components/BackButton";
import GamesList from "@/components/GamesList";
import TabsWrapper from "@/components/TabsWrapper";
import BoxScore from "@/components/BoxScore";
import ShareUrlButton from "@/components/ShareUrlButton";
import SeasonChartsPanel from "./SeasonChartsPanel";

import { formatForViewerDate } from "@/utils/dateTime";

import SeasonMenu from "./SeasonMenu";

function DetailCard({ icon: Icon, label, value, color, href, rightSection }) {
    const isLink = !!href;
    const Component = isLink ? "a" : "div";

    return (
        <Card
            radius="md"
            component={Component}
            href={href}
            target={isLink ? "_blank" : undefined}
            rel={isLink ? "noopener noreferrer" : undefined}
        >
            <Group>
                <ThemeIcon size="xl" radius="xl" variant="filled" color={color}>
                    <Icon />
                </ThemeIcon>
                <div>
                    <Text c="dimmed" size="xs" tt="uppercase" fw={700}>
                        {label}
                    </Text>
                    <Text fw={500} size="lg">
                        {value}
                    </Text>
                </div>
                {rightSection}
            </Group>
        </Card>
    );
}

/**
 * Renders the mobile version of the Season Details page.
 * Displays a tabs interface with Details, Games, Stats, and Charts.
 */
export default function MobileSeasonDetails({
    season,
    primaryColor,
    teamName,
    isManager,
    record,
    detailsConfig,
    players = [],
    teamPlayers = [],
    logs = [],
    isArchiveView = false,
    previousSeasonData = null,
    attendance = [],
    user,
}) {
    const battersList = useMemo(() => {
        return (players || []).map((p) => ({
            label: p.jerseyNumber
                ? `#${p.jerseyNumber} ${p.firstName} ${p.lastName || ""}`
                : `${p.firstName} ${p.lastName || ""}`,
            value: p.$id,
        }));
    }, [players]);

    return (
        <Container pt="md">
            <Group justify="space-between">
                {!isArchiveView ? (
                    <BackButton
                        text="Team Details"
                        to={`/team/${season.teamId}`}
                    />
                ) : (
                    <Badge color="blue" variant="light" size="lg">
                        Historical Archive View
                    </Badge>
                )}
                <Group gap="xs">
                    <ShareUrlButton />
                    {isManager && (
                        <SeasonMenu
                            season={season}
                            players={players}
                            teamPlayers={teamPlayers}
                            isManager={isManager}
                        />
                    )}
                </Group>
            </Group>

            <Title order={2} align="center" mt="lg">
                {season.seasonName}
            </Title>

            <Text ta="center" c="dimmed" mt="sm" mb="lg">
                {formatForViewerDate(season.startDate, "UTC")} -{" "}
                {formatForViewerDate(season.endDate, "UTC")}
            </Text>

            <TabsWrapper defaultValue="details" color={primaryColor}>
                <Tabs.Tab value="details">
                    <Group gap="xs" align="center" justify="center">
                        <IconInfoCircle size={16} />
                        Details
                    </Group>
                </Tabs.Tab>
                <Tabs.Tab value="games">
                    <Group gap="xs" align="center" justify="center">
                        <IconBallBaseball size={16} />
                        Games
                    </Group>
                </Tabs.Tab>
                <Tabs.Tab value="stats">
                    <Group gap="xs" align="center" justify="center">
                        <IconTable size={16} />
                        Stats
                    </Group>
                </Tabs.Tab>
                <Tabs.Tab value="charts">
                    <Group gap="xs" align="center" justify="center">
                        <IconActivity size={16} />
                        Charts
                    </Group>
                </Tabs.Tab>

                <Tabs.Panel value="details" pt="md">
                    <Stack gap="sm" pt="md">
                        {detailsConfig.map((detail) => (
                            <DetailCard
                                key={detail.label}
                                {...detail}
                                color={primaryColor}
                            />
                        ))}
                    </Stack>
                </Tabs.Panel>

                <Tabs.Panel value="games" pt="md">
                    <Title order={4} mb="sm">
                        <Group justify="space-between">
                            Games ({season.games.length || "0"})
                            {record && (
                                <div>
                                    Record {record?.wins}-{record?.losses}-
                                    {record?.ties}
                                </div>
                            )}
                        </Group>
                    </Title>

                    <GamesList
                        games={season.games}
                        primaryColor={primaryColor}
                        teamId={season.teamId}
                        teamName={teamName}
                        isManager={isManager}
                        attendance={attendance}
                        user={user}
                    />
                </Tabs.Panel>

                <Tabs.Panel value="stats" pt="md">
                    {players.length === 0 ? (
                        <Paper
                            p="lg"
                            radius="md"
                            withBorder
                            style={{ textAlign: "center" }}
                        >
                            <Text fw={500} size="lg" mb="xs">
                                Roster is Empty
                            </Text>
                            <Text size="sm" c="dimmed">
                                {isManager
                                    ? "Add players to this season using the 'Manage Roster' option in the Season Menu."
                                    : "No roster has been configured for this season yet."}
                            </Text>
                        </Paper>
                    ) : (
                        <BoxScore
                            logs={logs}
                            players={players}
                            seasonView={true}
                        />
                    )}
                </Tabs.Panel>

                <Tabs.Panel value="charts" pt="md">
                    <SeasonChartsPanel
                        season={season}
                        games={season.games}
                        logs={logs}
                        players={players}
                        battersList={battersList}
                        previousSeasonData={previousSeasonData}
                        primaryColor={primaryColor}
                    />
                </Tabs.Panel>
            </TabsWrapper>
        </Container>
    );
}
