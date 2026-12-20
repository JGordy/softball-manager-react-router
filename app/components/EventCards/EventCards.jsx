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
    UnstyledButton,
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

import useHydrated from "@/hooks/useHydrated";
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
 * Uses UTC prior to hydration so SSR and initial client render match.
 * @param {string} dateIso - ISO date string
 * @param {string} [zone] - Optional timezone
 * @param {boolean} [isMounted=true] - Whether component has hydrated on client
 * @returns {{ shortDate: string, formattedDate: string, medDate: string, shortTime: string, daysUntil: number, isLive: boolean }}
 */
export function parseGameDateTime(dateIso, zone, isMounted = true) {
    const targetZone = zone || (isMounted ? undefined : "UTC");
    const dt = DateTime.fromISO(dateIso, { zone: "utc" }).setZone(targetZone);
    const now = DateTime.local().setZone(targetZone);

    if (!dt.isValid) {
        return {
            shortDate: "",
            formattedDate: "",
            medDate: "",
            shortTime: "",
            daysUntil: 0,
            isLive: false,
        };
    }

    const daysUntil = Math.ceil(
        (dt.startOf("day").toMillis() - now.startOf("day").toMillis()) /
            (1000 * 3600 * 24),
    );

    const dayStatus = getGameDayStatus(dateIso, true);
    const isLive = dayStatus === "in progress";

    return {
        shortDate: dt.toFormat("M/d"),
        formattedDate: dt.toFormat("EEE, MMM d"),
        medDate: dt.toLocaleString(DateTime.DATE_MED),
        shortTime: dt.toLocaleString(DateTime.TIME_SIMPLE),
        daysUntil,
        isLive,
    };
}

/**
 * Computes shared card action styling and team color props.
 * @param {Object} params
 * @param {Object} params.game - Game document
 * @param {Object} [params.activeTeam] - Active team object
 * @param {boolean} params.showTeamColor - Whether to tint date badge with team color
 * @param {boolean} params.softActions - Whether to use light variant action pills
 * @returns {{ teamColor: string|null, actionVariant: string, pillClassName: string, circleClassName: string }}
 */
function getCardStyleProps({ game, activeTeam, showTeamColor, softActions }) {
    const teamColor = showTeamColor
        ? game.primaryColor || activeTeam?.primaryColor || null
        : null;
    const actionVariant = softActions ? "light" : "filled";
    const pillClassName = softActions
        ? `${classes.actionPill} ${classes.softActionPill}`
        : classes.actionPill;
    const circleClassName = softActions
        ? `${classes.actionCircle} ${classes.softActionCircle}`
        : classes.actionCircle;

    return { teamColor, actionVariant, pillClassName, circleClassName };
}

/**
 * Shared card layout shell for upcoming, past, and profile stats event cards.
 * @param {Object} params
 * @param {string} [params.gameId] - Event document ID for Link navigation
 * @param {string} params.matchupTitle - Standardized matchup title
 * @param {() => void} [params.onClick] - Optional click handler (renders button overlay instead of Link)
 * @param {string} [params.overlayLabel] - Accessible label for the overlay link/button
 * @param {JSX.Element} params.headerLeft - Left header badge
 * @param {JSX.Element|null} params.headerRight - Right header badge
 * @param {JSX.Element|null} params.actions - Floating bottom-right action bar content
 * @returns {JSX.Element}
 */
export function EventCardShell({
    gameId,
    matchupTitle,
    onClick,
    overlayLabel,
    headerLeft,
    headerRight,
    actions,
}) {
    const label = overlayLabel || `View details for ${matchupTitle}`;
    const hasButtonOverlay = typeof onClick === "function";

    return (
        <Card
            radius={28}
            p="lg"
            pb={actions ? 32 : "lg"}
            mb={actions ? 28 : "md"}
            withBorder
            className={classes.eventCard}
            style={{
                overflow: "visible",
                cursor: hasButtonOverlay || gameId ? "pointer" : "default",
            }}
        >
            {hasButtonOverlay ? (
                <UnstyledButton
                    type="button"
                    onClick={onClick}
                    className={classes.cardOverlayLink}
                    aria-label={label}
                />
            ) : (
                gameId && (
                    <Link
                        to={`/events/${gameId}`}
                        className={classes.cardOverlayLink}
                        aria-label={label}
                    />
                )
            )}

            <Group
                justify="space-between"
                align="center"
                className={classes.cardContent}
            >
                {headerLeft}
                {headerRight}
            </Group>

            <Box mt={4} mb={6} className={classes.cardContent}>
                <Text fw={700} size="md" lineClamp={1}>
                    {matchupTitle}
                </Text>
            </Box>

            {actions && (
                <Group
                    className={classes.actionBar}
                    pos="absolute"
                    bottom={-18}
                    right={16}
                    gap={8}
                    style={{ zIndex: 10 }}
                >
                    {actions}
                </Group>
            )}
        </Card>
    );
}

/**
 * Renders a date/time pill with optional team color tinting.
 * @param {Object} params
 * @param {string} params.label - Formatted date/time text
 * @param {string|null} [params.teamColor] - Optional team branding color
 * @returns {JSX.Element}
 */
