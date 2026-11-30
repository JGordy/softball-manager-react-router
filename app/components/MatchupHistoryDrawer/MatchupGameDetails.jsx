import { useEffect, useMemo } from "react";
import { Link } from "react-router";
import {
    Badge,
    Button,
    Card,
    Divider,
    Group,
    Loader,
    Stack,
    Tabs,
    Text,
} from "@mantine/core";
import {
    IconClipboardList,
    IconExternalLink,
    IconScoreboard,
} from "@tabler/icons-react";

import TabsWrapper from "@/components/TabsWrapper";
import PlayerChart from "@/components/PlayerChart";
import BoxScore from "@/components/BoxScore";
import ContactSprayChart from "@/components/ContactSprayChart";
import PlayHistoryList from "@/routes/gameday/components/PlayHistoryList";
import GameRecapView from "@/routes/gameday/components/GameRecapView";
import { isOpponentPlay } from "@/routes/gameday/utils/gamedayUtils";
import fieldingPositions from "@/constants/positions";
import { formatForViewerDate } from "@/utils/dateTime";
import classes from "./MatchupHistoryDrawer.module.css";

/**
 * Normalizes a parsed playerChart array so legacy/partial slots never crash PlayerChart.
 *
 * @param {Array|null} chart
 * @returns {Array|null}
 */
function sanitizePlayerChart(chart) {
    if (!Array.isArray(chart) || chart.length === 0) return null;
    return chart.map((slot, idx) => ({
        ...slot,
        $id: slot.$id || `slot-${idx}`,
        firstName: slot.firstName || "Player",
        lastName: slot.lastName || "",
        positions: Array.isArray(slot.positions)
            ? slot.positions.map((pos) =>
                  pos && fieldingPositions[pos] ? pos : "Out",
              )
            : [],
    }));
}

/**
 * Shared play-by-play card used for both our plays and opponent plays tabs.
 */
function PlayByPlayCard({
    title,
    logs,
    playerChart,
    opponentName,
    isHomeGame,
}) {
    return (
        <Card radius="lg" p="sm">
            <Text className={classes.sectionLabel} mb="xs" px="xs">
                {title}
            </Text>
            <PlayHistoryList
                logs={logs}
                playerChart={playerChart}
                isScorekeeper={false}
                opponentName={opponentName}
                isHomeGame={isHomeGame}
            />
        </Card>
    );
}

/**
 * Drilldown panel for the selected historical game, showing quick links,
 * lineup chart, stats/box score & spray chart, play-by-play logs, opponent logs, and recap.
 *
 * @param {Object} props
 * @param {Object} props.selectedGame - Selected past game summary.
 * @param {Object|null} props.selectedDetails - Cached details/logs payload for the game.
 * @param {boolean} props.loading - Whether details are currently loading.
 * @param {string} props.opponentName - Resolved opponent display name.
 * @param {string} props.activeTab - Controlled tab key.
 * @param {Function} props.onTabChange - Tab selection callback.
 * @param {Function} props.onClose - Drawer close handler invoked by game links.
 * @returns {JSX.Element}
 */
