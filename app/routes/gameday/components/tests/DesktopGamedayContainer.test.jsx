import { render, screen, waitFor, fireEvent, within } from "@/utils/test-utils";
import * as gameUpdatesHook from "@/hooks/useGameUpdates";
import * as gameStateHook from "../../hooks/useGameState";

import DesktopGamedayContainer from "../DesktopGamedayContainer";

jest.mock("../DesktopPlayActionDrawer", () => () => (
    <div data-testid="play-drawer" />
));

jest.mock("../SubPlayerDrawer", () => () => (
    <div data-testid="sub-player-modal" />
));

jest.mock("../ScoringModeNudgeDrawer", () => () => (
    <div data-testid="scoring-mode-nudge-drawer" />
));

jest.mock(
    "@/components/MatchupHistoryDrawer",
    () =>
        ({ opened, opponentName, opponentId }) =>
            opened ? (
                <div
                    data-testid="matchup-history-drawer"
                    data-opponent-id={opponentId}
                >
                    Matchups vs {opponentName}
                </div>
            ) : null,
);

export const mockOnboardingTour = jest.fn(
    ({ tourKey, user, alwaysIncludeTargets }) => {
        const hasCompleted = user?.prefs?.onboardingTours?.[tourKey] === true;
        if (hasCompleted) return null;
        return (
            <div
                data-testid={`onboarding-tour-${tourKey}`}
                data-always-include={JSON.stringify(alwaysIncludeTargets)}
            />
        );
    },
);
jest.mock(
    "@/components/OnboardingTour",
    () => (props) => mockOnboardingTour(props),
);

jest.mock(
    "../EditPlayDrawer",
    () =>
        ({ opened }) =>
            opened ? <div data-testid="edit-play-drawer">Edit Play</div> : null,
);

// Mock hooks
jest.mock("react-router", () => ({
    useFetcher: () => ({ submit: jest.fn(), state: "idle" }),
    useLocation: () => ({ hash: "", pathname: "/gameday", search: "" }),
    useNavigate: () => jest.fn(),
    useParams: () => ({ eventId: "game123" }),
    useOutletContext: () => ({ isDesktop: true }),
    Link: ({ to, children, ...props }) => (
        <a href={to} {...props}>
            {children}
        </a>
    ),
}));

jest.mock("@/hooks/useGameUpdates");
jest.mock("../../hooks/useGameState");

