import {
    ActionIcon,
    Box,
    Button,
    Card,
    Flex,
    Group,
    Text,
    Tooltip,
    useComputedColorScheme,
} from "@mantine/core";
import { useClipboard } from "@mantine/hooks";

import {
    IconMapPin,
    IconLocationFilled,
    IconCopy,
    IconCheck,
    IconX,
} from "@tabler/icons-react";
import { trackEvent } from "@/utils/analytics";
import { formatGameTime } from "@/utils/dateTime";
import ParkMap from "./ParkMap";

/**
 * Derive a concise event title for the location drawer header.
 *
 * @param {Object} [game] - Event/game record.
 * @returns {string|null}
 */
function getEventHeaderTitle(game) {
    if (!game) return null;
    if (game.eventType === "practice") return "Practice";
    if (game.eventType === "team_hangout") return "Team Hangout";
    if (game.opponent) return `vs ${game.opponent}`;
    return null;
}

/**
 * ParkDetailsDrawer Component
 * Displays a full-bleed interactive map of the park (when coordinates are available)
 * with an optional opponent/date header card, park details + location notes card,
 * inline copy action, and Navigate CTA.
 *
 * @param {Object} props - Component props.
 * @param {Object} props.park - Park document containing name, address, URI, and coordinates.
 * @param {Object} [props.game] - Event/game record for opponent, date/time, and location notes.
 * @param {Function} [props.onClose] - Callback to close the drawer via the inset close button.
 * @returns {React.ReactElement} The park details drawer content.
 */
export default function ParkDetailsDrawer({ park, game, onClose }) {
    const clipboard = useClipboard({ timeout: 500 });
    const colorScheme = useComputedColorScheme("light");
    const isDark = colorScheme === "dark";

    const hasCoordinates =
        typeof park?.latitude === "number" &&
        Number.isFinite(park.latitude) &&
        typeof park?.longitude === "number" &&
        Number.isFinite(park.longitude);

    const headerTitle = getEventHeaderTitle(game);
    const formattedGameTime = game?.gameDate
        ? formatGameTime(game.gameDate, game.timeZone)
        : null;
    const hasHeaderInfo = Boolean(headerTitle || formattedGameTime);

    const handleViewOnGoogleMaps = () => {
        trackEvent("view-park-on-google-maps", { parkId: park.$id });
    };

    const showFloatingCloseButton = onClose && hasCoordinates && !hasHeaderInfo;

    const closeButton = onClose ? (
        <ActionIcon
            onClick={onClose}
            aria-label="Close drawer"
            variant={showFloatingCloseButton ? "filled" : "subtle"}
            color={showFloatingCloseButton ? undefined : "gray"}
            radius="xl"
            size="lg"
            style={
                showFloatingCloseButton
                    ? {
                          position: "absolute",
                          top: 14,
                          right: 14,
                          zIndex: 10,
                          backgroundColor: isDark
                              ? "rgba(17, 24, 39, 0.78)"
                              : "rgba(255, 255, 255, 0.9)",
                          color: isDark ? "#f9fafb" : "#111827",
                          backdropFilter: "blur(6px)",
                          border: "1px solid var(--mantine-color-default-border)",
                      }
                    : { flexShrink: 0 }
            }
        >
            <IconX size={18} />
        </ActionIcon>
    ) : null;

    const detailsContent = (
        <>
            <Flex align="center" justify="space-between" gap="sm" mb="md">
                <Flex align="center" gap="sm" style={{ minWidth: 0 }}>
                    <div style={{ flexShrink: 0 }}>
                        <IconMapPin size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                        <Text size="md" fw={700}>
                            {park?.displayName}
                        </Text>
                        <Text size="xs" c="dimmed">
                            {park?.formattedAddress}
                        </Text>
                        {game?.locationNotes && (
                            <Text size="xs" c="blue" mt={2} fw={500}>
                                {game.locationNotes}
                            </Text>
                        )}
                    </div>
                </Flex>
                <Tooltip
                    label={clipboard.copied ? "Copied!" : "Copy address"}
                    withArrow
                >
                    <ActionIcon
                        onClick={() => clipboard.copy(park?.formattedAddress)}
                        aria-label={
                            clipboard.copied ? "Copied!" : "Copy address"
                        }
                        variant="subtle"
                        color={clipboard.copied ? "lime" : "gray"}
                        size="lg"
                        radius="md"
                        style={{ flexShrink: 0 }}
                    >
                        {clipboard.copied ? (
                            <IconCheck size={18} />
                        ) : (
                            <IconCopy size={18} />
                        )}
                    </ActionIcon>
                </Tooltip>
            </Flex>

            <Button
                variant="filled"
                component="a"
                href={park?.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
                radius="xl"
                fullWidth
                onClick={handleViewOnGoogleMaps}
            >
                <Group justify="center" gap="xs">
                    <IconLocationFilled size={16} />
                    <Text size="sm" fw={600}>
                        Navigate
                    </Text>
                </Group>
            </Button>
        </>
    );

    if (!hasCoordinates) {
        return (
            <Box p="xl">
                {(onClose || hasHeaderInfo) && (
                    <Group justify="space-between" align="flex-start" mb="md">
                        <div>
                            <Text fw={600} size="md">
                                {headerTitle || "Location Details"}
                            </Text>
                            {formattedGameTime && (
                                <Text size="xs" c="dimmed">
                                    {formattedGameTime}
                                </Text>
                            )}
                        </div>
                        {closeButton}
                    </Group>
                )}
                {detailsContent}
            </Box>
        );
    }

    return (
        <Box pos="relative" w="100%" h="100%" style={{ flex: 1 }}>
            <ParkMap
                latitude={park.latitude}
                longitude={park.longitude}
                displayName={park.displayName}
                height="100%"
            />

            {hasHeaderInfo ? (
                <Card
                    py="xs"
                    px="lg"
                    radius={9999}
                    shadow="md"
                    withBorder
                    style={{
                        position: "absolute",
                        top: 16,
                        left: 16,
                        right: 16,
                        zIndex: 10,
                    }}
                >
                    <Flex align="center" justify="space-between" gap="sm">
                        <div style={{ minWidth: 0 }}>
                            {headerTitle && (
                                <Text size="sm" fw={700} truncate>
                                    {headerTitle}
                                </Text>
                            )}
                            {formattedGameTime && (
                                <Text size="xs" c="dimmed" truncate>
                                    {formattedGameTime}
                                </Text>
                            )}
                        </div>
                        {closeButton}
                    </Flex>
                </Card>
            ) : (
                closeButton
            )}

            <Card
                p="md"
                radius="xl"
                shadow="lg"
                withBorder
                style={{
                    position: "absolute",
                    bottom: 16,
                    left: 16,
                    right: 16,
                    zIndex: 10,
                }}
            >
                {detailsContent}
            </Card>
        </Box>
    );
}
