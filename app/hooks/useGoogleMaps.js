import { useLoadScript } from "@react-google-maps/api";

const LIBRARIES = ["places"];

/**
 * Shared hook to load the Google Maps JavaScript API script with consistent
 * options across components, preventing duplicate script load warnings.
 *
 * @returns {{ isLoaded: boolean, loadError: Error | undefined }}
 */
export default function useGoogleMaps() {
    return useLoadScript({
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_SERVICES_API_KEY,
        libraries: LIBRARIES,
    });
}
