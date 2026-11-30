import { render, screen, fireEvent, act } from "@/utils/test-utils";
import { MemoryRouter } from "react-router";

import * as modalHooks from "@/hooks/useModal";

import GameMenu from "../GameMenu";

// Mock dependencies
jest.mock("@/hooks/useModal");
jest.mock("@/utils/dateTime", () => ({
    formatForViewerTime: jest.fn(() => "20:00"),
}));

// Mock icons
jest.mock("@tabler/icons-react", () => ({
    IconDots: () => <div data-testid="icon-dots" />,
    IconEdit: () => <div data-testid="icon-edit" />,
    IconTrashX: () => <div data-testid="icon-trash" />,
    IconScoreboard: () => <div data-testid="icon-scoreboard" />,
    IconClipboardList: () => <div data-testid="icon-clipboard-list" />,
}));

// Mock Forms to avoid complex rendering
jest.mock("@/forms/AddGameResults", () => () => (
    <div data-testid="add-game-results" />
));
jest.mock("@/forms/AddSingleGame", () =>
    jest.fn((props) => (
        <div
            data-testid="add-single-game"
            data-defaults={JSON.stringify(props.defaults)}
        />
    )),
);

describe("GameMenu Component", () => {
    const mockOpenModal = jest.fn();
    const mockOpenDeleteDrawer = jest.fn();

    const defaultProps = {
        game: {
            $id: "game1",
            gameDate: "2023-01-01",
            isHomeGame: true,
            score: 0,
        },
        gameIsPast: false,
        openDeleteDrawer: mockOpenDeleteDrawer,
        result: null,
        season: { $id: "season1", location: "Park" },
        team: { $id: "team1" },
    };

    beforeEach(() => {
        jest.clearAllMocks();
        modalHooks.default.mockReturnValue({
            openModal: mockOpenModal,
            closeAllModals: jest.fn(),
        });
    });

    const openMenu = async () => {
        const trigger = screen.getByTestId("icon-dots");
        fireEvent.click(trigger);
        return screen.findByText("Edit Game Details");
    };

    it("renders Danger Zone with Delete option always", async () => {
        render(
            <MemoryRouter>
                <GameMenu {...defaultProps} />
            </MemoryRouter>,
        );

        await openMenu();
        const deleteBtn = screen.getByText("Delete Game");
        expect(deleteBtn).toBeInTheDocument();

        fireEvent.click(deleteBtn);
        expect(mockOpenDeleteDrawer).toHaveBeenCalled();
    });

    it("renders Edit Game Details option always", async () => {
        render(
            <MemoryRouter>
                <GameMenu {...defaultProps} />
            </MemoryRouter>,
        );

        await openMenu();
        const editBtn = screen.getByText("Edit Game Details");
        expect(editBtn).toBeInTheDocument();

        fireEvent.click(editBtn);
        // Verify openModal called for edit with opponent defaults
        expect(mockOpenModal).toHaveBeenCalledWith(
            expect.objectContaining({
                title: "Update Game Details",
            }),
        );
        const modalCall = mockOpenModal.mock.calls[0][0];
        expect(modalCall.children.props.defaults).toEqual(
            expect.objectContaining({
                opponent: "",
                opponentId: "",
            }),
        );
    });

    it("forwards opponent and opponentId defaults when editing a game", async () => {
        render(
            <MemoryRouter>
                <GameMenu
                    {...defaultProps}
                    game={{
                        ...defaultProps.game,
                        opponent: "Kirkwood",
                        opponentId: "opp1",
                    }}
                />
            </MemoryRouter>,
        );

        await openMenu();
        fireEvent.click(screen.getByText("Edit Game Details"));

        const modalCall = mockOpenModal.mock.calls[0][0];
        expect(modalCall.children.props.defaults).toEqual(
            expect.objectContaining({
                opponent: "Kirkwood",
                opponentId: "opp1",
            }),
        );
    });

    it("renders Edit Lineup option always", async () => {
        render(
            <MemoryRouter>
                <GameMenu {...defaultProps} />
            </MemoryRouter>,
        );

        await openMenu();
        const lineupBtn = screen.getByText("Edit Lineup");
        expect(lineupBtn).toBeInTheDocument();
        expect(lineupBtn.closest("a")).toHaveAttribute(
            "href",
            "/events/game1/lineup",
        );
    });

    it("does NOT render Results option if game is future", async () => {
        render(
            <MemoryRouter>
                <GameMenu {...defaultProps} gameIsPast={false} />
            </MemoryRouter>,
        );

        const trigger = screen.getByTestId("icon-dots");
        fireEvent.click(trigger);

        expect(screen.queryByText(/game results/i)).not.toBeInTheDocument();
    });

    it("renders Results option if game is past and handles click", async () => {
        render(
            <MemoryRouter>
                <GameMenu {...defaultProps} gameIsPast={true} />
            </MemoryRouter>,
        );

        await openMenu();
        const resultsBtn = screen.getByText("Add game results");
        expect(resultsBtn).toBeInTheDocument();

        fireEvent.click(resultsBtn);
        expect(mockOpenModal).toHaveBeenCalledWith(
            expect.objectContaining({
                title: "Add Results for this game",
            }),
        );
    });

    it("shows 'Update game results' text when result exists", async () => {
        render(
            <MemoryRouter>
                <GameMenu {...defaultProps} gameIsPast={true} result="won" />
            </MemoryRouter>,
        );
        await openMenu();
        expect(screen.getByText("Update game results")).toBeInTheDocument();
    });

    it("responds to toggle-onboarding-menu custom window events and renders correct section classes", async () => {
        render(
            <MemoryRouter>
                <GameMenu {...defaultProps} />
            </MemoryRouter>,
        );

        // Initially menu is closed, Edit Game Details is not visible
        expect(screen.queryByText("Edit Game Details")).not.toBeInTheDocument();

        // Dispatch the custom event to open the menu
        act(() => {
            window.dispatchEvent(
                new CustomEvent("toggle-onboarding-menu", {
                    detail: { menuId: "game-details-menu", open: true },
                }),
            );
        });

        // The menu should now be open and options visible
        expect(
            await screen.findByText("Edit Game Details"),
        ).toBeInTheDocument();

        // Check that the section wrapper has the correct tour class
        const section = document.body.querySelector(
            ".tour-game-details-menu-section-game-details",
        );
        expect(section).toBeInTheDocument();
    });
});
