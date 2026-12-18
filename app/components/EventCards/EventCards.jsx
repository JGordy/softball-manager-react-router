import { Link } from "react-router";
import {
    ActionIcon,
    Badge,
    Box,
    Button,
    Card,
    Group,
    Text,
    Tooltip,
    VisuallyHidden,
} from "@mantine/core";
import { showNotification } from "@/utils/showNotification";
import {
    IconCalendar,
    IconCheck,
    IconHelpTriangleFilled,
    IconMapPin,
    IconShare,
    IconTrophy,
    IconX,
} from "@tabler/icons-react";
import { DateTime } from "luxon";

import { getGameDayStatus } from "@/utils/dateTime";
import classes from "./EventCards.module.css";

/**
 * Computes a standardized matchup title for games and practices.
 * @param {Object} game - Game/event object
 * @param {Object} [activeTeam] - Current active team
 * @returns {string}
 */
function getMatchupTitle(game, activeTeam) {
    const isPractice = game.eventType === "practice";
    const opponentName = game.opponent || "Opponent";
    const teamName = game.teamName || activeTeam?.name || "Sliders";
    return isPractice
        ? `${teamName} Practice`
        : `${teamName} ${game.isHomeGame ? "vs" : "@"} ${opponentName}`;
}

/**
 * Format game date and time safely with timezone support.
 * @param {string} dateIso - ISO date string
 * @param {string} [zone] - Optional timezone
 * @returns {{ shortDate: string, formattedDate: string, shortTime: string, daysUntil: number, isLive: boolean }}
 */
function parseGameDateTime(dateIso, zone) {
    const dt = DateTime.fromISO(dateIso, { zone: "utc" }).setZone(
        zone || undefined,
    );
    const now = DateTime.local().setZone(zone || undefined);

    const daysUntil = Math.ceil(
        (dt.startOf("day").toMillis() - now.startOf("day").toMillis()) /
            (1000 * 3600 * 24),
    );

    const dayStatus = getGameDayStatus(dateIso, true);
    const isLive = dayStatus === "in progress";

    return {
        shortDate: dt.isValid ? dt.toFormat("M/d") : "",
        formattedDate: dt.isValid ? dt.toFormat("EEE, MMM d") : "",
        shortTime: dt.isValid ? dt.toLocaleString(DateTime.TIME_SIMPLE) : "",
        daysUntil,
        isLive,
    };
}

/**
 * UpcomingEventCard - Upcoming game card with attached lime pill and circular action bubbles.
 *
 * @param {Object} props
 * @param {Object} props.game - Upcoming game object
 * @param {Object} [props.activeTeam] - Current team
 * @param {() => void} [props.onRsvpClick] - Optional callback to open RSVP drawer
 * @param {string} [props.attendanceStatus] - Current user's RSVP status ('accepted' | 'declined' | 'tentative')
 * @param {boolean} [props.showPrimaryActions=true] - Whether to show lineup/details CTA and venue map pin
 * @param {boolean} [props.showTeamColor=false] - Whether to tint the date badge with the team's primaryColor
 * @param {boolean} [props.softActions=false] - Whether to render softer light-variant action badges
 * @returns {JSX.Element}
 */
