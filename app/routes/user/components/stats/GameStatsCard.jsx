import {
    ActionIcon,
    Badge,
    Box,
    Card,
    Group,
    Text,
    Tooltip,
    UnstyledButton,
} from "@mantine/core";
import { IconCalendar, IconChartBar } from "@tabler/icons-react";
import { DateTime } from "luxon";

import { calculatePlayerStats } from "@/utils/stats";
import cardClasses from "@/components/EventCards/EventCards.module.css";

/**
 * GameStatsCard - Profile page game stats card styled to match unified EventCards.
 *
 * @param {Object} props
 * @param {Object} props.game - Game document with nested team metadata
 * @param {Array} [props.logs=[]] - Game log entries for this game
 * @param {() => void} [props.onClick] - Callback to open the game stats detail drawer
 * @param {string} props.userId - Player user ID
 * @returns {JSX.Element}
 */
export default function GameStatsCard({ game, logs = [], onClick, userId }) {
    const stats = calculatePlayerStats(logs, userId);
    const date = DateTime.fromISO(game.gameDate).toLocaleString(
        DateTime.DATE_MED,
    );

    const relevantHits = [];
    if (stats.details["2B"] > 0) relevantHits.push("2B");
    if (stats.details["3B"] > 0) relevantHits.push("3B");
    if (stats.details.HR > 0) relevantHits.push("HR");

    const extrasText =
        relevantHits.length > 0 ? `[${relevantHits.join(", ")}]` : "";

    const teamName = game.team?.displayName || game.team?.name || "Team";
    const teamColor = game.team?.primaryColor || null;
    const matchupTitle = `${teamName} ${game.isHomeGame === false ? "@" : "vs"} ${game.opponent || "Opponent"}`;

    return (
        <Card
            radius={28}
            p="lg"
            pb={32}
            mb={28}
            withBorder
            className={cardClasses.eventCard}
            style={{ overflow: "visible" }}
        >
            <UnstyledButton
                type="button"
                onClick={onClick}
                className={cardClasses.cardOverlayLink}
                aria-label={`View stats for ${matchupTitle}`}
            />

            {/* Header: Team-colored Date pill and Hits/AB summary */}
            <Group
                justify="space-between"
                align="center"
                className={cardClasses.cardContent}
            >
                <Badge
                    variant={teamColor ? "filled" : "default"}
                    color={teamColor || undefined}
                    autoContrast={!!teamColor}
                    radius="xl"
                    size="md"
                    fw={700}
                    leftSection={<IconCalendar size={13} stroke={2} />}
                >
                    {date}
                </Badge>

                <Group gap={6}>
                    {extrasText && (
                        <Text size="sm" fw={600} c="dimmed">
                            {extrasText}
                        </Text>
                    )}
                    <Badge variant="default" radius="xl" size="md" fw={800}>
                        {stats.hits}/{stats.ab}
                    </Badge>
                </Group>
            </Group>

            {/* Matchup row */}
            <Box mt={4} mb={6} className={cardClasses.cardContent}>
                <Text fw={700} size="md" lineClamp={1}>
                    {matchupTitle}
                </Text>
            </Box>

            {/* Floating bottom-right Runs / RBI badges + Details drawer trigger */}
            <Group
                className={cardClasses.actionBar}
                pos="absolute"
                bottom={-18}
                right={16}
                gap={8}
                style={{ zIndex: 10 }}
            >
                {stats.runs > 0 && (
                    <Badge
                        variant="light"
                        color="blue"
                        size="md"
                        radius="xl"
                        fw={800}
                        className={`${cardClasses.actionPill} ${cardClasses.softBadgePill}`}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            pointerEvents: "none",
                        }}
                    >
                        {stats.runs} {stats.runs === 1 ? "Run" : "Runs"}
                    </Badge>
                )}
                {stats.rbi > 0 && (
                    <Badge
                        variant="filled"
                        color="blue"
                        size="md"
                        radius="xl"
                        fw={800}
                        className={cardClasses.actionPill}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            pointerEvents: "none",
                        }}
                    >
                        {stats.rbi} RBI
                    </Badge>
                )}

                <Tooltip label="View Game Stats" withArrow>
                    <ActionIcon
                        type="button"
                        onClick={onClick}
                        variant="light"
                        color="lime"
                        radius="xl"
                        size={36}
                        className={`${cardClasses.actionCircle} ${cardClasses.softActionCircle}`}
                        aria-label={`Open stats details for ${matchupTitle}`}
                    >
                        <IconChartBar size={17} stroke={2.5} />
                    </ActionIcon>
                </Tooltip>
            </Group>
        </Card>
    );
}
