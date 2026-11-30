import { MemoryRouter } from "react-router";
import { render, screen, fireEvent, waitFor } from "@/utils/test-utils";
import MatchupHistoryDrawer from "./MatchupHistoryDrawer";

jest.mock("@mantine/carousel", () => {
    const Carousel = ({ children }) => (
        <div data-testid="matchups-carousel">{children}</div>
    );
    Carousel.Slide = ({ children }) => <div>{children}</div>;
    return { Carousel };
});

jest.mock("@/components/DrawerContainer", () => {
    return function MockDrawerContainer({ children, opened, title, size }) {
        return opened ? (
            <div role="dialog" aria-label={title} data-drawer-size={size}>
                {children}
            </div>
        ) : null;
    };
});

jest.mock("@/components/PlayerChart", () => {
    return function MockPlayerChart({ playerChart }) {
        return (
            <div data-testid="player-chart">
                Chart ({playerChart?.length || 0} players)
            </div>
        );
    };
});

jest.mock("@/components/BoxScore", () => {
    return function MockBoxScore({ isOpponent, logs }) {
        return (
            <div data-testid={isOpponent ? "opp-box-score" : "our-box-score"}>
                BoxScore ({logs?.length || 0} logs)
            </div>
        );
    };
});

jest.mock("@/components/ContactSprayChart", () => {
    return function MockSprayChart({ hits }) {
        return <div data-testid="spray-chart">Hits ({hits?.length || 0})</div>;
    };
});

jest.mock("@/routes/gameday/components/PlayHistoryList", () => {
    return function MockPlayHistoryList({ logs }) {
        return (
            <div data-testid="play-history-list">
                Plays ({logs?.length || 0})
            </div>
        );
    };
});

jest.mock("@/routes/gameday/components/GameRecapView", () => {
    return function MockGameRecapView() {
        return <div data-testid="game-recap-view" />;
    };
});

