import { ActionIcon, Badge, Group, Text } from "@mantine/core";
import { IconChartBar } from "@tabler/icons-react";

import {
    EventCardShell,
    DateTimeBadge,
    parseGameDateTime,
} from "@/components/EventCards";
import cardClasses from "@/components/EventCards/EventCards.module.css";
import useHydrated from "@/hooks/useHydrated";
import { calculatePlayerStats } from "@/utils/stats";

/**
 * GameStatsCard - Profile page game stats card styled to match unified EventCards.
 *
 * @param {Object} props
 * @param {Object} props.game - Game document with nested team metadata
 * @param {Array} [props.logs=[]] - Game log entries for this game
 * @param {() => void} [props.onClick] - Callback to open the game stats detail drawer
 * @param {string} props.userId - Player user ID
 * @returns {JSX.Element|null}
 */
export default function GameStatsCard({ game, logs = [], onClick, userId }) {
    const isMounted = useHydrated();
    if (!game) return null;

    const stats = calculatePlayerStats(logs, userId);
    const { medDate } = parseGameDateTime(
        game.gameDate,
        game.timeZone,
        isMounted,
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
    const hasClickHandler = typeof onClick === "function";

    const hasFloatingItems = stats.runs > 0 || stats.rbi > 0 || hasClickHandler;

    const actions = hasFloatingItems ? (
        <>
            {stats.runs > 0 && (
                <Badge
                    variant="light"
                    color="blue"
                    size="md"
                    h={36}
                    px="md"
                    radius="xl"
                    fw={800}
                    className={`${cardClasses.actionPill} ${cardClasses.softBadgePill}`}
                >
                    {stats.runs} {stats.runs === 1 ? "Run" : "Runs"}
                </Badge>
            )}
            {stats.rbi > 0 && (
                <Badge
                    variant="filled"
                    color="blue"
                    size="md"
                    h={36}
                    px="md"
                    radius="xl"
                    fw={800}
                    className={cardClasses.actionPill}
                >
                    {stats.rbi} RBI
                </Badge>
            )}
            {hasClickHandler && (
                <ActionIcon
                    component="span"
                    tabIndex={-1}
                    aria-hidden="true"
                    variant="light"
                    color="lime"
                    radius="xl"
                    size={36}
                    className={`${cardClasses.actionCircle} ${cardClasses.softActionCircle}`}
                >
                    <IconChartBar size={17} stroke={2.5} />
                </ActionIcon>
            )}
        </>
    ) : null;

    return (
        <EventCardShell
            matchupTitle={matchupTitle}
            onClick={onClick}
            overlayLabel={`View stats for ${matchupTitle}`}
            headerLeft={
                medDate ? (
                    <DateTimeBadge label={medDate} teamColor={teamColor} />
                ) : (
                    <span />
                )
            }
            headerRight={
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
            }
            actions={actions}
        />
    );
}
