import { MemoryRouter } from "react-router";
import { render, screen, fireEvent } from "@/utils/test-utils";
import { UpcomingEventCard, MostRecentGameCard } from "./EventCards";

describe("EventCards", () => {
    const managerTeam = {
        $id: "team-1",
        name: "Ormewood Park Sliders",
        primaryColor: "#580000",
        isManager: true,
    };

    const playerTeam = {
        ...managerTeam,
        isManager: false,
    };

    const baseUpcomingGame = {
        $id: "game-101",
        opponent: "East Atlanta",
        gameDate: "2027-06-15T19:45:00.000Z",
        timeZone: "UTC",
        eventType: "game",
        location: "Coan Park",
    };

    describe("UpcomingEventCard", () => {
        it("returns null when game is not provided", () => {
            const { container } = render(
                <MemoryRouter>
                    <UpcomingEventCard game={null} />
                </MemoryRouter>,
            );
            expect(container.querySelector("a")).toBeNull();
        });

        it("derives Edit Lineup from playerChart when hasLineup is not pre-computed", () => {
            render(
                <MemoryRouter>
                    <UpcomingEventCard
                        game={{
                            ...baseUpcomingGame,
                            playerChart: '[{"playerId":"p1"}]',
                        }}
                        activeTeam={managerTeam}
                        onRsvpClick={jest.fn()}
                    />
                </MemoryRouter>,
            );

            expect(screen.getByText("Edit Lineup")).toBeInTheDocument();
        });

        it("renders View Details for non-managers", () => {
            render(
                <MemoryRouter>
                    <UpcomingEventCard
                        game={baseUpcomingGame}
                        activeTeam={playerTeam}
                        onRsvpClick={jest.fn()}
                    />
                </MemoryRouter>,
            );

            expect(screen.getByText("View Details")).toBeInTheDocument();
            expect(screen.queryByText("Create Lineup")).not.toBeInTheDocument();
        });

        it("omits RSVP button when onRsvpClick is not provided", () => {
            render(
                <MemoryRouter>
                    <UpcomingEventCard
                        game={baseUpcomingGame}
                        activeTeam={managerTeam}
                    />
                </MemoryRouter>,
            );

            expect(
                screen.queryByRole("button", { name: "RSVP" }),
            ).not.toBeInTheDocument();
            expect(screen.getByText("Create Lineup")).toBeInTheDocument();
        });

        it("hides action bar for practice events", () => {
            render(
                <MemoryRouter>
                    <UpcomingEventCard
                        game={{ ...baseUpcomingGame, eventType: "practice" }}
                        activeTeam={managerTeam}
                        onRsvpClick={jest.fn()}
                    />
                </MemoryRouter>,
            );

            expect(
                screen.getByText("Ormewood Park Sliders Practice"),
            ).toBeInTheDocument();
            expect(screen.queryByText("Create Lineup")).not.toBeInTheDocument();
            expect(
                screen.queryByRole("button", { name: "RSVP" }),
            ).not.toBeInTheDocument();
            expect(
                screen.queryByRole("button", { name: "Venue location" }),
            ).not.toBeInTheDocument();
        });

        it("supports game.id fallback and invalid gameDate safely", () => {
            render(
                <MemoryRouter>
                    <UpcomingEventCard
                        game={{
                            id: "legacy-id",
                            opponent: "Kirkwood",
                            gameDate: "invalid-date",
                        }}
                        activeTeam={managerTeam}
                    />
                </MemoryRouter>,
            );

            expect(screen.queryByText(/NaN/i)).not.toBeInTheDocument();
            expect(
                screen.getByRole("link", {
                    name: /view details for ormewood park sliders @ kirkwood/i,
                }),
            ).toHaveAttribute("href", "/events/legacy-id");
        });
    });

    describe("MostRecentGameCard", () => {
        const pastGame = {
            $id: "game-202",
            opponent: "Edgewood",
            gameDate: "2026-06-01T17:15:00.000Z",
            timeZone: "UTC",
            score: 12,
            opponentScore: 10,
            result: "won",
            eventType: "game",
        };

        it("renders WON badge and soft light-variant action buttons when softActions is true", () => {
            render(
                <MemoryRouter>
                    <MostRecentGameCard
                        game={pastGame}
                        activeTeam={managerTeam}
                        showTeamColor
                        softActions
                    />
                </MemoryRouter>,
            );

            expect(screen.getByText("WON 12-10")).toBeInTheDocument();
            expect(screen.getByRole("link", { name: "Recap" })).toHaveAttribute(
                "data-variant",
                "light",
            );
            expect(
                screen.getByRole("link", { name: "See Awards" }),
            ).toHaveAttribute("data-variant", "light");
            expect(
                screen.getByRole("button", { name: "Share match result" }),
            ).toHaveAttribute("data-variant", "light");
        });

        it("hides result badge and action bar for past practice events", () => {
            render(
                <MemoryRouter>
                    <MostRecentGameCard
                        game={{ ...pastGame, eventType: "practice" }}
                        activeTeam={managerTeam}
                    />
                </MemoryRouter>,
            );

            expect(screen.queryByText("WON 12-10")).not.toBeInTheDocument();
            expect(screen.queryByText("Recap")).not.toBeInTheDocument();
        });

        it("copies share link to clipboard when navigator.share is unavailable", () => {
            const writeText = jest.fn().mockResolvedValue(undefined);
            Object.assign(navigator, {
                clipboard: { writeText },
                share: undefined,
            });

            render(
                <MemoryRouter>
                    <MostRecentGameCard
                        game={pastGame}
                        activeTeam={managerTeam}
                    />
                </MemoryRouter>,
            );

            fireEvent.click(
                screen.getByRole("button", { name: "Share match result" }),
            );
            expect(writeText).toHaveBeenCalledWith(
                expect.stringContaining("/events/game-202"),
            );
        });
    });
});
