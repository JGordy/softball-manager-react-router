import { Badge, Box, Group, SimpleGrid, Stack, Text } from "@mantine/core";
import { IconTrophy } from "@tabler/icons-react";
import classes from "./MatchupHistoryDrawer.module.css";

const SLASH_METRICS = [
    { key: "AVG", colorVar: "var(--metric-avg-color)" },
    { key: "OBP", colorVar: "var(--metric-obp-color)" },
    { key: "SLG", colorVar: "var(--metric-slg-color)" },
    { key: "OPS", colorVar: "var(--metric-ops-color)" },
];

/**
 * Unboxed Velocity Dark header block summarizing the all-time head-to-head record,
 * streak, R/G, RA/G, average run differential, and series batting slash line.
 *
 * @param {Object} props
 * @param {Object|null} props.summary - Head-to-head series summary.
 * @param {number} props.totalGames - Total past meetings count.
 * @returns {JSX.Element}
 */
export default function MatchupSeriesSummary({ summary, totalGames }) {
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
    const gameCount = summary?.totalGames ?? totalGames;

    return (
        <Stack gap="lg" data-testid="matchup-series-summary">
            <Stack gap={6} align="center">
                <Group gap={6}>
                    <IconTrophy size={14} color="var(--mantine-color-lime-5)" />
                    <Text className={classes.sectionLabel}>
                        All-Time Series · {gameCount}{" "}
                        {gameCount === 1 ? "Game" : "Games"}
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
                    <Text className={classes.statLabel}>R/G</Text>
                    <Text className={classes.statValue}>
                        {summary?.avgRunsFor ?? 0}
                    </Text>
                </Box>
                <Box className={classes.statTile}>
                    <Text className={classes.statLabel}>RA/G</Text>
                    <Text className={classes.statValue}>
                        {summary?.avgRunsAgainst ?? 0}
                    </Text>
                </Box>
                <Box className={classes.statTile}>
                    <Text className={classes.statLabel}>AVG DIFF</Text>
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
                            Our Batting · {batting.H}-{batting.AB}
                            {batting.HR > 0 ? ` · ${batting.HR} HR` : ""}
                            {batting.BB > 0 ? ` · ${batting.BB} BB` : ""}
                        </Text>
                        <Text size="xs" c="dimmed">
                            {batting.loggedGames}{" "}
                            {batting.loggedGames === 1
                                ? "logged game"
                                : "logged games"}
                        </Text>
                    </Group>

                    <SimpleGrid cols={4} spacing="xs">
                        {SLASH_METRICS.map(({ key, colorVar }) => (
                            <Stack key={key} gap={2} align="center">
                                <Text className={classes.statLabel}>{key}</Text>
                                <Text
                                    className={classes.battingValue}
                                    style={{ color: colorVar }}
                                >
                                    {batting[key]}
                                </Text>
                            </Stack>
                        ))}
                    </SimpleGrid>
                </Stack>
            )}
        </Stack>
    );
}
