import { useMemo } from "react";
import { Box, Skeleton, useComputedColorScheme } from "@mantine/core";
import { GoogleMap, Marker } from "@react-google-maps/api";
import useGoogleMaps from "@/hooks/useGoogleMaps";
import {
    CUSTOM_MARKER_ICON,
    DARK_MAP_STYLES,
    LIGHT_MAP_STYLES,
    MAP_CONTAINER_STYLE,
    hasValidCoordinates,
} from "@/constants/maps";

/**
 * Renders an interactive Google Map centered on a park's coordinates,
 * adapting to Mantine's light and dark color schemes.
 *
 * @param {Object} props
 * @param {number} [props.latitude] - Park latitude.
 * @param {number} [props.longitude] - Park longitude.
 * @param {string} [props.displayName] - Park name for marker tooltip.
 * @param {number|string|Object} [props.height=240] - Map container height.
 * @returns {React.ReactElement|null}
 */
export default function ParkMap({
    latitude,
    longitude,
    displayName,
    height = 240,
}) {
    const { isLoaded, loadError } = useGoogleMaps();
    const colorScheme = useComputedColorScheme("light");

    const hasCoordinates = hasValidCoordinates(latitude, longitude);

    const center = useMemo(
        () => (hasCoordinates ? { lat: latitude, lng: longitude } : undefined),
        [hasCoordinates, latitude, longitude],
    );

    const mapOptions = useMemo(
        () => ({
            disableDefaultUI: true,
            zoomControl: false,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: false,
            clickableIcons: false,
            draggable: false,
            scrollwheel: false,
            disableDoubleClickZoom: true,
            keyboardShortcuts: false,
            gestureHandling: "none",
            styles: colorScheme === "dark" ? DARK_MAP_STYLES : LIGHT_MAP_STYLES,
            backgroundColor: colorScheme === "dark" ? "#111827" : "#f3f4f6",
        }),
        [colorScheme],
    );

    if (!hasCoordinates) {
        return null;
    }

    if (loadError) {
        return (
            <Box
                w="100%"
                h={height}
                data-testid="park-map-error-fallback"
                style={{
                    backgroundColor:
                        colorScheme === "dark" ? "#111827" : "#eef2f6",
                }}
            />
        );
    }

    if (!isLoaded) {
        return <Skeleton height={height} width="100%" radius={0} />;
    }

    return (
        <Box
            w="100%"
            h={height}
            pos="relative"
            data-testid="park-map-container"
        >
            <GoogleMap
                mapContainerStyle={MAP_CONTAINER_STYLE}
                center={center}
                zoom={16}
                options={mapOptions}
            >
                <Marker
                    position={center}
                    title={displayName}
                    icon={CUSTOM_MARKER_ICON}
                />
            </GoogleMap>
            <Box
                data-testid="park-map-vignette"
                style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    zIndex: 1,
                    background:
                        colorScheme === "dark"
                            ? "radial-gradient(circle at center, transparent 58%, rgba(17, 24, 39, 0.28) 100%)"
                            : "radial-gradient(circle at center, transparent 62%, rgba(226, 232, 240, 0.35) 100%)",
                }}
            />
        </Box>
    );
}