export function UpcomingEventCard({
    game,
    activeTeam,
    onRsvpClick,
    attendanceStatus,
    showPrimaryActions = true,
    showTeamColor = false,
    softActions = false,
}) {
    if (!game) return null;

    const { formattedDate, shortTime, daysUntil, isLive } = parseGameDateTime(
        game.gameDate,
        game.timeZone,
    );

    const isPractice = game.eventType === "practice";
    const matchupTitle = getMatchupTitle(game, activeTeam);

    // Compute countdown text
    let countdownText = `${daysUntil} DAYS AWAY!`;
    if (isLive) {
        countdownText = "IN PROGRESS";
    } else if (daysUntil === 0) {
        countdownText = "TODAY!";
    } else if (daysUntil === 1) {
        countdownText = "1 DAY AWAY!";
    }

    const hasLineup = !!game.hasLineup;
    const isManager = !!activeTeam?.isManager;
    const teamColor = showTeamColor
        ? game.primaryColor || activeTeam?.primaryColor
        : null;
    const actionVariant = softActions ? "light" : "filled";
    const pillClassName = softActions
        ? `${classes.actionPill} ${classes.softActionPill}`
        : classes.actionPill;
    const circleClassName = softActions
        ? `${classes.actionCircle} ${classes.softActionCircle}`
        : classes.actionCircle;

    // RSVP button configuration based on user's current attendance status
    let rsvpLabel = "RSVP";
    let rsvpColor = "lime";
    let RsvpIcon = IconCheck;
    let rsvpTooltip = "RSVP for Game";

    if (attendanceStatus === "accepted") {
        rsvpLabel = "Attending";
        rsvpColor = "lime";
        RsvpIcon = IconCheck;
        rsvpTooltip = "Attending (Tap to update)";
    } else if (attendanceStatus === "declined") {
        rsvpLabel = "Not Attending";
        rsvpColor = "red";
        RsvpIcon = IconX;
        rsvpTooltip = "Not Attending (Tap to update)";
    } else if (attendanceStatus === "tentative") {
        rsvpLabel = "Maybe";
        rsvpColor = "orange";
        RsvpIcon = IconHelpTriangleFilled;
        rsvpTooltip = "Maybe (Tap to update)";
    }

    const handleOpenMap = (e) => {
        e.preventDefault();
        const query = game.location || "softball field";
        window.open(
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
            "_blank",
            "noopener,noreferrer",
        );
    };

    return (
        <Card
            radius={28}
            p="lg"
            pb={32}
            mb={28}
            withBorder
            className={classes.eventCard}
            style={{ overflow: "visible" }}
        >
            {/* Card Overlay Link to event details */}
            <Link
                to={`/events/${game.$id}`}
                className={classes.cardOverlayLink}
                aria-label={`View details for ${matchupTitle}`}
            />

            {/* Header: Countdown pill and Date & Time Glass Pill */}
            <Group
                justify="space-between"
                align="center"
                className={classes.cardContent}
            >
                <Badge
                    variant={isLive ? "light" : "default"}
                    color={isLive ? "lime" : undefined}
                    radius="xl"
                    size="md"
                    fw={800}
                    tt="uppercase"
                >
                    {countdownText}
                </Badge>
                <Badge
                    variant={teamColor ? "filled" : "default"}
                    color={teamColor || undefined}
                    autoContrast={!!teamColor}
                    radius="xl"
                    size="md"
                    fw={700}
                    leftSection={<IconCalendar size={13} stroke={2} />}
                >
                    {formattedDate} • {shortTime}
                </Badge>
            </Group>

            {/* Matchup row */}
            <Box mt={4} mb={6} className={classes.cardContent}>
                <Text fw={700} size="md" lineClamp={1}>
                    {matchupTitle}
                </Text>
            </Box>

            {/* Attached Action Bar */}
            {!isPractice && (
                <Group
                    className={classes.actionBar}
                    pos="absolute"
                    bottom={-18}
                    right={16}
                    gap={8}
                    style={{ zIndex: 10 }}
                >
                    {/* Primary CTA */}
                    {showPrimaryActions && isManager && (
                        <Button
                            component={Link}
                            to={
                                isLive
                                    ? `/events/${game.$id}/gameday`
                                    : `/events/${game.$id}/lineup`
                            }
                            variant={actionVariant}
                            color={isLive ? "blue" : "lime"}
                            radius="xl"
                            size="xs"
                            fw={900}
                            tt="uppercase"
                            className={pillClassName}
                        >
                            {isLive
                                ? "Go Live"
                                : hasLineup
                                  ? "Edit Lineup"
                                  : "Create Lineup"}
                        </Button>
                    )}

                    {showPrimaryActions && !isManager && (
                        <Button
                            component={Link}
                            to={`/events/${game.$id}`}
                            variant={actionVariant}
                            color="lime"
                            radius="xl"
                            size="xs"
                            fw={900}
                            className={pillClassName}
                        >
                            View Details
                        </Button>
                    )}

                    {/* Bubble 1: RSVP Button */}
                    <Tooltip label={rsvpTooltip} withArrow>
                        <Button
                            component="button"
                            type="button"
                            onClick={onRsvpClick}
                            variant={actionVariant}
                            color={rsvpColor}
                            radius="xl"
                            size="xs"
                            fw={900}
                            leftSection={
                                <RsvpIcon
                                    size={15}
                                    stroke={3}
                                    style={{ marginRight: 2 }}
                                />
                            }
                            className={pillClassName}
                            aria-label={rsvpLabel}
                        >
                            {rsvpLabel}
                        </Button>
                    </Tooltip>

                    {/* Bubble 2: Map Pin Button */}
                    {showPrimaryActions && (
                        <Tooltip label="Open Venue Map" withArrow>
                            <ActionIcon
                                type="button"
                                onClick={handleOpenMap}
                                variant={actionVariant}
                                color="lime"
                                radius="xl"
                                size={36}
                                className={circleClassName}
                                aria-label="Venue location"
                            >
                                <IconMapPin size={17} stroke={2.5} />
                            </ActionIcon>
                        </Tooltip>
                    )}
                </Group>
            )}
        </Card>
    );
}

/**
 * MostRecentGameCard - Past game card with attached Recap pill and Awards/Share bubbles.
 *
 * @param {Object} props
 * @param {Object} props.game - Past game object
 * @param {Object} [props.activeTeam] - Current team
 * @param {boolean} [props.showTeamColor=false] - Whether to tint the date badge with the team's primaryColor
 * @param {boolean} [props.softActions=false] - Whether to render softer light-variant action badges
 * @returns {JSX.Element}
 */
