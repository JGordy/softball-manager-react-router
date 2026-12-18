import { MemoryRouter } from "react-router";
import { render, screen, fireEvent } from "@/utils/test-utils";
import EventsGameList from "../EventsGameList";

describe("EventsGameList", () => {
    const teamsById = {
        team1: { $id: "team1", name: "O.P. Sliders", isManager: true },
        team2: { $id: "team2", name: "Field Testers", isManager: false },
    };

    it("renders empty state when games array is empty", () => {
        render(
            <MemoryRouter>
                <EventsGameList games={[]} variant="upcoming" />
            </MemoryRouter>,
        );

        expect(
            screen.getByText("No games currently listed."),
        ).toBeInTheDocument();
    });

    it("renders upcoming games with attendance on all and lineup/location only on nextGameIds", () => {
        const upcomingGames = [
            {
                $id: "g1",
                teamId: "team1",
                opponent: "Kirkwood",
                gameDate: "2027-05-01T18:00:00.000Z",
                timeZone: "UTC",
                hasLineup: false,
            },
            {
                $id: "g2",
                teamId: "team1",
                opponent: "East Lake",
                gameDate: "2027-05-08T18:00:00.000Z",
                timeZone: "UTC",
                hasLineup: false,
            },
            {
                $id: "g3",
                teamId: "team2",
                opponent: "Those Guys",
                gameDate: "2027-05-02T18:00:00.000Z",
                timeZone: "UTC",
                hasLineup: false,
            },
        ];

        const onRsvpClick = jest.fn();

        render(
            <MemoryRouter>
                <EventsGameList
                    games={upcomingGames}
                    variant="upcoming"
                    teamsById={teamsById}
                    attendanceMap={{ g1: "accepted", g2: "declined" }}
                    nextGameIds={new Set(["g1", "g3"])}
                    onRsvpClick={onRsvpClick}
                />
            </MemoryRouter>,
        );

        // Attendance buttons on all 3 upcoming cards
        const attendingBtn = screen.getByRole("button", { name: "Attending" });
        const notAttendingBtn = screen.getByRole("button", {
            name: "Not Attending",
        });
        const rsvpBtn = screen.getByRole("button", { name: "RSVP" });

        expect(attendingBtn).toBeInTheDocument();
        expect(notAttendingBtn).toBeInTheDocument();
        expect(rsvpBtn).toBeInTheDocument();

        // Only 1 Create Lineup (team1's next game g1) and 1 View Details (team2's next game g3)
        expect(screen.getAllByText("Create Lineup")).toHaveLength(1);
        expect(screen.getAllByText("View Details")).toHaveLength(1);

        // Only 2 Venue location pins (for g1 and g3, not g2)
        expect(
            screen.getAllByRole("button", { name: "Venue location" }),
        ).toHaveLength(2);

        fireEvent.click(notAttendingBtn);
        expect(onRsvpClick).toHaveBeenCalledWith(upcomingGames[1]);
    });

    it("renders past games with Recap, Awards, and Share actions on every card", () => {
        const pastGames = [
            {
                $id: "p1",
                teamId: "team1",
                opponent: "Trinity Blue",
                gameDate: "2026-06-22T18:00:00.000Z",
                timeZone: "UTC",
                result: "lost",
                score: 8,
                opponentScore: 19,
            },
            {
                $id: "p2",
                teamId: "team2",
                opponent: "Trinity Gold",
                gameDate: "2026-06-15T18:00:00.000Z",
                timeZone: "UTC",
                result: "won",
                score: 15,
                opponentScore: 14,
            },
        ];

        render(
            <MemoryRouter>
                <EventsGameList
                    games={pastGames}
                    variant="past"
                    teamsById={teamsById}
                />
            </MemoryRouter>,
        );

        expect(screen.getAllByText("Recap")).toHaveLength(2);
        expect(screen.getAllByText("See Awards")).toHaveLength(2);
        expect(
            screen.getAllByRole("button", { name: "Share match result" }),
        ).toHaveLength(2);
    });
});
