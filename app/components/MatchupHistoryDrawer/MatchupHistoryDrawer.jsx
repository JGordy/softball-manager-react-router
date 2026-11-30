import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
    Badge,
    Box,
    Button,
    Card,
    Divider,
    Group,
    Loader,
    SimpleGrid,
    Skeleton,
    Stack,
    Tabs,
    Text,
    ThemeIcon,
    UnstyledButton,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Carousel } from "@mantine/carousel";
import {
    IconClipboardList,
    IconExternalLink,
    IconHistory,
    IconScoreboard,
    IconTrophy,
} from "@tabler/icons-react";

import DrawerContainer from "@/components/DrawerContainer";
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
 * Formats a result badge label and color for a historical game card.
 *
 * @param {Object} game
 * @returns {{label: string, color: string}}
 */
function getResultBadgeMeta(game) {
    if (game.hasScore && game.result) {
        const prefix =
            game.result === "won"
                ? "WON"
                : game.result === "lost"
                  ? "LOST"
                  : "TIE";
        const color =
            game.result === "won"
                ? "lime"
                : game.result === "lost"
                  ? "red"
                  : "yellow";
        return {
            label: `${prefix} ${game.score}-${game.opponentScore}`,
            color,
        };
    }
    if (game.hasScore) {
        return {
            label: `${game.score}-${game.opponentScore}`,
            color: "gray",
        };
    }
    return { label: "No Score", color: "gray" };
}

/**
 * Slide-over drawer presenting head-to-head series stats and per-game drilldown
 * (scores, our lineup, our game_logs/box score/spray chart, and opponent game_logs).
 *
 * @param {Object} props
 * @param {boolean} props.opened - Whether the drawer is open.
 * @param {Function} props.onClose - Close callback.
 * @param {string} props.teamId - Our team ID.
 * @param {string} [props.teamName="Us"] - Our team name.
 * @param {string} props.opponentId - Opponent record ID.
 * @param {string} [props.opponentName="Opponent"] - Opponent display name.
 * @param {string} [props.excludeGameId] - Current game ID to exclude from prior games.
 * @returns {JSX.Element}
 */