describe("MatchupHistoryDrawer", () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
        jest.clearAllMocks();
        global.fetch = jest.fn(async (url) => {
            if (url.includes("gameId=g1")) {
                return {
                    ok: true,
                    json: async () => ({
                        game: { $id: "g1", isHomeGame: true, recap: null },
                        playerChart: [
                            {
                                $id: "p1",
                                firstName: "Joe",
                                lastName: "G",
                                positions: ["Left Field"],
                            },
                        ],
                        opponentChart: [
                            {
                                $id: "OPP_BAT_1",
                                firstName: "Batter",
                                lastName: "1",
                            },
                        ],
                        logs: [
                            {
                                $id: "l1",
                                halfInning: "bottom",
                                eventType: "single",
                                hitX: 50,
                                hitY: 30,
                            },
                            {
                                $id: "l2",
                                halfInning: "top",
                                isOpponent: true,
                                eventType: "double",
                                playerId: "OPP_BAT_1",
                            },
                        ],
                    }),
                };
            }
            if (url.includes("gameId=g0")) {
                return {
                    ok: true,
                    json: async () => ({
                        game: { $id: "g0", isHomeGame: false },
                        playerChart: null,
                        opponentChart: null,
                        logs: [],
                    }),
                };
            }
            return {
                ok: true,
                json: async () => ({
                    opponent: { $id: "opp1", name: "Kirkwood" },
                    summary: {
                        totalGames: 2,
                        wins: 1,
                        losses: 1,
                        ties: 0,
                        runsFor: 18,
                        runsAgainst: 24,
                        avgRunsFor: 9,
                        avgRunsAgainst: 12,
                        streak: "W1",
                        batting: {
                            loggedGames: 1,
                            PA: 20,
                            AB: 18,
                            H: 9,
                            HR: 2,
                            BB: 2,
                            AVG: ".500",
                            OBP: ".550",
                            SLG: ".833",
                            OPS: "1.383",
                        },
                    },
                    games: [
                        {
                            $id: "g1",
                            gameDate: "2026-11-15T20:20:00Z",
                            timeZone: "America/New_York",
                            isHomeGame: true,
                            opponent: "Kirkwood",
                            score: "13",
                            opponentScore: "11",
                            result: "won",
                            seasonName: "Fall 2026",
                            hasLineup: true,
                            hasScore: true,
                        },
                        {
                            $id: "g0",
                            gameDate: "2025-05-04T16:00:00Z",
                            timeZone: "America/New_York",
                            isHomeGame: false,
                            opponent: "Kirkwood",
                            score: "5",
                            opponentScore: "13",
                            result: "lost",
                            seasonName: "Spring 2025",
                            hasLineup: false,
                            hasScore: true,
                        },
                    ],
                }),
            };
        });
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("loads series summary, lineup, our logs, and opponent logs", async () => {
        render(
            <MemoryRouter>
                <MatchupHistoryDrawer
                    opened={true}
                    onClose={jest.fn()}
                    teamId="team1"
                    teamName="Sliders"
                    opponentId="opp1"
                    opponentName="Kirkwood"
                />
            </MemoryRouter>,
        );

        expect(
            await screen.findByTestId("matchup-series-summary"),
        ).toBeInTheDocument();
        expect(screen.getByRole("dialog")).toHaveAttribute(
            "data-drawer-size",
            "95%",
        );
        expect(screen.getByText("1-1")).toBeInTheDocument();
        expect(screen.getByText("9")).toBeInTheDocument();
        expect(screen.getByText("12")).toBeInTheDocument();
        expect(screen.getByText("-3")).toBeInTheDocument();
        expect(screen.getByText("R/G")).toBeInTheDocument();
        expect(screen.getByText("RA/G")).toBeInTheDocument();
        expect(screen.getByText("AVG DIFF")).toBeInTheDocument();
        expect(screen.getByText("Streak: W1")).toBeInTheDocument();
        expect(
            screen.getByTestId("matchup-series-batting"),
        ).toBeInTheDocument();
        expect(screen.getByText(".500")).toBeInTheDocument();
        expect(screen.getByText(".550")).toBeInTheDocument();
        expect(screen.getByText(".833")).toBeInTheDocument();
        expect(screen.getByText("1.383")).toBeInTheDocument();
        expect(screen.getByText("WON 13-11")).toBeInTheDocument();
        expect(screen.getByText("LOST 5-13")).toBeInTheDocument();
        expect(screen.getAllByText("Home").length).toBeGreaterThan(0);
        expect(screen.getByText("Away")).toBeInTheDocument();
        expect(screen.queryByText("Score only")).not.toBeInTheDocument();
        expect(screen.queryByText(/vs Kirkwood/)).not.toBeInTheDocument();
        expect(screen.queryByText(/@ Kirkwood/)).not.toBeInTheDocument();

        // First game has lineup, so Lineup tab is active initially
        expect(await screen.findByTestId("player-chart")).toBeInTheDocument();

        // Switch to Stats
        fireEvent.click(screen.getByText("Stats"));
        expect(screen.getByTestId("our-box-score")).toBeInTheDocument();
        expect(screen.getByTestId("spray-chart")).toBeInTheDocument();

        // Switch to Plays
        fireEvent.click(screen.getByText("Plays"));
        const playLists = screen.getAllByTestId("play-history-list");
        expect(playLists[0]).toBeVisible();
        expect(playLists[1]).not.toBeVisible();

        // Switch to Opponent Logs
        fireEvent.click(screen.getByText("Opponent Logs"));
        expect(screen.getByTestId("opp-box-score")).toBeInTheDocument();
    });

    it("gracefully displays legacy score-only game without logs or lineup", async () => {
        render(
            <MemoryRouter>
                <MatchupHistoryDrawer
                    opened={true}
                    onClose={jest.fn()}
                    teamId="team1"
                    teamName="Sliders"
                    opponentId="opp1"
                    opponentName="Kirkwood"
                />
            </MemoryRouter>,
        );

        const legacyGameCard = await screen.findByTestId("matchup-game-g0");
        fireEvent.click(legacyGameCard);

        await waitFor(() => {
            expect(
                screen.getByText(/No lineup was recorded for this game/i),
            ).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText("Stats"));
        expect(
            screen.getByText(/No stats were recorded for this game/i),
        ).toBeInTheDocument();

        fireEvent.click(screen.getByText("Plays"));
        expect(
            screen.getByText(/No play-by-play game logs were recorded/i),
        ).toBeInTheDocument();
    });
});