describe("DesktopGamedayContainer", () => {
    const mockGame = {
        $id: "game123",
        gameDate: "2023-01-01",
        score: 0,
        opponentScore: 0,
    };
    const mockTeam = { name: "Tigers" };
    const mockPlayerChart = [
        { $id: "p1", firstName: "Alice", lastName: "Smith" },
        { $id: "p2", firstName: "Bob", lastName: "Johnson" },
    ];

    beforeEach(() => {
        jest.clearAllMocks();

        gameUpdatesHook.useGameUpdates.mockReturnValue({
            status: "connected",
        });

        gameStateHook.useGameState.mockReturnValue({
            inning: 1,
            halfInning: "top",
            outs: 0,
            score: 0,
            opponentScore: 0,
            runners: { first: null, second: null, third: null },
            battingOrderIndex: 0,
        });
    });

    it("renders main components", () => {
        render(
            <DesktopGamedayContainer
                game={mockGame}
                playerChart={mockPlayerChart}
                team={mockTeam}
                initialLogs={[]}
                isScorekeeper={true}
            />,
        );

        expect(screen.getAllByText("Opponent")[0]).toBeInTheDocument();
        expect(screen.getByTestId("sub-player-modal")).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: /share page/i }),
        ).toBeInTheDocument();
        // Since we are batting, we expect ActionPad
        expect(screen.getByText("ON BASE")).toBeInTheDocument();
        expect(screen.queryByText("FIELDING CONTROLS")).not.toBeInTheDocument();
    });

    it("renders fielding controls when on defense", () => {
        gameStateHook.useGameState.mockReturnValue({
            inning: 1,
            halfInning: "bottom",
            outs: 0,
            score: 0,
            opponentScore: 0,
            runners: { first: null, second: null, third: null },
            battingOrderIndex: 0,
        });

        render(
            <DesktopGamedayContainer
                game={{ ...mockGame, opponentScoringMode: "Basic" }}
                playerChart={mockPlayerChart}
                team={mockTeam}
                initialLogs={[]}
                isScorekeeper={true}
            />,
        );

        expect(screen.getByText("FIELDING CONTROLS")).toBeInTheDocument();
        expect(screen.queryByText("ON BASE")).not.toBeInTheDocument();
    });

    it("switches tabs correctly", async () => {
        render(
            <DesktopGamedayContainer
                game={mockGame}
                playerChart={mockPlayerChart}
                team={mockTeam}
                initialLogs={[]}
            />,
        );

        // Click on 'Box Score' tab
        const boxScoreTab = screen.getByText("Box Score");
        fireEvent.click(boxScoreTab);

        await waitFor(() => {
            expect(screen.getByText("TOTALS")).toBeVisible();
        });

        // Click on 'Spray Chart' tab
        const sprayChartTab = screen.getByRole("tab", { name: "Spray Chart" });
        fireEvent.click(sprayChartTab);

        await waitFor(() => {
            expect(screen.getByText("Legend")).toBeVisible();
        });
    });

    describe("Achievements integration", () => {
        const mockAchievements = [
            {
                $id: "ua1",
                userId: "p1",
                achievementId: "ach1",
                $createdAt: "2024-01-01T12:00:00Z",
                achievement: {
                    name: "Power Hitter",
                    rarity: "epic",
                    description: "Hit a HR",
                },
            },
        ];

        it("shows Achievements tab when game is final", () => {
            render(
                <DesktopGamedayContainer
                    game={mockGame}
                    gameFinal={true}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    achievements={[]}
                />,
            );

            expect(screen.getByText("Achievements")).toBeInTheDocument();
        });

        it("renders empty state when no achievements were earned", async () => {
            render(
                <DesktopGamedayContainer
                    game={mockGame}
                    gameFinal={true}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    achievements={[]}
                />,
            );

            fireEvent.click(screen.getByText("Achievements"));

            await waitFor(() => {
                expect(
                    screen.getByText(/No achievements earned yet/i),
                ).toBeVisible();
            });
        });

        it("renders achievement cards with player names", async () => {
            render(
                <DesktopGamedayContainer
                    game={mockGame}
                    gameFinal={true}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    achievements={mockAchievements}
                    players={mockPlayerChart}
                />,
            );

            fireEvent.click(screen.getByText("Achievements"));

            await waitFor(() => {
                const panel = screen.getByRole("tabpanel");
                expect(within(panel).getByText("Power Hitter")).toBeVisible();
                expect(within(panel).getByText("Alice Smith")).toBeVisible();
            });
        });
    });

    describe("Edit Play integration", () => {
        const mockLogs = [
            {
                $id: "log1",
                description: "Alice Smith singles",
                eventType: "single",
                rbi: 0,
                outsOnPlay: 0,
                inning: 1,
                halfInning: "top",
                baseState: "{}",
            },
        ];

        it("opens the EditPlayDrawer when onEditPlay is triggered from history list", async () => {
            render(
                <DesktopGamedayContainer
                    game={mockGame}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={mockLogs}
                    isScorekeeper={true}
                />,
            );

            // Go to Plays tab
            fireEvent.click(screen.getByText("Plays"));

            // Find the edit button (pencil icon)
            const editBtn = await screen.findByRole("button", {
                name: /edit play/i,
            });
            fireEvent.click(editBtn);

            // Verify drawer content (title is in EditPlayDrawer)
            expect(await screen.findByText("Edit Play")).toBeInTheDocument();
        });
    });

    describe("Empty lineup UI features", () => {
        it("renders page header and Lineup Required card, and shows Create Lineup CTA for scorekeepers", () => {
            render(
                <DesktopGamedayContainer
                    game={mockGame}
                    playerChart={[]}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );

            // Verify header remains visible
            expect(screen.getByText("Scoring & Stats")).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: "Back" }),
            ).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: /share page/i }),
            ).toBeInTheDocument();

            // Verify Lineup Required notice and Create Lineup button
            expect(screen.getByText("Lineup Required")).toBeInTheDocument();
            expect(
                screen.getByText("You must create a lineup before scoring."),
            ).toBeInTheDocument();

            const createLineupBtn = screen.getByRole("link", {
                name: /create lineup/i,
            });
            expect(createLineupBtn).toBeInTheDocument();
            expect(createLineupBtn).toHaveAttribute(
                "href",
                "/events/game123/lineup",
            );
        });

        it("renders page header and Lineup Required card, but hides Create Lineup CTA for non-scorekeepers", () => {
            render(
                <DesktopGamedayContainer
                    game={mockGame}
                    playerChart={[]}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={false}
                />,
            );

            // Verify header remains visible
            expect(screen.getByText("Scoring & Stats")).toBeInTheDocument();

            // Verify Lineup Required notice
            expect(screen.getByText("Lineup Required")).toBeInTheDocument();
            expect(
                screen.queryByRole("link", { name: /create lineup/i }),
            ).not.toBeInTheDocument();
        });
    });

    describe("LastPlayCard rendering", () => {
        const mockLogs = [
            {
                $id: "log1",
                description: "Alice Smith singles",
                eventType: "single",
                rbi: 0,
                outsOnPlay: 0,
                inning: 1,
                halfInning: "top",
                baseState: "{}",
            },
        ];

        it("renders LastPlayCard when batting", () => {
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "top",
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });

            render(
                <DesktopGamedayContainer
                    game={mockGame}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={mockLogs}
                    isScorekeeper={true}
                />,
            );

            expect(screen.getByText("Last Play")).toBeInTheDocument();
            expect(
                screen.getAllByText("Alice Smith singles").length,
            ).toBeGreaterThan(0);
        });

        it("renders LastPlayCard when on defense", () => {
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "bottom",
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });

            render(
                <DesktopGamedayContainer
                    game={mockGame}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={mockLogs}
                    isScorekeeper={true}
                />,
            );

            expect(screen.getByText("Last Play")).toBeInTheDocument();
            expect(
                screen.getAllByText("Alice Smith singles").length,
            ).toBeGreaterThan(0);
        });
    });

    describe("OnboardingTour integration", () => {
        it("renders opponent OnboardingTour when scorekeeper is on defense (opponent batting)", () => {
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "top", // top is opponent batting for home team
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });

            render(
                <DesktopGamedayContainer
                    game={{ ...mockGame, isHomeGame: true }}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );

            expect(
                screen.getByTestId("onboarding-tour-gameday_opponent"),
            ).toBeInTheDocument();
        });

        it("renders scoring flow OnboardingTour when batting", () => {
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "bottom", // bottom is our batting for home team
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });

            render(
                <DesktopGamedayContainer
                    game={{ ...mockGame, isHomeGame: true }}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );

            expect(
                screen.getByTestId("onboarding-tour-gameday_scoring_flow"),
            ).toBeInTheDocument();
        });

        it("does not render scoring flow OnboardingTour when batting if already completed", () => {
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "bottom",
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });

            render(
                <DesktopGamedayContainer
                    game={{ ...mockGame, isHomeGame: true }}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                    user={{
                        prefs: {
                            onboardingTours: { gameday_scoring_flow: true },
                        },
                    }}
                />,
            );

            expect(
                screen.queryByTestId("onboarding-tour-gameday_scoring_flow"),
            ).not.toBeInTheDocument();
        });

        it("includes .tour-last-play-card in alwaysIncludeTargets for scoring flow tour", () => {
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "bottom",
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });

            render(
                <DesktopGamedayContainer
                    game={{ ...mockGame, isHomeGame: true }}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );

            const tourElement = screen.getByTestId(
                "onboarding-tour-gameday_scoring_flow",
            );
            expect(tourElement).toBeInTheDocument();

            const alwaysInclude = JSON.parse(
                tourElement.getAttribute("data-always-include"),
            );
            expect(alwaysInclude).toContain(".tour-last-play-card");
            expect(alwaysInclude).toContain(".tour-action-1b");
            expect(alwaysInclude).toContain(".tour-confirm-play-btn");
        });
    });

    describe("Layout Rendering", () => {
        it("renders DefenseCard when team is on defense (opponent batting)", () => {
            // Team is home and it's top of the inning -> Opponent is batting (we are on defense)
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "top",
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });

            render(
                <DesktopGamedayContainer
                    game={{
                        ...mockGame,
                        isHomeGame: true,
                        opponentScoringMode: "Basic",
                    }}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );

            // Defense card should render team name and ON DEFENSE
            expect(screen.getByText("ON DEFENSE")).toBeInTheDocument();
            expect(
                screen.queryByText("CURRENT BATTER"),
            ).not.toBeInTheDocument();
            expect(screen.queryByText("UP NEXT")).not.toBeInTheDocument();
        });

        it("renders CurrentBatterCard and UpNextCard when team is batting", () => {
            // Team is home and it's bottom of the inning -> We are batting
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "bottom",
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });

            render(
                <DesktopGamedayContainer
                    game={{ ...mockGame, isHomeGame: true }}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );

            // Batting cards should render
            expect(screen.queryByText("ON DEFENSE")).not.toBeInTheDocument();
            expect(screen.getByText("CURRENT BATTER")).toBeInTheDocument();
            expect(screen.getByText("UP NEXT")).toBeInTheDocument();
        });
    });
    describe("ScoringModeNudgeDrawer integration", () => {
        // Home game setup: opponent bats in top half-inning, we bat in bottom.
        const homeGame = { ...mockGame, isHomeGame: true };
        const opponentLog = {
            $id: "opp1",
            halfInning: "top",
            inning: 1,
            eventType: "strikeout",
            outsOnPlay: 1,
            rbi: 0,
            baseState: "{}",
        };

        beforeEach(() => {
            // Put the state in: inning 1, top half (opponent batting for home team)
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "top",
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });
        });

        it("renders the nudge drawer when inning 1, opponent batting, no opponent logs, and isScorekeeper", () => {
            render(
                <DesktopGamedayContainer
                    game={homeGame}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );
            expect(
                screen.getByTestId("scoring-mode-nudge-drawer"),
            ).toBeInTheDocument();
        });

        it("does not render the nudge drawer when the game is final", () => {
            render(
                <DesktopGamedayContainer
                    game={homeGame}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                    gameFinal={true}
                />,
            );
            expect(
                screen.queryByTestId("scoring-mode-nudge-drawer"),
            ).not.toBeInTheDocument();
        });

        it("does not render the nudge drawer when our team is batting", () => {
            gameStateHook.useGameState.mockReturnValue({
                inning: 1,
                halfInning: "bottom", // bottom = our batting for home team
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });
            render(
                <DesktopGamedayContainer
                    game={homeGame}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );
            expect(
                screen.queryByTestId("scoring-mode-nudge-drawer"),
            ).not.toBeInTheDocument();
        });

        it("does not render the nudge drawer when it is not inning 1", () => {
            gameStateHook.useGameState.mockReturnValue({
                inning: 2,
                halfInning: "top",
                outs: 0,
                score: 0,
                opponentScore: 0,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });
            render(
                <DesktopGamedayContainer
                    game={homeGame}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );
            expect(
                screen.queryByTestId("scoring-mode-nudge-drawer"),
            ).not.toBeInTheDocument();
        });

        it("does not render the nudge drawer when opponent logs already exist", () => {
            render(
                <DesktopGamedayContainer
                    game={homeGame}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[opponentLog]}
                    isScorekeeper={true}
                />,
            );
            expect(
                screen.queryByTestId("scoring-mode-nudge-drawer"),
            ).not.toBeInTheDocument();
        });

        it("does not render the nudge drawer for non-scorekeepers", () => {
            render(
                <DesktopGamedayContainer
                    game={homeGame}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    isScorekeeper={false}
                />,
            );
            expect(
                screen.queryByTestId("scoring-mode-nudge-drawer"),
            ).not.toBeInTheDocument();
        });
    });

    describe("Default team selection in stats when game is final", () => {
        it("defaults box score and spray chart to user's team when game is final even if opponent was batting", async () => {
            gameStateHook.useGameState.mockReturnValue({
                inning: 7,
                halfInning: "top",
                outs: 3,
                score: 11,
                opponentScore: 21,
                runners: { first: null, second: null, third: null },
                battingOrderIndex: 0,
            });

            render(
                <DesktopGamedayContainer
                    game={{
                        ...mockGame,
                        opponent: "Edgewood",
                        isHomeGame: true,
                    }}
                    playerChart={mockPlayerChart}
                    team={mockTeam}
                    initialLogs={[]}
                    gameFinal={true}
                    isScorekeeper={false}
                />,
            );

            // Switch to Box Score tab
            const boxScoreTab = screen.getByText("Box Score");
            fireEvent.click(boxScoreTab);

            const userRadios = screen.getAllByRole("radio", {
                name: mockTeam.name,
            });
            const oppRadios = screen.getAllByRole("radio", {
                name: "Edgewood",
            });

            userRadios.forEach((radio) => {
                expect(radio).toBeChecked();
            });
            oppRadios.forEach((radio) => {
                expect(radio).not.toBeChecked();
            });
        });
    });

    describe("Matchup History Drawer", () => {
        it("opens MatchupHistoryDrawer from GamedayMenu when game.opponentId is present", async () => {
            render(
                <DesktopGamedayContainer
                    game={{
                        ...mockGame,
                        teamId: "team1",
                        opponent: "Kirkwood",
                        opponentId: "opp1",
                    }}
                    playerChart={mockPlayerChart}
                    team={{ ...mockTeam, $id: "team1" }}
                    initialLogs={[]}
                    isScorekeeper={true}
                />,
            );

            fireEvent.click(screen.getByTestId("menu-target-icon"));
            fireEvent.click(await screen.findByText("Previous Matchups"));

            const drawer = screen.getByTestId("matchup-history-drawer");
            expect(drawer).toHaveTextContent("Matchups vs Kirkwood");
            expect(drawer).toHaveAttribute("data-opponent-id", "opp1");
        });
    });
});
