import { render, screen, fireEvent } from "@/utils/test-utils";
import useModal from "@/hooks/useModal";
import ManageOpponentsDrawer from "../ManageOpponentsDrawer";

jest.mock("@/hooks/useModal", () => ({
    __esModule: true,
    default: jest.fn(),
}));

jest.mock("@/components/DrawerContainer", () => {
    return function MockDrawerContainer({ children, opened, title }) {
        return opened ? (
            <div role="dialog" aria-label={title}>
                {children}
            </div>
        ) : null;
    };
});

jest.mock("@/components/MatchupHistoryDrawer", () => {
    return function MockMatchupHistoryDrawer({ opened, opponentName }) {
        return opened ? (
            <div data-testid="matchup-history-drawer">{opponentName}</div>
        ) : null;
    };
});

jest.mock("@/forms/MergeOpponentsModal", () => {
    return function MockMergeOpponentsModal({
        initialSourceId,
        initialTargetId,
    }) {
        return (
            <div data-testid="merge-opponents-modal">
                {initialSourceId} -&gt; {initialTargetId}
            </div>
        );
    };
});

describe("ManageOpponentsDrawer", () => {
    const mockOpenModal = jest.fn();
    const mockOnClose = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        useModal.mockReturnValue({ openModal: mockOpenModal });
    });

    it("renders empty state when team has no opponents", () => {
        render(
            <ManageOpponentsDrawer
                opened={true}
                onClose={mockOnClose}
                opponents={[]}
                teamId="team1"
            />,
        );

        expect(
            screen.getByText("No Opponents Tracked Yet"),
        ).toBeInTheDocument();
    });

    it("surfaces duplicate opponent suggestions and opens prefilled merge modal", () => {
        const opponents = [
            {
                $id: "opp1",
                name: "Grant Park Borrachos",
                gameCount: 1,
                pastGameCount: 1,
                wins: 0,
                losses: 1,
                ties: 0,
            },
            {
                $id: "opp2",
                name: "Grant Park - Borrachos",
                gameCount: 3,
                pastGameCount: 3,
                wins: 2,
                losses: 1,
                ties: 0,
            },
        ];

        render(
            <ManageOpponentsDrawer
                opened={true}
                onClose={mockOnClose}
                opponents={opponents}
                teamId="team1"
                buttonColor="#420000"
            />,
        );

        const openMergeBtn = screen.getByTestId("open-merge-opponents-btn");
        expect(openMergeBtn).not.toHaveStyle({ color: "rgb(66, 0, 0)" });

        expect(
            screen.getByTestId("duplicate-opponents-alert"),
        ).toBeInTheDocument();

        const mergeBtns = screen.getAllByRole("button", { name: /^Merge$/i });
        fireEvent.click(mergeBtns[0]);

        expect(mockOnClose).toHaveBeenCalled();
        expect(mockOpenModal).toHaveBeenCalledWith(
            expect.objectContaining({
                title: "Merge Opponents",
            }),
        );
    });

    it("opens MatchupHistoryDrawer when View Matchups icon is clicked", () => {
        const opponents = [
            {
                $id: "opp1",
                name: "Kirkwood",
                gameCount: 5,
                pastGameCount: 4,
                wins: 3,
                losses: 1,
                ties: 0,
            },
        ];

        render(
            <ManageOpponentsDrawer
                opened={true}
                onClose={mockOnClose}
                opponents={opponents}
                teamId="team1"
            />,
        );

        fireEvent.click(
            screen.getByLabelText("View matchups against Kirkwood"),
        );

        expect(screen.getByTestId("matchup-history-drawer")).toHaveTextContent(
            "Kirkwood",
        );
    });
});
