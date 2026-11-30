import { Badge, Card, Group, Stack, Text, UnstyledButton } from "@mantine/core";
import { Carousel } from "@mantine/carousel";
import { formatForViewerDate } from "@/utils/dateTime";
import classes from "./MatchupHistoryDrawer.module.css";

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
 * Horizontal carousel of dynamic-width vertical past game cards.
 *
 * @param {Object} props
 * @param {Array<Object>} props.games - Historical games vs this opponent.
 * @param {string|null} props.selectedGameId - Currently selected game ID.
 * @param {Function} props.onSelectGame - Callback when a meeting card is clicked.
 * @param {boolean} props.isDesktop - Desktop breakpoint flag for carousel controls.
 * @returns {JSX.Element}
 */
export default function PastMeetingsCarousel({
    games,
    selectedGameId,
    onSelectGame,
    isDesktop,
}) {
    return (
        <Stack gap="sm" mt="xs">
            <Group justify="space-between" align="center">
                <Text className={classes.sectionLabel}>Past Meetings</Text>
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
                    const hasHomeAway = typeof g.isHomeGame === "boolean";

                    return (
                        <Carousel.Slide key={g.$id}>
                            <UnstyledButton
                                onClick={() => onSelectGame(g.$id)}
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
                                                style={{ whiteSpace: "nowrap" }}
                                            >
                                                {formattedDate}
                                            </Text>
                                            {g.seasonName && (
                                                <Text
                                                    size="xs"
                                                    c="dimmed"
                                                    lineClamp={1}
                                                >
                                                    {g.seasonName}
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
                                                color={badgeMeta.color}
                                                fullWidth
                                            >
                                                {badgeMeta.label}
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
    );
}