export function DateTimeBadge({ label, teamColor }) {
    return (
        <Badge
            variant={teamColor ? "filled" : "default"}
            color={teamColor || undefined}
            autoContrast={!!teamColor}
            radius="xl"
            size="md"
            fw={700}
            leftSection={<IconCalendar size={13} stroke={2} />}
        >
            {label}
        </Badge>
    );
}

const RSVP_CONFIG = {
    accepted: {
        label: "Attending",
        color: "lime",
        Icon: IconCheck,
        tooltip: "Attending (Tap to update)",
    },
    declined: {
        label: "Not Attending",
        color: "red",
        Icon: IconX,
        tooltip: "Not Attending (Tap to update)",
    },
    tentative: {
        label: "Maybe",
        color: "orange",
        Icon: IconHelpTriangleFilled,
        tooltip: "Maybe (Tap to update)",
    },
    default: {
        label: "RSVP",
        color: "lime",
        Icon: IconCheck,
        tooltip: "RSVP for Game",
    },
};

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
    const isMounted = useHydrated();
    if (!game) return null;

    const gameId = game.$id || game.id;
    const { formattedDate, shortTime, daysUntil, isLive } = parseGameDateTime(
        game.gameDate,
        game.timeZone,
        isMounted,
    );

    const isPractice = game.eventType === "practice";
    const matchupTitle = getMatchupTitle(game, activeTeam);

    let countdownText = `${daysUntil} DAYS AWAY!`;
    if (isLive) {
        countdownText = "IN PROGRESS";
    } else if (daysUntil === 0) {
        countdownText = "TODAY!";
    } else if (daysUntil === 1) {
        countdownText = "1 DAY AWAY!";
    }

    const hasLineup =
        typeof game.hasLineup === "boolean"
            ? game.hasLineup
            : !!(
                  game.playerChart &&
                  game.playerChart !== "null" &&
                  game.playerChart !== "[]"
              );
    const isManager = !!activeTeam?.isManager;
    const { teamColor, actionVariant, pillClassName, circleClassName } =
        getCardStyleProps({ game, activeTeam, showTeamColor, softActions });

    const rsvp = RSVP_CONFIG[attendanceStatus] || RSVP_CONFIG.default;
    const RsvpIcon = rsvp.Icon;

    const handleOpenMap = (e) => {
        e.preventDefault();
        const query = game.location || "softball field";
        window.open(
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
            "_blank",
            "noopener,noreferrer",
        );
    };

    const hasActions =
        !isPractice &&
        (showPrimaryActions || typeof onRsvpClick === "function");

    const actions = hasActions ? (
        <>
            {showPrimaryActions && isManager && (
                <Button
                    component={Link}
                    to={
                        isLive
                            ? `/events/${gameId}/gameday`
                            : `/events/${gameId}/lineup`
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
                    to={`/events/${gameId}`}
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

            {typeof onRsvpClick === "function" && (
                <Tooltip label={rsvp.tooltip} withArrow>
                    <Button
                        component="button"
                        type="button"
                        onClick={onRsvpClick}
                        variant={actionVariant}
                        color={rsvp.color}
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
                        aria-label={rsvp.label}
                    >
                        {rsvp.label}
                    </Button>
                </Tooltip>
            )}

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
        </>
    ) : null;

    return (
        <EventCardShell
            gameId={gameId}
            matchupTitle={matchupTitle}
            headerLeft={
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
            }
            headerRight={
                <DateTimeBadge
                    label={`${formattedDate} • ${shortTime}`}
                    teamColor={teamColor}
                />
            }
            actions={actions}
        />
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
    const isMounted = useHydrated();
    if (!game) return null;

    const gameId = game.$id || game.id;
    const { formattedDate, shortTime } = parseGameDateTime(
        game.gameDate,
        game.timeZone,
        isMounted,
    );

    const isPractice = game.eventType === "practice";
    const matchupTitle = getMatchupTitle(game, activeTeam);
    const { teamColor, actionVariant, pillClassName, circleClassName } =
        getCardStyleProps({ game, activeTeam, showTeamColor, softActions });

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
        const shareUrl = `${window.location.origin}/events/${gameId}`;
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

    const actions = !isPractice ? (
        <>
            <Button
                component={Link}
                to={`/events/${gameId}/gameday`}
                variant={actionVariant}
                color="lime"
                radius="xl"
                size="xs"
                fw={900}
                className={pillClassName}
            >
                Recap
            </Button>

            <Tooltip label="See Awards" withArrow>
                <ActionIcon
                    component={Link}
                    to={`/events/${gameId}?open=awards`}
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
        </>
    ) : null;

    return (
        <EventCardShell
            gameId={gameId}
            matchupTitle={matchupTitle}
            headerLeft={
                <DateTimeBadge
                    label={`${formattedDate} • ${shortTime}`}
                    teamColor={teamColor}
                />
            }
            headerRight={
                !isPractice ? (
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
                ) : null
            }
            actions={actions}
        />
    );
}
