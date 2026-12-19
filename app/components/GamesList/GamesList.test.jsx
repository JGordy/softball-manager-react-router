import { screen, cleanup } from "@testing-library/react";
import { render } from "@/utils/test-utils";
import { DateTime, Settings } from "luxon";

import GamesList from "./GamesList";

jest.mock("@/components/EventCards", () => ({
    UpcomingEventCard: function MockUpcomingEventCard({
        game,
        activeTeam,
        showPrimaryActions,
        attendanceStatus,
        onRsvpClick,
    }) {
        return (
            <div
                data-testid="game-card"
                data-variant="upcoming"
                data-primarycolor={
                    game.primaryColor || activeTeam?.primaryColor
                }
                data-teamname={activeTeam?.name || ""}
                data-teamid={activeTeam?.$id || ""}
                data-ismanager={String(!!activeTeam?.isManager)}
                data-attendance={attendanceStatus || ""}
                data-has-rsvp={String(typeof onRsvpClick === "function")}
                data-primary-actions={String(!!showPrimaryActions)}
            >
                {game.opponent} - {game.gameDate}
            </div>
        );
    },
    MostRecentGameCard: function MockMostRecentGameCard({ game, activeTeam }) {
        return (
            <div
                data-testid="game-card"
                data-variant="past"
                data-primarycolor={
                    game.primaryColor || activeTeam?.primaryColor
                }
            >
                {game.opponent} - {game.gameDate}
            </div>
        );
    },
}));

jest.mock("@/components/AvailabilityPromptDrawer", () => () => null);

describe("GamesList Component", () => {
    beforeAll(() => {
        // Freeze time to 2023-06-15 12:00:00 UTC
        const mockNow = DateTime.fromISO("2023-06-15T12:00:00.000Z").toJSDate();
        jest.useFakeTimers();
        jest.setSystemTime(mockNow);

        // Force Luxon to use UTC so "Today" comparisons work consistently regardless of test runner timezone
        Settings.defaultZone = "UTC";
    });

    afterAll(() => {
        jest.useRealTimers();
        Settings.defaultZone = "system";
    });

    afterEach(() => {
        cleanup();
    });

    const games = [
        {
            $id: "1",
            opponent: "Past Game",
            gameDate: "2023-06-10T10:00:00.000Z",
            timeZone: "UTC",
        },
        {
            $id: "2",
            opponent: "Future Game 1",
            gameDate: "2023-06-20T10:00:00.000Z",
            timeZone: "UTC",
        },
        {
            $id: "3",
            opponent: "Future Game 2",
            gameDate: "2023-06-25T10:00:00.000Z",
            timeZone: "UTC",
        },
        {
            $id: "4",
            opponent: "Today Game",
            gameDate: "2023-06-15T18:00:00.000Z",
            timeZone: "UTC",
        },
    ];

    it("renders 'No games' message when list is empty", () => {
        render(<GamesList games={[]} />);
        expect(
            screen.getByText("No games currently listed."),
        ).toBeInTheDocument();
    });

    it("renders game cards when provided", () => {
        render(<GamesList games={games} />);
        const cards = screen.getAllByTestId("game-card");
        expect(cards.length).toBe(4);
    });

    it("passes primaryColor to game cards", () => {
        const primaryColor = "#ff0000";
        render(<GamesList games={games} primaryColor={primaryColor} />);
        const cards = screen.getAllByTestId("game-card");
        cards.forEach((card) => {
            expect(card).toHaveAttribute("data-primarycolor", primaryColor);
        });
    });

    it("sorts games correctly: Today -> Future -> Past (Upcoming First)", () => {
        render(<GamesList games={games} />);
        const cards = screen.getAllByTestId("game-card");

        expect(cards[0]).toHaveTextContent(/Today/i);
        expect(cards[0]).toHaveAttribute("data-variant", "upcoming");
        expect(cards[0]).toHaveAttribute("data-primary-actions", "true");
        expect(cards[1]).toHaveTextContent(/Future Game 1/i);
        expect(cards[1]).toHaveAttribute("data-primary-actions", "false");
        expect(cards[2]).toHaveTextContent(/Future Game 2/i);
        expect(cards[2]).toHaveAttribute("data-primary-actions", "false");
        expect(cards[3]).toHaveTextContent(/Past Game/i);
        expect(cards[3]).toHaveAttribute("data-variant", "past");
    });

    it("sorts future games descending when sortOrder is 'dsc'", () => {
        render(<GamesList games={games} sortOrder="dsc" />);
        const cards = screen.getAllByTestId("game-card");

        expect(cards[0]).toHaveTextContent("Future Game 2");
        expect(cards[1]).toHaveTextContent("Future Game 1");
        expect(cards[2]).toHaveTextContent("Today Game");
        expect(cards[3]).toHaveTextContent("Past Game");
    });

    it("forwards teamName, teamId, isManager, attendance, and skips practice for nextUpcomingGameId", () => {
        const listWithPractice = [
            {
                $id: "p1",
                opponent: "Practice",
                eventType: "practice",
                gameDate: "2023-06-16T10:00:00.000Z",
                timeZone: "UTC",
            },
            {
                $id: "g2",
                opponent: "Real Game",
                eventType: "game",
                gameDate: "2023-06-18T10:00:00.000Z",
                timeZone: "UTC",
            },
        ];

        render(
            <GamesList
                games={listWithPractice}
                teamName="Sliders"
                teamId="team-99"
                isManager
                attendance={[{ gameId: "g2", status: "accepted" }]}
                userId="u1"
            />,
        );

        const cards = screen.getAllByTestId("game-card");
        expect(cards[0]).toHaveAttribute("data-primary-actions", "false");
        expect(cards[1]).toHaveAttribute("data-primary-actions", "true");
        expect(cards[1]).toHaveAttribute("data-teamname", "Sliders");
        expect(cards[1]).toHaveAttribute("data-teamid", "team-99");
        expect(cards[1]).toHaveAttribute("data-ismanager", "true");
        expect(cards[1]).toHaveAttribute("data-attendance", "accepted");
        expect(cards[1]).toHaveAttribute("data-has-rsvp", "true");
    });
});
