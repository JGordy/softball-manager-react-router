import { renderHook, act } from "@testing-library/react";
import { useEventsData } from "../useEventsData";
import * as getGamesUtils from "@/utils/getGames";

jest.mock("@/utils/getGames");

describe("useEventsData Hook", () => {
    const mockTeams = {
        managing: [{ $id: "team1", name: "Team 1" }],
        playing: [{ $id: "team2", name: "Team 2" }],
    };

    const mockAttendance = [
        { gameId: "g1", status: "accepted" },
        { gameId: "g2", status: "tentative" },
    ];

    beforeEach(() => {
        jest.clearAllMocks();
        getGamesUtils.default.mockReturnValue({
            futureGames: [
                {
                    $id: "g1",
                    name: "Future 1",
                    teamId: "team1",
                    playerChart: '[{"playerId":"p1"}]',
                },
                {
                    $id: "g1b",
                    name: "Future 1b",
                    teamId: "team1",
                    playerChart: "[]",
                },
                {
                    $id: "g2",
                    name: "Future 2",
                    teamId: "team2",
                    playerChart: null,
                },
            ],
            pastGames: [{ $id: "g3", name: "Past 1", teamId: "team1" }],
        });
    });

    it("initializes with default values, computed games, teamsById, attendanceMap, and nextGameIds", () => {
        const { result } = renderHook(() =>
            useEventsData({ teams: mockTeams, attendance: mockAttendance }),
        );

        expect(result.current.filterId).toBe("all");
        expect(result.current.showFilters).toBe(false);
        expect(result.current.filteredFutureGames).toHaveLength(3);
        expect(result.current.filteredPastGames).toHaveLength(1);
        expect(result.current.hasFutureGames).toBe(true);
        expect(result.current.teamsData).toHaveLength(2);

        // teamsById preserves isManager
        expect(result.current.teamsById.team1.isManager).toBe(true);
        expect(result.current.teamsById.team2.isManager).toBe(false);

        // attendanceMap maps gameId -> status
        expect(result.current.attendanceMap).toEqual({
            g1: "accepted",
            g2: "tentative",
        });

        // nextGameIds includes only the earliest non-practice game per team
        expect(result.current.nextGameIds.has("g1")).toBe(true);
        expect(result.current.nextGameIds.has("g1b")).toBe(false);
        expect(result.current.nextGameIds.has("g2")).toBe(true);

        // hasLineup is derived from playerChart
        expect(result.current.filteredFutureGames[0].hasLineup).toBe(true);
        expect(result.current.filteredFutureGames[1].hasLineup).toBe(false);
        expect(result.current.filteredFutureGames[2].hasLineup).toBe(false);
    });

    it("skips practices when determining nextGameIds per team", () => {
        getGamesUtils.default.mockReturnValue({
            futureGames: [
                {
                    $id: "p1",
                    teamId: "team1",
                    eventType: "practice",
                },
                {
                    $id: "g1",
                    teamId: "team1",
                    eventType: "game",
                },
            ],
            pastGames: [],
        });

        const { result } = renderHook(() =>
            useEventsData({ teams: mockTeams }),
        );

        expect(result.current.nextGameIds.has("p1")).toBe(false);
        expect(result.current.nextGameIds.has("g1")).toBe(true);
    });

    it("filters games when filterId changes", () => {
        const { result } = renderHook(() =>
            useEventsData({ teams: mockTeams }),
        );

        act(() => {
            result.current.onFilterChange("team1");
        });

        expect(result.current.filterId).toBe("team1");
        expect(result.current.filteredFutureGames).toHaveLength(2);
        expect(result.current.filteredFutureGames[0].$id).toBe("g1");
        expect(result.current.filteredPastGames).toHaveLength(1);
        expect(result.current.showFilters).toBe(false);
    });

    it("toggles showFilters state", () => {
        const { result } = renderHook(() =>
            useEventsData({ teams: mockTeams }),
        );

        act(() => {
            result.current.onToggleFilters();
        });
        expect(result.current.showFilters).toBe(true);

        act(() => {
            result.current.onCloseFilters();
        });
        expect(result.current.showFilters).toBe(false);
    });

    it("updates hasFutureGames correctly", () => {
        getGamesUtils.default.mockReturnValue({
            futureGames: [],
            pastGames: [],
        });

        const { result } = renderHook(() =>
            useEventsData({ teams: mockTeams }),
        );
        expect(result.current.hasFutureGames).toBe(false);
    });
});
