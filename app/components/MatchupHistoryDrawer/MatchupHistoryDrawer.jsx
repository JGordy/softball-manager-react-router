import { useEffect, useMemo, useState } from "react";
import { Card, Skeleton, Stack, Text, ThemeIcon } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconHistory } from "@tabler/icons-react";

import DrawerContainer from "@/components/DrawerContainer";
import MatchupSeriesSummary from "./MatchupSeriesSummary";
import PastMeetingsCarousel from "./PastMeetingsCarousel";
import MatchupGameDetails from "./MatchupGameDetails";

/**
 * Slide-over drawer presenting head-to-head series stats and per-game drilldown
 * (scores, our lineup, our game_logs/box score/spray chart, and opponent game_logs).
 *
 * @param {Object} props
 * @param {boolean} props.opened - Whether the drawer is open.
 * @param {Function} props.onClose - Close callback.
 * @param {string} props.teamId - Our team ID.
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
                        <MatchupSeriesSummary
                            summary={summary}
                            totalGames={games.length}
                        />

                        <PastMeetingsCarousel
                            games={games}
                            selectedGameId={selectedGameId}
                            onSelectGame={setSelectedGameId}
                            isDesktop={isDesktop}
                        />

                        {selectedGame && (
                            <MatchupGameDetails
                                selectedGame={selectedGame}
                                selectedDetails={selectedDetails}
                                loading={
                                    loadingGameId === selectedGameId &&
                                    !selectedDetails
                                }
                                opponentName={resolvedOpponentName}
                                activeTab={activeTab}
                                onTabChange={setActiveTab}
                                onClose={onClose}
                            />
                        )}
                    </>
                )}
            </Stack>
        </DrawerContainer>
    );
}
