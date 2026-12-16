import { useComputedColorScheme } from "@mantine/core";
import { render, screen } from "@/utils/test-utils";
import useGoogleMaps from "@/hooks/useGoogleMaps";
import ParkMap from "../ParkMap";
import { DARK_MAP_STYLES, LIGHT_MAP_STYLES } from "@/constants/maps";

jest.mock("@/hooks/useGoogleMaps", () => jest.fn());

const mockGoogleMap = jest.fn(({ children, options, center, zoom }) => (
    <div
        data-testid="google-map"
        data-center={JSON.stringify(center)}
        data-zoom={zoom}
        data-has-dark-styles={Boolean(options?.styles === DARK_MAP_STYLES)}
        data-has-light-styles={Boolean(options?.styles === LIGHT_MAP_STYLES)}
        data-background-color={options?.backgroundColor}
        data-gesture-handling={options?.gestureHandling}
        data-draggable={String(options?.draggable)}
    >
        {children}
    </div>
));

const mockMarker = jest.fn(({ position, title, icon }) => (
    <div
        data-testid="google-map-marker"
        data-position={JSON.stringify(position)}
        data-title={title}
        data-has-custom-icon={Boolean(
            icon?.url?.startsWith("data:image/svg+xml"),
        )}
    />
));

jest.mock("@react-google-maps/api", () => ({
    GoogleMap: (props) => mockGoogleMap(props),
    Marker: (props) => mockMarker(props),
}));

jest.mock("@mantine/core", () => ({
    ...jest.requireActual("@mantine/core"),
    useComputedColorScheme: jest.fn(),
}));

describe("ParkMap", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        useGoogleMaps.mockReturnValue({ isLoaded: true, loadError: null });
        useComputedColorScheme.mockReturnValue("light");
    });

    it("renders GoogleMap and Marker when loaded with valid coordinates", () => {
        render(
            <ParkMap
                latitude={33.749}
                longitude={-84.388}
                displayName="East Lake Park"
            />,
        );

        const map = screen.getByTestId("google-map");
        expect(map).toBeInTheDocument();
        expect(map).toHaveAttribute(
            "data-center",
            JSON.stringify({ lat: 33.749, lng: -84.388 }),
        );
        expect(map).toHaveAttribute("data-zoom", "16");
        expect(map).toHaveAttribute("data-has-dark-styles", "false");
        expect(map).toHaveAttribute("data-has-light-styles", "true");
        expect(map).toHaveAttribute("data-gesture-handling", "none");
        expect(map).toHaveAttribute("data-draggable", "false");

        const marker = screen.getByTestId("google-map-marker");
        expect(marker).toHaveAttribute("data-title", "East Lake Park");
        expect(marker).toHaveAttribute("data-has-custom-icon", "true");
        expect(screen.getByTestId("park-map-vignette")).toBeInTheDocument();
    });

    it("applies dark mode map styles when computed color scheme is dark", () => {
        useComputedColorScheme.mockReturnValue("dark");

        render(
            <ParkMap
                latitude={33.749}
                longitude={-84.388}
                displayName="East Lake Park"
            />,
        );

        const map = screen.getByTestId("google-map");
        expect(map).toHaveAttribute("data-has-dark-styles", "true");
        expect(map).toHaveAttribute("data-background-color", "#111827");
    });

    it("renders a Skeleton while Google Maps script is loading", () => {
        useGoogleMaps.mockReturnValue({ isLoaded: false, loadError: null });

        const { container } = render(
            <ParkMap latitude={33.749} longitude={-84.388} />,
        );

        expect(screen.queryByTestId("google-map")).not.toBeInTheDocument();
        expect(
            container.querySelector(".mantine-Skeleton-root"),
        ).toBeInTheDocument();
    });

    it("returns null when coordinates are missing", () => {
        const { container } = render(<ParkMap displayName="Unknown Park" />);
        expect(
            screen.queryByTestId("park-map-container"),
        ).not.toBeInTheDocument();
        expect(
            container.querySelector(".mantine-Skeleton-root"),
        ).not.toBeInTheDocument();
    });

    it("returns null when Google Maps fails to load", () => {
        useGoogleMaps.mockReturnValue({
            isLoaded: false,
            loadError: new Error("Failed to load"),
        });

        const { container } = render(
            <ParkMap latitude={33.749} longitude={-84.388} />,
        );
        expect(
            screen.queryByTestId("park-map-container"),
        ).not.toBeInTheDocument();
        expect(
            container.querySelector(".mantine-Skeleton-root"),
        ).not.toBeInTheDocument();
    });
});