export default function MatchupGameDetails({
    selectedGame,
    selectedDetails,
    loading,
    opponentName,
    activeTab,
    onTabChange,
    onClose,
}) {
    const logs = selectedDetails?.logs || [];

    const sanitizedChart = useMemo(
        () => sanitizePlayerChart(selectedDetails?.playerChart),
        [selectedDetails?.playerChart],
    );

    const opponentChart = selectedDetails?.opponentChart || null;

    const ourLogs = useMemo(
        () => logs.filter((l) => !isOpponentPlay(l, selectedGame.isHomeGame)),
        [logs, selectedGame.isHomeGame],
    );

    const oppLogs = useMemo(
        () => logs.filter((l) => isOpponentPlay(l, selectedGame.isHomeGame)),
        [logs, selectedGame.isHomeGame],
    );

    const hasDetailedOppLogs = useMemo(() => {
        if (Array.isArray(opponentChart) && opponentChart.length > 0) {
            return true;
        }
        return oppLogs.some(
            (l) =>
                l.eventType &&
                ![
                    "opponent_run",
                    "opponent_lineup_pointer",
                    "opponent_lineup_wrap",
                ].includes(l.eventType),
        );
    }, [oppLogs, opponentChart]);

    const hasOppTab =
        oppLogs.length > 0 ||
        (Array.isArray(opponentChart) && opponentChart.length > 0);

    // Ensure active tab stays valid when switching between games
    useEffect(() => {
        if (activeTab === "opp-logs" && !hasOppTab) {
            onTabChange("stats");
        }
        if (activeTab === "recap" && !selectedDetails?.game?.recap) {
            onTabChange("stats");
        }
    }, [activeTab, hasOppTab, selectedDetails?.game?.recap, onTabChange]);

    const ourSprayHits = useMemo(
        () => ourLogs.filter((l) => l.hitX != null && l.hitY != null),
        [ourLogs],
    );

    const ourSprayBatters = useMemo(
        () =>
            (sanitizedChart || []).map((slot) => ({
                value: slot.$id,
                label: `${slot.firstName || ""} ${slot.lastName || ""}`.trim(),
            })),
        [sanitizedChart],
    );

    const oppSprayHits = useMemo(
        () => oppLogs.filter((l) => l.hitX != null && l.hitY != null),
        [oppLogs],
    );

    const oppSprayBatters = useMemo(
        () =>
            (opponentChart || []).map((slot, idx) => ({
                value: slot.$id,
                label:
                    slot.firstName || slot.lastName
                        ? `${slot.firstName || ""} ${slot.lastName || ""}`.trim()
                        : `Batter ${idx + 1}`,
            })),
        [opponentChart],
    );

    return (
        <Stack gap="md">
            <Divider my="xs" />

            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <div>
                    <Group gap={6} align="center">
                        <Text size="sm" fw={700}>
                            {formatForViewerDate(
                                selectedGame.gameDate,
                                selectedGame.timeZone,
                            )}
                        </Text>
                        {typeof selectedGame.isHomeGame === "boolean" && (
                            <Badge
                                size="xs"
                                variant="light"
                                color={
                                    selectedGame.isHomeGame ? "blue" : "gray"
                                }
                            >
                                {selectedGame.isHomeGame ? "Home" : "Away"}
                            </Badge>
                        )}
                    </Group>
                    {selectedGame.seasonName && (
                        <Text size="xs" c="dimmed">
                            {selectedGame.seasonName}
                        </Text>
                    )}
                </div>

                <Group gap="xs">
                    <Button
                        component={Link}
                        to={`/events/${selectedGame.$id}`}
                        onClick={onClose}
                        variant="subtle"
                        size="compact-xs"
                        rightSection={<IconExternalLink size={12} />}
                    >
                        Game Page
                    </Button>
                    <Button
                        component={Link}
                        to={`/events/${selectedGame.$id}/gameday`}
                        onClick={onClose}
                        variant="subtle"
                        size="compact-xs"
                        color="lime"
                        rightSection={<IconScoreboard size={12} />}
                    >
                        Gameday
                    </Button>
                </Group>
            </Group>

            {loading ? (
                <Group justify="center" py="xl">
                    <Loader size="sm" color="lime" />
                    <Text size="sm" c="dimmed">
                        Loading game logs &amp; lineup...
                    </Text>
                </Group>
            ) : (
                <TabsWrapper
                    value={activeTab}
                    onChange={onTabChange}
                    mt="xs"
                    size="xs"
                >
                    <Tabs.Tab value="lineup">Our Lineup</Tabs.Tab>
                    <Tabs.Tab value="stats">Stats</Tabs.Tab>
                    <Tabs.Tab value="plays">Plays</Tabs.Tab>
                    {hasOppTab && (
                        <Tabs.Tab value="opp-logs">Opponent Logs</Tabs.Tab>
                    )}
                    {selectedDetails?.game?.recap && (
                        <Tabs.Tab value="recap">Recap</Tabs.Tab>
                    )}

                    <Tabs.Panel value="lineup" pt="md">
                        {sanitizedChart ? (
                            <Card p="xs" radius="lg">
                                <PlayerChart playerChart={sanitizedChart} />
                            </Card>
                        ) : (
                            <Card radius="lg" p="lg" ta="center">
                                <Stack align="center" gap="xs">
                                    <IconClipboardList size={28} color="gray" />
                                    <Text size="sm" c="dimmed">
                                        No lineup was recorded for this game.
                                    </Text>
                                </Stack>
                            </Card>
                        )}
                    </Tabs.Panel>

                    <Tabs.Panel value="stats" pt="md">
                        {ourLogs.length > 0 ? (
                            <Stack gap="md">
                                <BoxScore
                                    logs={logs}
                                    playerChart={sanitizedChart || []}
                                    gameFinal
                                    isHomeGame={selectedGame.isHomeGame}
                                />
                                {ourSprayHits.length > 0 && (
                                    <ContactSprayChart
                                        hits={ourSprayHits}
                                        showBattingSide={false}
                                        batters={ourSprayBatters}
                                        layout="stacked"
                                    />
                                )}
                            </Stack>
                        ) : (
                            <Card radius="lg" p="lg" ta="center">
                                <Text size="sm" c="dimmed">
                                    No stats were recorded for this game.
                                </Text>
                            </Card>
                        )}
                    </Tabs.Panel>

                    <Tabs.Panel value="plays" pt="md">
                        {ourLogs.length > 0 ? (
                            <PlayByPlayCard
                                title="Play-by-Play"
                                logs={ourLogs}
                                playerChart={sanitizedChart || []}
                                opponentName={opponentName}
                                isHomeGame={selectedGame.isHomeGame}
                            />
                        ) : (
                            <Card radius="lg" p="lg" ta="center">
                                <Text size="sm" c="dimmed">
                                    No play-by-play game logs were recorded for
                                    this game.
                                </Text>
                            </Card>
                        )}
                    </Tabs.Panel>

                    {hasOppTab && (
                        <Tabs.Panel value="opp-logs" pt="md">
                            <Stack gap="md">
                                {hasDetailedOppLogs && (
                                    <>
                                        <BoxScore
                                            logs={logs}
                                            playerChart={opponentChart || []}
                                            gameFinal
                                            isOpponent
                                            isHomeGame={selectedGame.isHomeGame}
                                        />
                                        {oppSprayHits.length > 0 && (
                                            <ContactSprayChart
                                                hits={oppSprayHits}
                                                showBattingSide={false}
                                                batters={oppSprayBatters}
                                                layout="stacked"
                                            />
                                        )}
                                    </>
                                )}
                                <PlayByPlayCard
                                    title="Opponent Play-by-Play"
                                    logs={oppLogs}
                                    playerChart={opponentChart || []}
                                    opponentName={opponentName}
                                    isHomeGame={selectedGame.isHomeGame}
                                />
                            </Stack>
                        </Tabs.Panel>
                    )}

                    {selectedDetails?.game?.recap && (
                        <Tabs.Panel value="recap" pt="md">
                            <GameRecapView
                                recap={selectedDetails.game.recap}
                                logs={logs}
                                isScorekeeper={false}
                            />
                        </Tabs.Panel>
                    )}
                </TabsWrapper>
            )}
        </Stack>
    );
}