export default function MatchupHistoryDrawer({
    opened,
    onClose,
    teamId,
    opponentId,
    opponentName = "Opponent",
    excludeGameId,
}) {
    const isDesktop = useMediaQuery("(min-width: 62em)", false, {
        getInitialValueInEffect: false,
    });
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState(null);
    const [historyData, setHistoryData] = useState(null);
    const [selectedGameId, setSelectedGameId] = useState(null);
    const [activeTab, setActiveTab] = useState("stats");
    const [gameDetailsCache, setGameDetailsCache] = useState({});
    const [loadingGameId, setLoadingGameId] = useState(null);

    const historyKey = `${teamId || ""}::${opponentId || ""}::${excludeGameId || ""}`;

    // Reset state when target matchup changes
    useEffect(() => {
        setHistoryData(null);
        setSelectedGameId(null);
        setHistoryError(null);
    }, [historyKey]);

    // Fetch matchup history when drawer opens
    useEffect(() => {
        if (
            !opened ||
            !teamId ||
            !opponentId ||
            historyData ||
            typeof fetch !== "function"
        ) {
            return;
        }

        const controller = new AbortController();
        setHistoryLoading(true);
        setHistoryError(null);

        const params = new URLSearchParams({
            teamId,
            opponentId,
            ...(excludeGameId && { excludeGameId }),
        });

        fetch(`/api/matchups?${params.toString()}`, {
            signal: controller.signal,
        })
            .then((res) => {
                if (!res.ok) throw new Error("Failed to load matchup history");
                return res.json();
            })
            .then((data) => {
                setHistoryData(data);
                if (data?.games?.length > 0) {
                    const first = data.games[0];
                    setSelectedGameId(first.$id);
                    setActiveTab(first.hasLineup ? "lineup" : "stats");
                }
            })
            .catch((err) => {
                if (err?.name !== "AbortError") {
                    setHistoryError(
                        err?.message || "Failed to load matchup history.",
                    );
                }
            })
            .finally(() => {
                setHistoryLoading(false);
            });

        return () => controller.abort();
    }, [opened, teamId, opponentId, excludeGameId, historyData]);

    // Lazy-fetch logs & charts for the selected past game
    useEffect(() => {
        if (
            !opened ||
            !selectedGameId ||
            gameDetailsCache[selectedGameId] ||
            typeof fetch !== "function"
        ) {
            return;
        }

        const controller = new AbortController();
        setLoadingGameId(selectedGameId);

        fetch(`/api/matchups?gameId=${encodeURIComponent(selectedGameId)}`, {
            signal: controller.signal,
        })
            .then((res) => {
                if (!res.ok) throw new Error("Failed to load game logs");
                return res.json();
            })
            .then((data) => {
                setGameDetailsCache((prev) => ({
                    ...prev,
                    [selectedGameId]: data,
                }));
            })
            .catch((err) => {
                if (err?.name !== "AbortError") {
                    console.warn(
                        "[MatchupHistoryDrawer] Error fetching game logs:",
                        err,
                    );
                }
            })
            .finally(() => {
                setLoadingGameId((curr) =>
                    curr === selectedGameId ? null : curr,
                );
            });

        return () => controller.abort();
    }, [opened, selectedGameId, gameDetailsCache]);

    const games = historyData?.games || [];
    const summary = historyData?.summary;
    const resolvedOpponentName =
        historyData?.opponent?.name || opponentName || "Opponent";

    const selectedGame = useMemo(
        () => games.find((g) => g.$id === selectedGameId) || null,
        [games, selectedGameId],
    );

    const selectedDetails = selectedGameId
        ? gameDetailsCache[selectedGameId]
        : null;
    const logs = selectedDetails?.logs || [];

    const sanitizedChart = useMemo(
        () => sanitizePlayerChart(selectedDetails?.playerChart),
        [selectedDetails?.playerChart],
    );

    const opponentChart = selectedDetails?.opponentChart || null;

    const ourLogs = useMemo(() => {
        if (!selectedGame) return [];
        return logs.filter((l) => !isOpponentPlay(l, selectedGame.isHomeGame));
    }, [logs, selectedGame]);

    const oppLogs = useMemo(() => {
        if (!selectedGame) return [];
        return logs.filter((l) => isOpponentPlay(l, selectedGame.isHomeGame));
    }, [logs, selectedGame]);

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
            setActiveTab("stats");
        }
        if (activeTab === "recap" && !selectedDetails?.game?.recap) {
            setActiveTab("stats");
        }
    }, [activeTab, hasOppTab, selectedDetails?.game?.recap]);

    const ourSprayHits = useMemo(
        () => ourLogs.filter((l) => l.hitX != null && l.hitY != null),
        [ourLogs],
    );

    const ourSprayBatters = useMemo(() => {
        return (sanitizedChart || []).map((slot) => ({
            value: slot.$id,
            label: `${slot.firstName || ""} ${slot.lastName || ""}`.trim(),
        }));
    }, [sanitizedChart]);

    const oppSprayHits = useMemo(
        () => oppLogs.filter((l) => l.hitX != null && l.hitY != null),
        [oppLogs],
    );

    const oppSprayBatters = useMemo(() => {
        return (opponentChart || []).map((slot, idx) => ({
            value: slot.$id,
            label:
                slot.firstName || slot.lastName
                    ? `${slot.firstName || ""} ${slot.lastName || ""}`.trim()
                    : `Batter ${idx + 1}`,
        }));
    }, [opponentChart]);

    const recordDisplay = summary
        ? `${summary.wins}-${summary.losses}${summary.ties ? `-${summary.ties}` : ""}`
        : "0-0";

    const avgRunDiff = summary
        ? Number(
              (
                  (summary.avgRunsFor ?? 0) - (summary.avgRunsAgainst ?? 0)
              ).toFixed(1),
          )
        : 0;
    const avgRunDiffDisplay =
        avgRunDiff > 0 ? `+${avgRunDiff}` : `${avgRunDiff}`;
    const batting = summary?.batting || null;

    return (
        <DrawerContainer
            opened={opened}
            onClose={onClose}
            title={`Previous Matchups vs ${resolvedOpponentName}`}
            size={isDesktop ? "xl" : "95%"}
            padding={isDesktop ? "xl" : "md"}
        >
            <Stack gap="lg" mt="xs">
                {historyLoading && (
                    <Stack gap="sm">
                        <Skeleton height={88} radius="lg" />
                        <Skeleton height={64} radius="lg" />
                        <Skeleton height={220} radius="lg" />
                    </Stack>
                )}

                {historyError && (
                    <Card radius="lg" p="md">
                        <Text c="red" size="sm">
                            {historyError}
                        </Text>
                    </Card>
                )}

                {!historyLoading && !historyError && games.length === 0 && (
                    <Card radius="lg" p="xl" ta="center">
                        <Stack align="center" gap="xs">
                            <ThemeIcon
                                size={48}
                                radius="xl"
                                variant="light"
                                color="gray"
                            >
                                <IconHistory size={24} />
                            </ThemeIcon>
                            <Text fw={600} size="md">
                                No Previous Matchups Found
                            </Text>
                            <Text size="sm" c="dimmed" maw={340}>
                                Once you play {resolvedOpponentName}, past
                                scores, lineups, and game logs will appear here.
                            </Text>
                        </Stack>
                    </Card>
                )}

                {!historyLoading && !historyError && games.length > 0 && (
                    <>
                        {/* All-time Series Summary (unboxed editorial header) */}
                        <Stack gap="lg" data-testid="matchup-series-summary">
                            <Stack gap={6} align="center">
                                <Group gap={6}>
                                    <IconTrophy
                                        size={14}
                                        color="var(--mantine-color-lime-5)"
                                    />
                                    <Text className={classes.sectionLabel}>
                                        All-Time Series ·{" "}
                                        {summary?.totalGames ?? games.length}{" "}
                                        {(summary?.totalGames ??
                                            games.length) === 1
                                            ? "Game"
                                            : "Games"}
                                    </Text>
                                </Group>
                                <Text className={classes.heroRecord} c="lime">
                                    {recordDisplay}
                                </Text>
                                {summary?.streak && (
                                    <Badge
                                        color={
                                            summary.streak.startsWith("W")
                                                ? "lime"
                                                : summary.streak.startsWith("L")
                                                  ? "red"
                                                  : "yellow"
                                        }
                                        variant="light"
                                        size="sm"
                                    >
                                        Streak: {summary.streak}
                                    </Badge>
                                )}
                            </Stack>

                            <SimpleGrid cols={3} spacing="xs">
                                <Box className={classes.statTile}>
                                    <Text className={classes.statLabel}>
                                        R/G
                                    </Text>
                                    <Text className={classes.statValue}>
                                        {summary?.avgRunsFor ?? 0}
                                    </Text>
                                </Box>
                                <Box className={classes.statTile}>
                                    <Text className={classes.statLabel}>
                                        RA/G
                                    </Text>
                                    <Text className={classes.statValue}>
                                        {summary?.avgRunsAgainst ?? 0}
                                    </Text>
                                </Box>
                                <Box className={classes.statTile}>
                                    <Text className={classes.statLabel}>
                                        AVG DIFF
                                    </Text>
                                    <Text
                                        className={classes.statValue}
                                        c={
                                            avgRunDiff > 0
                                                ? "lime"
                                                : avgRunDiff < 0
                                                  ? "red"
                                                  : undefined
                                        }
                                    >
                                        {avgRunDiffDisplay}
                                    </Text>
                                </Box>
                            </SimpleGrid>

                            {batting && batting.PA > 0 && (
                                <Stack
                                    gap="xs"
                                    className={classes.battingStrip}
                                    data-testid="matchup-series-batting"
                                >
                                    <Group
                                        justify="space-between"
                                        align="center"
                                        wrap="wrap"
                                        gap={4}
                                    >
                                        <Text className={classes.sectionLabel}>
                                            Our Batting · {batting.H}-
                                            {batting.AB}
                                            {batting.HR > 0
                                                ? ` · ${batting.HR} HR`
                                                : ""}
                                            {batting.BB > 0
                                                ? ` · ${batting.BB} BB`
                                                : ""}
                                        </Text>
                                        <Text size="xs" c="dimmed">
                                            {batting.loggedGames}{" "}
                                            {batting.loggedGames === 1
                                                ? "logged game"
                                                : "logged games"}
                                        </Text>
                                    </Group>

                                    <SimpleGrid cols={4} spacing="xs">
                                        <Stack gap={2} align="center">
                                            <Text className={classes.statLabel}>
                                                AVG
                                            </Text>
                                            <Text
                                                className={classes.battingValue}
                                                style={{
                                                    color: "var(--metric-avg-color)",
                                                }}
                                            >
                                                {batting.AVG}
                                            </Text>
                                        </Stack>
                                        <Stack gap={2} align="center">
                                            <Text className={classes.statLabel}>
                                                OBP
                                            </Text>
                                            <Text
                                                className={classes.battingValue}
                                                style={{
                                                    color: "var(--metric-obp-color)",
                                                }}
                                            >
                                                {batting.OBP}
                                            </Text>
                                        </Stack>
                                        <Stack gap={2} align="center">
                                            <Text className={classes.statLabel}>
                                                SLG
                                            </Text>
                                            <Text
                                                className={classes.battingValue}
                                                style={{
                                                    color: "var(--metric-slg-color)",
                                                }}
                                            >
                                                {batting.SLG}
                                            </Text>
                                        </Stack>
                                        <Stack gap={2} align="center">
                                            <Text className={classes.statLabel}>
                                                OPS
                                            </Text>
                                            <Text
                                                className={classes.battingValue}
                                                style={{
                                                    color: "var(--metric-ops-color)",
                                                }}
                                            >
                                                {batting.OPS}
                                            </Text>
                                        </Stack>
                                    </SimpleGrid>
                                </Stack>
                            )}
                        </Stack>

                        {/* Past Games Selector Carousel */}
                        <Stack gap="sm" mt="xs">
                            <Group justify="space-between" align="center">
                                <Text className={classes.sectionLabel}>
                                    Past Meetings
                                </Text>
                                {games.length > 2 && (
                                    <Text size="xs" c="dimmed">
                                        Swipe for more
                                    </Text>
                                )}
                            </Group>
                            <Carousel
                                slideSize="auto"
                                slideGap="xs"
                                withIndicators={false}
                                withControls={isDesktop && games.length > 3}
                                emblaOptions={{
                                    dragFree: true,
                                    containScroll: "trimSnaps",
                                    align: "start",
                                }}
                            >
                                {games.map((g) => {
                                    const isSelected = g.$id === selectedGameId;
                                    const badgeMeta = getResultBadgeMeta(g);
                                    const formattedDate = formatForViewerDate(
                                        g.gameDate,
                                        g.timeZone,
                                    );
                                    const hasHomeAway =
                                        typeof g.isHomeGame === "boolean";

                                    return (
                                        <Carousel.Slide key={g.$id}>
                                            <UnstyledButton
                                                onClick={() =>
                                                    setSelectedGameId(g.$id)
                                                }
                                                data-testid={`matchup-game-${g.$id}`}
                                                h="100%"
                                            >
                                                <Card
                                                    radius="lg"
                                                    p="sm"
                                                    h="100%"
                                                    miw={116}
                                                    className={`${classes.meetingCard} ${
                                                        isSelected
                                                            ? classes.meetingCardSelected
                                                            : ""
                                                    }`}
                                                >
                                                    <Stack
                                                        justify="space-between"
                                                        h="100%"
                                                        gap="sm"
                                                    >
                                                        <Stack gap={2}>
                                                            <Text
                                                                size="sm"
                                                                fw={700}
                                                                lh={1.25}
                                                                style={{
                                                                    whiteSpace:
                                                                        "nowrap",
                                                                }}
                                                            >
                                                                {formattedDate}
                                                            </Text>
                                                            {g.seasonName && (
                                                                <Text
                                                                    size="xs"
                                                                    c="dimmed"
                                                                    lineClamp={
                                                                        1
                                                                    }
                                                                >
                                                                    {
                                                                        g.seasonName
                                                                    }
                                                                </Text>
                                                            )}
                                                        </Stack>

                                                        <Stack gap={6}>
                                                            {hasHomeAway && (
                                                                <Badge
                                                                    size="xs"
                                                                    variant="light"
                                                                    color={
                                                                        g.isHomeGame
                                                                            ? "blue"
                                                                            : "gray"
                                                                    }
                                                                    w="fit-content"
                                                                >
                                                                    {g.isHomeGame
                                                                        ? "Home"
                                                                        : "Away"}
                                                                </Badge>
                                                            )}
                                                            <Badge
                                                                size="sm"
                                                                variant="light"
                                                                color={
                                                                    badgeMeta.color
                                                                }
                                                                fullWidth
                                                            >
                                                                {
                                                                    badgeMeta.label
                                                                }
                                                            </Badge>
                                                        </Stack>
                                                    </Stack>
                                                </Card>
                                            </UnstyledButton>
                                        </Carousel.Slide>
                                    );
                                })}
                            </Carousel>
                        </Stack>

                        {/* Selected Game Details */}
                        {selectedGame && (
                            <Stack gap="md">
                                <Divider my="xs" />

                                <Group
                                    justify="space-between"
                                    align="center"
                                    wrap="wrap"
                                    gap="xs"
                                >
                                    <div>
                                        <Group gap={6} align="center">
                                            <Text size="sm" fw={700}>
                                                {formatForViewerDate(
                                                    selectedGame.gameDate,
                                                    selectedGame.timeZone,
                                                )}
                                            </Text>
                                            {typeof selectedGame.isHomeGame ===
                                                "boolean" && (
                                                <Badge
                                                    size="xs"
                                                    variant="light"
                                                    color={
                                                        selectedGame.isHomeGame
                                                            ? "blue"
                                                            : "gray"
                                                    }
                                                >
                                                    {selectedGame.isHomeGame
                                                        ? "Home"
                                                        : "Away"}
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
                                            rightSection={
                                                <IconExternalLink size={12} />
                                            }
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
                                            rightSection={
                                                <IconScoreboard size={12} />
                                            }
                                        >
                                            Gameday
                                        </Button>
                                    </Group>
                                </Group>

                                {loadingGameId === selectedGameId &&
                                !selectedDetails ? (
                                    <Group justify="center" py="xl">
                                        <Loader size="sm" color="lime" />
                                        <Text size="sm" c="dimmed">
                                            Loading game logs &amp; lineup...
                                        </Text>
                                    </Group>
                                ) : (
                                    <TabsWrapper
                                        value={activeTab}
                                        onChange={setActiveTab}
                                        mt="xs"
                                        size="xs"
                                    >
                                        <Tabs.Tab value="lineup">
                                            Our Lineup
                                        </Tabs.Tab>
                                        <Tabs.Tab value="stats">Stats</Tabs.Tab>
                                        <Tabs.Tab value="plays">Plays</Tabs.Tab>
                                        {hasOppTab && (
                                            <Tabs.Tab value="opp-logs">
                                                Opponent Logs
                                            </Tabs.Tab>
                                        )}
                                        {selectedDetails?.game?.recap && (
                                            <Tabs.Tab value="recap">
                                                Recap
                                            </Tabs.Tab>
                                        )}

                                        <Tabs.Panel value="lineup" pt="md">
                                            {sanitizedChart ? (
                                                <Card p="xs" radius="lg">
                                                    <PlayerChart
                                                        playerChart={
                                                            sanitizedChart
                                                        }
                                                    />
                                                </Card>
                                            ) : (
                                                <Card
                                                    radius="lg"
                                                    p="lg"
                                                    ta="center"
                                                >
                                                    <Stack
                                                        align="center"
                                                        gap="xs"
                                                    >
                                                        <IconClipboardList
                                                            size={28}
                                                            color="gray"
                                                        />
                                                        <Text
                                                            size="sm"
                                                            c="dimmed"
                                                        >
                                                            No lineup was
                                                            recorded for this
                                                            game.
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
                                                        playerChart={
                                                            sanitizedChart || []
                                                        }
                                                        gameFinal
                                                        isHomeGame={
                                                            selectedGame.isHomeGame
                                                        }
                                                    />
                                                    {ourSprayHits.length >
                                                        0 && (
                                                        <ContactSprayChart
                                                            hits={ourSprayHits}
                                                            showBattingSide={
                                                                false
                                                            }
                                                            batters={
                                                                ourSprayBatters
                                                            }
                                                            layout="stacked"
                                                        />
                                                    )}
                                                </Stack>
                                            ) : (
                                                <Card
                                                    radius="lg"
                                                    p="lg"
                                                    ta="center"
                                                >
                                                    <Text size="sm" c="dimmed">
                                                        No stats were recorded
                                                        for this game.
                                                    </Text>
                                                </Card>
                                            )}
                                        </Tabs.Panel>

                                        <Tabs.Panel value="plays" pt="md">
                                            {ourLogs.length > 0 ? (
                                                <Card radius="lg" p="sm">
                                                    <Text
                                                        className={
                                                            classes.sectionLabel
                                                        }
                                                        mb="xs"
                                                        px="xs"
                                                    >
                                                        Play-by-Play
                                                    </Text>
                                                    <PlayHistoryList
                                                        logs={ourLogs}
                                                        playerChart={
                                                            sanitizedChart || []
                                                        }
                                                        isScorekeeper={false}
                                                        opponentName={
                                                            resolvedOpponentName
                                                        }
                                                        isHomeGame={
                                                            selectedGame.isHomeGame
                                                        }
                                                    />
                                                </Card>
                                            ) : (
                                                <Card
                                                    radius="lg"
                                                    p="lg"
                                                    ta="center"
                                                >
                                                    <Text size="sm" c="dimmed">
                                                        No play-by-play game
                                                        logs were recorded for
                                                        this game.
                                                    </Text>
                                                </Card>
                                            )}
                                        </Tabs.Panel>

                                        {hasOppTab && (
                                            <Tabs.Panel
                                                value="opp-logs"
                                                pt="md"
                                            >
                                                <Stack gap="md">
                                                    {hasDetailedOppLogs && (
                                                        <>
                                                            <BoxScore
                                                                logs={logs}
                                                                playerChart={
                                                                    opponentChart ||
                                                                    []
                                                                }
                                                                gameFinal
                                                                isOpponent
                                                                isHomeGame={
                                                                    selectedGame.isHomeGame
                                                                }
                                                            />
                                                            {oppSprayHits.length >
                                                                0 && (
                                                                <ContactSprayChart
                                                                    hits={
                                                                        oppSprayHits
                                                                    }
                                                                    showBattingSide={
                                                                        false
                                                                    }
                                                                    batters={
                                                                        oppSprayBatters
                                                                    }
                                                                    layout="stacked"
                                                                />
                                                            )}
                                                        </>
                                                    )}
                                                    <Card radius="lg" p="sm">
                                                        <Text
                                                            className={
                                                                classes.sectionLabel
                                                            }
                                                            mb="xs"
                                                            px="xs"
                                                        >
                                                            Opponent
                                                            Play-by-Play
                                                        </Text>
                                                        <PlayHistoryList
                                                            logs={oppLogs}
                                                            playerChart={
                                                                opponentChart ||
                                                                []
                                                            }
                                                            isScorekeeper={
                                                                false
                                                            }
                                                            opponentName={
                                                                resolvedOpponentName
                                                            }
                                                            isHomeGame={
                                                                selectedGame.isHomeGame
                                                            }
                                                        />
                                                    </Card>
                                                </Stack>
                                            </Tabs.Panel>
                                        )}

                                        {selectedDetails?.game?.recap && (
                                            <Tabs.Panel value="recap" pt="md">
                                                <GameRecapView
                                                    recap={
                                                        selectedDetails.game
                                                            .recap
                                                    }
                                                    logs={logs}
                                                    isScorekeeper={false}
                                                />
                                            </Tabs.Panel>
                                        )}
                                    </TabsWrapper>
                                )}
                            </Stack>
                        )}
                    </>
                )}
            </Stack>
        </DrawerContainer>
    );
}
