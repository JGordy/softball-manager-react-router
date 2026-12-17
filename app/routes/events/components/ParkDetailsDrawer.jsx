import {
    ActionIcon,
    Box,
    Button,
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
import { hasValidCoordinates } from "@/constants/maps";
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
 * Strip a trailing country suffix (e.g. ", USA") for cleaner display while
 * preserving the full address for clipboard copy.
 *
 * @param {string} [address] - Formatted address string.
 * @returns {string}
 */
function formatDisplayAddress(address) {
    if (!address) return "";
    return address.replace(/,\s*USA$/i, "");
}

/**
 * ParkDetailsDrawer Component
 * Displays a flush dark/light header with matchup/date info, a full-bleed
 * interactive map of the park (when coordinates are available), and a floating
 * concentric-radius address & Navigate CTA card.
 *
 * @param {Object} props - Component props.
 * @param {Object} props.park - Park document containing name, address, URI, and coordinates.
 * @param {Object} [props.game] - Event/game record for opponent, date/time, and location notes.
 * @param {Function} [props.onClose] - Callback to close the drawer via the close button.
 * @returns {React.ReactElement} The park details drawer content.
 */
export default function ParkDetailsDrawer({ park, game, onClose }) {
    const clipboard = useClipboard({ timeout: 500 });
    const colorScheme = useComputedColorScheme("light");
    const isDark = colorScheme === "dark";

    const hasCoordinates = hasValidCoordinates(park?.latitude, park?.longitude);

    const headerTitle = getEventHeaderTitle(game);
    const formattedGameTime = game?.gameDate
        ? formatGameTime(game.gameDate, game.timeZone)
        : null;
    const hasHeaderInfo = Boolean(headerTitle || formattedGameTime);
    const displayAddress = formatDisplayAddress(park?.formattedAddress);

    const handleViewOnGoogleMaps = () => {
        trackEvent("view-park-on-google-maps", { parkId: park.$id });
    };

    const showFloatingCloseButton = onClose && hasCoordinates && !hasHeaderInfo;

    const closeButton = onClose ? (
        <ActionIcon
            onClick={onClose}
            aria-label="Close drawer"
            variant="subtle"
            radius="xl"
            size={36}
            style={
                showFloatingCloseButton
                    ? {
                          position: "absolute",
                          top: 14,
                          right: 14,
                          zIndex: 10,
                          backgroundColor: isDark
                              ? "rgba(16, 23, 32, 0.85)"
                              : "rgba(255, 255, 255, 0.9)",
                          color: isDark ? "#f9fafb" : "#111827",
                          backdropFilter: "blur(8px)",
                      }
                    : {
                          flexShrink: 0,
                          backgroundColor: isDark
                              ? "rgba(255, 255, 255, 0.08)"
                              : "rgba(17, 24, 39, 0.06)",
                          color: isDark ? "#f9fafb" : "#111827",
                          borderRadius: "50%",
                      }
            }
        >
            <IconX size={18} />
        </ActionIcon>
    ) : null;

    const detailsContent = (
        <>
            <Flex align="center" justify="space-between" gap="sm" mb={12}>
                <Flex align="center" gap="sm" style={{ minWidth: 0 }}>
                    <Box
                        style={{
                            width: 36,
                            height: 36,
                            borderRadius: "50%",
                            backgroundColor: isDark
                                ? "rgba(255, 255, 255, 0.06)"
                                : "rgba(17, 24, 39, 0.06)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                        }}
                    >
                        <IconMapPin size={18} />
                    </Box>
                    <div style={{ minWidth: 0 }}>
                        <Text size="md" fw={700} lh={1.25}>
                            {park?.displayName}
                        </Text>
                        <Text size="xs" c="dimmed" mt={2}>
                            {displayAddress}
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
                        size={36}
                        radius={10}
                        style={{
                            flexShrink: 0,
                            backgroundColor: isDark
                                ? "rgba(255, 255, 255, 0.06)"
                                : "rgba(17, 24, 39, 0.06)",
                            border: isDark
                                ? "1px solid rgba(255, 255, 255, 0.08)"
                                : "1px solid rgba(17, 24, 39, 0.08)",
                        }}
                    >
                        {clipboard.copied ? (
                            <IconCheck size={17} />
                        ) : (
                            <IconCopy size={17} />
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
                radius={12}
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
                <Box
                    px="md"
                    py={14}
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        zIndex: 10,
                        backgroundColor: isDark
                            ? "rgba(16, 23, 32, 0.82)"
                            : "rgba(255, 255, 255, 0.86)",
                        backdropFilter: "blur(16px)",
                        WebkitBackdropFilter: "blur(16px)",
                        borderBottom: isDark
                            ? "1px solid rgba(255, 255, 255, 0.06)"
                            : "1px solid rgba(17, 24, 39, 0.08)",
                    }}
                >
                    <Flex align="center" justify="space-between" gap="sm">
                        <div style={{ minWidth: 0 }}>
                            {headerTitle && (
                                <Text size="md" fw={700} lh={1.25} truncate>
                                    {headerTitle}
                                </Text>
                            )}
                            {formattedGameTime && (
                                <Text size="xs" c="dimmed" mt={2} truncate>
                                    {formattedGameTime}
                                </Text>
                            )}
                        </div>
                        {closeButton}
                    </Flex>
                </Box>
            ) : (
                closeButton
            )}

            <Box
                p={16}
                style={{
                    position: "absolute",
                    bottom: 34,
                    left: 16,
                    right: 16,
                    zIndex: 10,
                    borderRadius: 28,
                    backgroundColor: isDark
                        ? "rgba(16, 23, 32, 0.82)"
                        : "rgba(255, 255, 255, 0.86)",
                    backdropFilter: "blur(16px)",
                    WebkitBackdropFilter: "blur(16px)",
                    boxShadow: isDark
                        ? "0 8px 24px rgba(0, 0, 0, 0.45)"
                        : "0 8px 24px rgba(15, 23, 42, 0.14)",
                }}
            >
                {detailsContent}
            </Box>
        </Box>
    );
}