export function MostRecentGameCard({
    game,
    activeTeam,
    showTeamColor = false,
    softActions = false,
}) {
    if (!game) return null;

    const { formattedDate, shortTime } = parseGameDateTime(
        game.gameDate,
        game.timeZone,
    );

    const isPractice = game.eventType === "practice";
    const matchupTitle = getMatchupTitle(game, activeTeam);
    const teamColor = showTeamColor
        ? game.primaryColor || activeTeam?.primaryColor
        : null;
    const actionVariant = softActions ? "light" : "filled";
    const pillClassName = softActions
        ? `${classes.actionPill} ${classes.softActionPill}`
        : classes.actionPill;
    const circleClassName = softActions
        ? `${classes.actionCircle} ${classes.softActionCircle}`
        : classes.actionCircle;

    // Game result tag
    let resultColor = "gray";
    let resultText = "COMPLETED";

    if (game.result === "won") {
        resultColor = "lime";
        resultText = `WON ${game.score ?? ""}-${game.opponentScore ?? ""}`;
    } else if (game.result === "lost") {
        resultColor = "red";
        resultText = `LOST ${game.score ?? ""}-${game.opponentScore ?? ""}`;
    } else if (game.result === "tied") {
        resultColor = "gray";
        resultText = `TIED ${game.score ?? ""}-${game.opponentScore ?? ""}`;
    }

    const handleShare = (e) => {
        e.preventDefault();
        const shareUrl = `${window.location.origin}/events/${game.$id}`;
        if (navigator.share) {
            navigator
                .share({
                    title: matchupTitle,
                    text: `Game Result: ${resultText} - ${matchupTitle}`,
                    url: shareUrl,
                })
                .catch(() => {});
        } else {
            navigator.clipboard
                ?.writeText(shareUrl)
                .then(() => {
                    showNotification({
                        variant: "success",
                        title: "Result Copied",
                        message: "Match result link copied to clipboard!",
                    });
                })
                .catch((error) => {
                    console.error("Failed to copy result link:", error);
                    showNotification({
                        variant: "error",
                        message: "Failed to copy result link.",
                    });
                });
        }
    };

    return (
        <Card
            radius={28}
            p="lg"
            pb={32}
            mb={28}
            withBorder
            className={classes.eventCard}
            style={{ overflow: "visible" }}
        >
            {/* Card Overlay Link to event details */}
            <Link
                to={`/events/${game.$id}`}
                className={classes.cardOverlayLink}
                aria-label={`View details for ${matchupTitle}`}
            />

            {/* Header: Date & Time Glass Pill and Result Tag */}
            <Group
                justify="space-between"
                align="center"
                className={classes.cardContent}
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
                    {formattedDate} • {shortTime}
                </Badge>

                {!isPractice && (
                    <Badge
                        variant="light"
                        color={resultColor}
                        radius="xl"
                        size="md"
                        fw={800}
                        tt="uppercase"
                    >
                        {resultText}
                    </Badge>
                )}
            </Group>

            {/* Matchup row */}
            <Box mt={4} mb={6} className={classes.cardContent}>
                <Text fw={700} size="md" lineClamp={1}>
                    {matchupTitle}
                </Text>
            </Box>

            {/* Attached Action Bar */}
            {!isPractice && (
                <Group
                    className={classes.actionBar}
                    pos="absolute"
                    bottom={-18}
                    right={16}
                    gap={8}
                    style={{ zIndex: 10 }}
                >
                    {/* Primary CTA: Recap */}
                    <Button
                        component={Link}
                        to={`/events/${game.$id}/gameday`}
                        variant={actionVariant}
                        color="lime"
                        radius="xl"
                        size="xs"
                        fw={900}
                        className={pillClassName}
                    >
                        Recap
                    </Button>

                    {/* Bubble 1: Trophy / Awards button */}
                    <Tooltip label="See Awards" withArrow>
                        <ActionIcon
                            component={Link}
                            to={`/events/${game.$id}?open=awards`}
                            variant={actionVariant}
                            color="lime"
                            radius="xl"
                            size={36}
                            className={circleClassName}
                            aria-label="See Awards"
                        >
                            <VisuallyHidden>See Awards</VisuallyHidden>
                            <IconTrophy size={17} stroke={2.5} />
                        </ActionIcon>
                    </Tooltip>

                    {/* Bubble 2: Share button */}
                    <Tooltip label="Share Result" withArrow>
                        <ActionIcon
                            type="button"
                            onClick={handleShare}
                            variant={actionVariant}
                            color="lime"
                            radius="xl"
                            size={36}
                            className={circleClassName}
                            aria-label="Share match result"
                        >
                            <IconShare size={17} stroke={2.5} />
                        </ActionIcon>
                    </Tooltip>
                </Group>
            )}
        </Card>
    );
}
