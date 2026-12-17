import { useClipboard } from "@mantine/hooks";

import { render, screen, fireEvent } from "@/utils/test-utils";

import ParkDetailsDrawer from "../ParkDetailsDrawer";

// Mock mantine hooks
jest.mock("@mantine/hooks", () => ({
    ...jest.requireActual("@mantine/hooks"),
    useClipboard: jest.fn(),
    useIsomorphicEffect: jest.requireActual("react").useEffect,
}));

// Mock icons
jest.mock("@tabler/icons-react", () => ({
    IconMapPin: () => <div data-testid="icon-map-pin" />,
    IconLocationFilled: () => <div data-testid="icon-location-filled" />,
    IconCopy: () => <div data-testid="icon-copy" />,
    IconCheck: () => <div data-testid="icon-check" />,
    IconX: () => <div data-testid="icon-x" />,
}));

// Mock ParkMap
jest.mock("../ParkMap", () => ({ latitude, longitude, displayName }) => (
    <div
        data-testid="mock-park-map"
        data-lat={latitude}
        data-lng={longitude}
        data-name={displayName}
    />
));

// Mock analytics
jest.mock("@/utils/analytics", () => ({
    trackEvent: jest.fn(),
}));

// Mock dateTime
jest.mock("@/utils/dateTime", () => ({
    formatGameTime: jest.fn(() => "Nov 15, 2026 at 4:45 PM"),
}));

describe("ParkDetailsDrawer", () => {
    const mockPark = {
        $id: "park1",
        displayName: "Central Park",
        formattedAddress: "123 Park Ave, NY",
        googleMapsURI: "http://maps.google.com/?q=Central+Park",
        latitude: 40.785091,
        longitude: -73.968285,
    };

    const mockCopy = jest.fn();
    const mockOnClose = jest.fn();

    beforeEach(() => {
        useClipboard.mockReturnValue({
            copy: mockCopy,
            copied: false,
        });
        jest.clearAllMocks();
    });

    const renderComponent = (props = {}) => {
        return render(
            <ParkDetailsDrawer
                park={mockPark}
                onClose={mockOnClose}
                {...props}
            />,
        );
    };

    it("renders park details and map when coordinates exist", () => {
        renderComponent();
        expect(screen.getByTestId("mock-park-map")).toBeInTheDocument();
        expect(screen.getByText("Central Park")).toBeInTheDocument();
        expect(screen.getByText("123 Park Ave, NY")).toBeInTheDocument();
    });

    it("renders fallback header and omits map when coordinates are missing", () => {
        renderComponent({
            park: {
                $id: "park2",
                displayName: "No Coords Park",
                formattedAddress: "456 Main St",
                googleMapsURI: "http://maps.google.com/?q=No+Coords",
            },
        });
        expect(screen.queryByTestId("mock-park-map")).not.toBeInTheDocument();
        expect(screen.getByText("Location Details")).toBeInTheDocument();
        expect(screen.getByText("No Coords Park")).toBeInTheDocument();
    });

    it("calls onClose when the close button is clicked", () => {
        renderComponent();
        fireEvent.click(screen.getByRole("button", { name: "Close drawer" }));
        expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("renders opponent, formatted date/time, and location notes when game is provided", () => {
        renderComponent({
            game: {
                opponent: "Sluggers",
                gameDate: "2026-11-15T21:45:00.000Z",
                timeZone: "America/New_York",
                locationNotes: "Field 3 - North Entrance",
            },
        });
        expect(screen.getByText("vs Sluggers")).toBeInTheDocument();
        expect(screen.getByText("Nov 15, 2026 at 4:45 PM")).toBeInTheDocument();
        expect(
            screen.getByText("Field 3 - North Entrance"),
        ).toBeInTheDocument();
    });

    it("renders 'Practice' header for practice events", () => {
        renderComponent({
            game: {
                eventType: "practice",
                gameDate: "2026-11-15T21:45:00.000Z",
                timeZone: "America/New_York",
            },
        });
        expect(screen.getByText("Practice")).toBeInTheDocument();
    });

    it("strips trailing ', USA' from displayed address while copying full address", () => {
        const fullAddress = "1530 Woodbine Ave SE, Atlanta, GA 30317, USA";
        renderComponent({
            park: {
                ...mockPark,
                formattedAddress: fullAddress,
            },
        });

        expect(
            screen.getByText("1530 Woodbine Ave SE, Atlanta, GA 30317"),
        ).toBeInTheDocument();
        expect(screen.queryByText(fullAddress)).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Copy address" }));
        expect(mockCopy).toHaveBeenCalledWith(fullAddress);
    });

    it("renders Google Maps link", () => {
        renderComponent();
        const link = screen.getByText("Navigate").closest("a");
        expect(link).toHaveAttribute("href", mockPark.googleMapsURI);
    });

    it("handles copy address button click", () => {
        renderComponent();

        const copyButton = screen.getByRole("button", {
            name: "Copy address",
        });
        fireEvent.click(copyButton);

        expect(mockCopy).toHaveBeenCalledWith(mockPark.formattedAddress);
    });

    it("shows 'Copied!' feedback", () => {
        useClipboard.mockReturnValue({
            copy: mockCopy,
            copied: true,
        });
        renderComponent();

        expect(
            screen.getByRole("button", { name: "Copied!" }),
        ).toBeInTheDocument();
        expect(screen.getByTestId("icon-check")).toBeInTheDocument();
    });
});
