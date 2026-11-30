import { render, screen, fireEvent } from "@/utils/test-utils";
import MergeOpponentsModal from "../MergeOpponentsModal";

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

describe("MergeOpponentsModal", () => {
    const opponents = [
        { $id: "opp1", name: "Grant Park Borrachos", gameCount: 1 },
        { $id: "opp2", name: "Grant Park - Borrachos", gameCount: 3 },
    ];

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("renders preview and submits sourceOpponentId and targetOpponentId", () => {
        render(
            <MergeOpponentsModal
                opponents={opponents}
                initialSourceId="opp1"
                initialTargetId="opp2"
                actionRoute="/team/team1"
            />,
        );

        expect(screen.getByText(/will be reassigned to/i)).toBeInTheDocument();

        fireEvent.click(
            screen.getByRole("button", { name: /merge opponents/i }),
        );

        expect(mockSubmit).toHaveBeenCalledWith(expect.any(FormData), {
            action: "/team/team1",
            method: "post",
        });

        const formData = mockSubmit.mock.calls[0][0];
        expect(formData.get("_action")).toBe("merge-opponents");
        expect(formData.get("sourceOpponentId")).toBe("opp1");
        expect(formData.get("targetOpponentId")).toBe("opp2");
    });

    it("swaps merge direction when Swap direction is clicked", () => {
        const { container } = render(
            <MergeOpponentsModal
                opponents={opponents}
                initialSourceId="opp1"
                initialTargetId="opp2"
                actionRoute="/team/team1"
            />,
        );

        fireEvent.click(screen.getByText("Swap direction"));

        expect(
            container.querySelector('input[name="sourceOpponentId"]'),
        ).toHaveValue("opp2");
        expect(
            container.querySelector('input[name="targetOpponentId"]'),
        ).toHaveValue("opp1");
    });
});
