export const MAP_CONTAINER_STYLE = {
    width: "100%",
    height: "100%",
};

/**
 * Checks whether both latitude and longitude are finite numbers.
 *
 * @param {unknown} latitude
 * @param {unknown} longitude
 * @returns {boolean}
 */
export function hasValidCoordinates(latitude, longitude) {
    return (
        typeof latitude === "number" &&
        Number.isFinite(latitude) &&
        typeof longitude === "number" &&
        Number.isFinite(longitude)
    );
}

const SOFTBALL_PIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="46" viewBox="0 0 38 46" fill="none">
  <path d="M19 2C9.611 2 2 9.611 2 19c0 11.4 14.3 23.4 16.1 24.9a1.4 1.4 0 0 0 1.8 0C21.7 42.4 36 30.4 36 19 36 9.611 28.389 2 19 2Z" fill="#CCFF33" stroke="#111827" stroke-width="2.5"/>
  <path d="M19 28 L10 19 C11 13.5 14.5 11.5 19 11.5 C23.5 11.5 27 13.5 28 19 Z" fill="#111827" stroke="#111827" stroke-width="1" stroke-linejoin="round"/>
  <path d="M19 26 L22 23 L19 20 L16 23 Z" stroke="#CCFF33" stroke-width="1.3" fill="none"/>
  <circle cx="19" cy="23" r="0.9" fill="#CCFF33"/>
</svg>`;

export const CUSTOM_MARKER_ICON = {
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
