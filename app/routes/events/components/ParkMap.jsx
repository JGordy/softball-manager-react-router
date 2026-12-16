import { useMemo } from "react";
import { Box, Skeleton, useComputedColorScheme } from "@mantine/core";
import { GoogleMap, Marker } from "@react-google-maps/api";
import useGoogleMaps from "@/hooks/useGoogleMaps";

const MAP_CONTAINER_STYLE = {
    width: "100%",
    height: "100%",
};

const SOFTBALL_PIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="46" viewBox="0 0 38 46" fill="none">
  <path d="M19 2C9.611 2 2 9.611 2 19c0 11.4 14.3 23.4 16.1 24.9a1.4 1.4 0 0 0 1.8 0C21.7 42.4 36 30.4 36 19 36 9.611 28.389 2 19 2Z" fill="#CCFF33" stroke="#111827" stroke-width="2.5"/>
  <rect x="13" y="13" width="12" height="12" rx="1.5" transform="rotate(45 19 19)" fill="#111827"/>
  <circle cx="19" cy="19" r="2" fill="#CCFF33"/>
</svg>`;

const CUSTOM_MARKER_ICON = {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(SOFTBALL_PIN_SVG)}`,
};

/**
 * Velocity Dark-inspired Google Maps JSON styling for dark mode.
 * Hides noisy business POIs while highlighting parks and clean road hierarchy.
 */
export const DARK_MAP_STYLES = [
    { elementType: "geometry", stylers: [{ color: "#111827" }] },
    { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#0b1120" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#6b7280" }] },
    {
        featureType: "administrative",
        elementType: "geometry.stroke",
        stylers: [{ color: "#1f2937" }],
    },
    {
        featureType: "administrative.locality",
        elementType: "labels.text.fill",
        stylers: [{ color: "#cbd5e1" }],
    },
    {
        featureType: "administrative.neighborhood",
        elementType: "labels.text.fill",
        stylers: [{ color: "#94a3b8" }],
    },
    {
        featureType: "poi.business",
        stylers: [{ visibility: "off" }],
    },
    {
        featureType: "poi.park",
        elementType: "geometry",
        stylers: [{ color: "#132e24" }],
    },
    {
        featureType: "poi.park",
        elementType: "labels.text.fill",
        stylers: [{ color: "#a3e635" }],
    },
    {
        featureType: "road",
        elementType: "geometry",
        stylers: [{ color: "#1f2937" }],
    },
    {
        featureType: "road",
        elementType: "geometry.stroke",
        stylers: [{ color: "#111827" }],
    },
    {
        featureType: "road",
        elementType: "labels.text.fill",
        stylers: [{ color: "#64748b" }],
    },
    {
        featureType: "road.local",
        elementType: "labels",
        stylers: [{ visibility: "off" }],
    },
    {
        featureType: "road.arterial",
        elementType: "geometry",
        stylers: [{ color: "#283548" }],
    },
    {
        featureType: "road.highway",
        elementType: "geometry",
        stylers: [{ color: "#334155" }],
    },
    {
        featureType: "road.highway",
        elementType: "geometry.stroke",
        stylers: [{ color: "#1e293b" }],
    },
    {
        featureType: "road.highway",
        elementType: "labels.text.fill",
        stylers: [{ color: "#cbd5e1" }],
    },
    {
        featureType: "transit",
        stylers: [{ visibility: "off" }],
    },
    {
        featureType: "water",
        elementType: "geometry",
        stylers: [{ color: "#090f1d" }],
    },
    {
        featureType: "water",
        elementType: "labels.text.fill",
        stylers: [{ color: "#475569" }],
    },
];

/**
 * Clean, minimal Google Maps JSON styling for light mode.
 * Hides noisy business POIs while keeping parks and roads crisp.
 */
export const LIGHT_MAP_STYLES = [
    { elementType: "geometry", stylers: [{ color: "#eef2f6" }] },
    { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#4b5563" }] },
    {
        featureType: "administrative.locality",
        elementType: "labels.text.fill",
        stylers: [{ color: "#1f2937" }],
    },
    {
        featureType: "poi.business",
        stylers: [{ visibility: "off" }],
    },
    {
        featureType: "poi.park",
        elementType: "geometry",
        stylers: [{ color: "#bbf7d0" }],
    },
    {
        featureType: "poi.park",
        elementType: "labels.text.fill",
        stylers: [{ color: "#166534" }],
    },
    {
        featureType: "road",
        elementType: "geometry",
        stylers: [{ color: "#ffffff" }],
    },
    {
        featureType: "road",
        elementType: "geometry.stroke",
        stylers: [{ color: "#cbd5e1" }],
    },
    {
        featureType: "road.local",
        elementType: "labels",
        stylers: [{ visibility: "off" }],
    },
    {
        featureType: "road.highway",
        elementType: "geometry",
        stylers: [{ color: "#cbd5e1" }],
    },
    {
        featureType: "road.highway",
        elementType: "geometry.stroke",
        stylers: [{ color: "#94a3b8" }],
    },
    {
        featureType: "road.highway",
        elementType: "labels.text.fill",
        stylers: [{ color: "#334155" }],
    },
    {
        featureType: "transit",
        stylers: [{ visibility: "off" }],
    },
    {
        featureType: "water",
        elementType: "geometry",
        stylers: [{ color: "#93c5fd" }],
    },
    {
        featureType: "water",
        elementType: "labels.text.fill",
        stylers: [{ color: "#1e3a8a" }],
    },
];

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

    const hasCoordinates =
        typeof latitude === "number" &&
        Number.isFinite(latitude) &&
        typeof longitude === "number" &&
        Number.isFinite(longitude);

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

    if (!hasCoordinates || loadError) {
        return null;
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
                            ? "radial-gradient(circle at center, transparent 48%, rgba(17, 24, 39, 0.55) 100%)"
                            : "radial-gradient(circle at center, transparent 58%, rgba(226, 232, 240, 0.45) 100%)",
                }}
            />
        </Box>
    );
}
