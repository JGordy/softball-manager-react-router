import { DateTime } from "luxon";

import { render, screen, fireEvent } from "@/utils/test-utils";
import { UI_KEYS } from "@/constants/scoring";

import GameStatsCard from "../GameStatsCard";

const mockGame = {
    gameDate: "2023-10-15T18:00:00Z",
    timeZone: "UTC",
    team: { name: "Thunder", primaryColor: "#580000" },
    opponent: "Lightning",
};

const mockLogs = [
    { playerId: "player1", eventType: UI_KEYS.SINGLE, rbi: 1 },
    { playerId: "player1", eventType: UI_KEYS.DOUBLE, rbi: 2 },
    { playerId: "player1", eventType: UI_KEYS.FLY_OUT, rbi: 0 },
];

const defaultProps = {
    game: mockGame,
    logs: mockLogs,
    userId: "player1",
};

describe("GameStatsCard Component", () => {
    it("returns null when game is not provided", () => {
        const { container } = render(
            <GameStatsCard game={null} userId="player1" />,
        );
        expect(container.querySelector("button")).toBeNull();
    });

    it("renders game overview and hits summary", () => {
        render(<GameStatsCard {...defaultProps} onClick={() => {}} />);

        expect(screen.getByText("Thunder vs Lightning")).toBeInTheDocument();
        expect(screen.getByText("2/3")).toBeInTheDocument();
        expect(screen.getByText("[2B]")).toBeInTheDocument();
        expect(screen.getByText("3 RBI")).toBeInTheDocument();
    });

    it("renders correctly formatted date with team color", () => {
        render(<GameStatsCard {...defaultProps} onClick={() => {}} />);

        const expectedDate = DateTime.fromISO(mockGame.gameDate, {
            zone: "utc",
        }).toLocaleString(DateTime.DATE_MED);
        const dateEl = screen.getByText(expectedDate);
        expect(dateEl).toBeInTheDocument();
        expect(dateEl.closest(".mantine-Badge-root")).toHaveAttribute(
            "data-variant",
            "filled",
        );
    });

    it("renders single accessible button when onClick is provided and calls it on click", () => {
        const handleClick = jest.fn();
        render(<GameStatsCard {...defaultProps} onClick={handleClick} />);

        const buttons = screen.getAllByRole("button");
        expect(buttons).toHaveLength(1);
        fireEvent.click(buttons[0]);
        expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it("omits interactive button when onClick is not provided", () => {
        render(<GameStatsCard {...defaultProps} />);
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("handles multiple extra base hits in summary text", () => {
        const extraLogs = [
            { playerId: "player1", eventType: "2B" },
            { playerId: "player1", eventType: "HR" },
        ];
        render(
            <GameStatsCard
                {...defaultProps}
                logs={extraLogs}
                onClick={() => {}}
            />,
        );

        expect(screen.getByText("[2B, HR]")).toBeInTheDocument();
    });

    it("renders singular and plural Runs badges and hides Runs/RBI when zero", () => {
        const oneRunLogs = [
            {
                playerId: "player1",
                eventType: "single",
                rbi: 0,
                scored: ["player1"],
            },
        ];
        const { rerender } = render(
            <GameStatsCard
                {...defaultProps}
                logs={oneRunLogs}
                onClick={() => {}}
            />,
        );
        expect(screen.getByText("1 Run")).toBeInTheDocument();
        expect(screen.queryByText(/RBI/)).not.toBeInTheDocument();

        const twoRunLogs = [
            ...oneRunLogs,
            {
                playerId: "player1",
                eventType: "single",
                rbi: 0,
                scored: ["player1"],
            },
        ];
        rerender(
            <GameStatsCard
                {...defaultProps}
                logs={twoRunLogs}
                onClick={() => {}}
            />,
        );
        expect(screen.getByText("2 Runs")).toBeInTheDocument();
    });

    it("supports isHomeGame=false, displayName precedence, missing team/opponent, and invalid dates", () => {
        render(
            <GameStatsCard
                game={{
                    gameDate: "invalid-date",
                    isHomeGame: false,
                    team: { displayName: "Sliders", name: "O.P. Sliders" },
                }}
                logs={[]}
                userId="player1"
            />,
        );

        expect(screen.getByText("Sliders @ Opponent")).toBeInTheDocument();
        expect(screen.queryByText(/Invalid DateTime/i)).not.toBeInTheDocument();
    });
});
