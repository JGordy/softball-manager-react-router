import { render, screen, fireEvent } from "@/utils/test-utils";

import AddSingleGame from "../AddSingleGame";

const mockSubmit = jest.fn();
jest.mock("react-router", () => ({
    ...jest.requireActual("react-router"),
    useSubmit: () => mockSubmit,
    useNavigation: () => ({ state: "idle" }),
    Form: ({ children, onSubmit, ...props }) => (
        <form onSubmit={onSubmit} {...props}>
            {children}
        </form>
    ),
}));

jest.mock("@/hooks/useModal", () => ({
    __esModule: true,
    default: () => ({
        closeAllModals: jest.fn(),
        openModal: jest.fn(),
    }),
}));

jest.mock("../components/LocationInput", () => {
    return function MockLocationInput({ defaultValue }) {
        return (
            <div data-testid="location-input">
                <input
                    aria-label="Location"
                    name="location"
                    defaultValue={defaultValue}
                />
            </div>
        );
    };
});

describe("AddSingleGame", () => {
    const mockSeasons = [
        { $id: "season1", seasonName: "Spring 2025" },
        { $id: "season2", seasonName: "Fall 2025" },
    ];

    it("renders core game fields", () => {
        render(<AddSingleGame teamId="team123" />);

        expect(screen.getByLabelText(/opponent's name/i)).toBeInTheDocument();
        expect(
            screen.getByLabelText(/select the game location/i),
        ).toBeInTheDocument();
        expect(screen.getByTestId("location-input")).toBeInTheDocument();
        expect(screen.getByLabelText(/location notes/i)).toBeInTheDocument();
    });

    it("renders hidden inputs for IDs", () => {
        const { container } = render(
            <AddSingleGame teamId="team123" seasonId="season456" />,
        );

        expect(container.querySelector('input[name="teamId"]')).toHaveValue(
            "team123",
        );
        expect(container.querySelector('input[name="seasonId"]')).toHaveValue(
            "season456",
        );
    });

    it("renders season select when seasons are provided", async () => {
        render(
            <AddSingleGame
                seasons={mockSeasons}
                teamId="team123"
                seasonId="season1"
            />,
        );
        // Wait for the specific season text to appear (since it's the selected value)
        expect(await screen.findByText("Spring 2025")).toBeInTheDocument();
        // Check for the label as well
        expect(screen.getByText(/Season/i)).toBeInTheDocument();
    });

    it("populates fields with defaults", () => {
        const defaults = {
            opponent: "The Avengers",
            opponentId: "opp123",
            isHomeGame: "true",
            location: "Central Park",
            locationNotes: "Field 3",
        };

        const { container } = render(
            <AddSingleGame defaults={defaults} teamId="team123" />,
        );

        expect(screen.getByLabelText(/opponent's name/i)).toHaveValue(
            "The Avengers",
        );
        expect(container.querySelector('input[name="opponentId"]')).toHaveValue(
            "opp123",
        );
        expect(screen.getByLabelText("Home")).toBeChecked();
        expect(screen.getByLabelText("Location")).toHaveValue("Central Park");
        expect(screen.getByLabelText(/location notes/i)).toHaveValue("Field 3");
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("prevents submission and shows an error when gameDate is missing", () => {
        render(<AddSingleGame teamId="team123" />);

        fireEvent.click(screen.getByRole("button", { name: /create game/i }));

        expect(mockSubmit).not.toHaveBeenCalled();
        expect(screen.getByText("Please select a date")).toBeInTheDocument();
    });

    it("submits the form with correct data", () => {
        render(
            <AddSingleGame
                teamId="team123"
                defaults={{ gameDate: "2026-11-20T12:00:00Z" }}
            />,
        );

        fireEvent.change(screen.getByLabelText(/opponent's name/i), {
            target: { value: "Wildcats" },
        });

        fireEvent.click(screen.getByRole("button", { name: /create game/i }));

        expect(mockSubmit).toHaveBeenCalledWith(expect.any(FormData), {
            action: undefined,
            method: "post",
        });

        const formData = mockSubmit.mock.calls[0][0];
        expect(formData.get("opponent")).toBe("Wildcats");
        expect(formData.get("teamId")).toBe("team123");
        expect(formData.get("gameDate")).toBe("2026-11-20");
        expect(formData.get("_action")).toBe("add-single-game");
    });

    it("hides fields and updates labels when isPractice={true}", () => {
        render(<AddSingleGame teamId="team123" isPractice={true} />);

        expect(
            screen.queryByLabelText(/opponent's name/i),
        ).not.toBeInTheDocument();
        expect(screen.queryByLabelText("Home")).not.toBeInTheDocument();

        expect(screen.getByLabelText(/practice date/i)).toBeInTheDocument();
        expect(
            screen.getByLabelText(/practice start time/i),
        ).toBeInTheDocument();
    });

    it("submits the correct practice data when isPractice={true}", () => {
        render(
            <AddSingleGame
                teamId="team123"
                isPractice={true}
                defaults={{ gameDate: "2026-11-20T12:00:00Z" }}
            />,
        );

        fireEvent.click(screen.getByRole("button", { name: /create game/i }));

        const formData =
            mockSubmit.mock.calls[mockSubmit.mock.calls.length - 1][0];
        expect(formData.get("eventType")).toBe("practice");
        expect(formData.get("opponent")).toBe("Practice");
        expect(formData.get("isHomeGame")).toBe("true");
    });
});
