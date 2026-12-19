import { renderHook, act } from "@testing-library/react";
import useRsvpDrawer from "../useRsvpDrawer";

describe("useRsvpDrawer Hook", () => {
    const attendance = [
        { gameId: "g1", status: "accepted" },
        { gameId: "g2", status: "tentative" },
    ];

    it("builds attendanceMap and initializes closed drawer props", () => {
        const { result } = renderHook(() =>
            useRsvpDrawer({
                attendance,
                user: { $id: "u1" },
                fallbackTeamId: "t-fallback",
            }),
        );

        expect(result.current.attendanceMap).toEqual({
            g1: "accepted",
            g2: "tentative",
        });
        expect(result.current.effectiveUserId).toBe("u1");
        expect(result.current.rsvpDrawerProps.opened).toBe(false);
        expect(result.current.rsvpDrawerProps.game).toBeNull();
        expect(result.current.rsvpDrawerProps.teamId).toBe("t-fallback");
    });

    it("opens and closes drawer for a selected game while preserving initialStatus", () => {
        const { result } = renderHook(() =>
            useRsvpDrawer({
                attendance,
                userId: "u2",
            }),
        );

        act(() => {
            result.current.openRsvp({ $id: "g1", teamId: "team-1" });
        });

        expect(result.current.rsvpDrawerProps.opened).toBe(true);
        expect(result.current.rsvpDrawerProps.teamId).toBe("team-1");
        expect(result.current.rsvpDrawerProps.initialStatus).toBe("accepted");

        act(() => {
            result.current.rsvpDrawerProps.onClose();
        });

        expect(result.current.rsvpDrawerProps.opened).toBe(false);
        expect(result.current.rsvpDrawerProps.game).toEqual({
            $id: "g1",
            teamId: "team-1",
        });
    });

    it("supports game.id fallback and fallbackTeamId when rsvpGame.teamId is absent", () => {
        const { result } = renderHook(() =>
            useRsvpDrawer({
                attendance,
                user: { $id: "user-from-obj" },
                fallbackTeamId: "team-fallback",
            }),
        );

        act(() => {
            result.current.openRsvp({ id: "g2" });
        });

        expect(result.current.rsvpDrawerProps.userId).toBe("user-from-obj");
        expect(result.current.rsvpDrawerProps.teamId).toBe("team-fallback");
        expect(result.current.rsvpDrawerProps.initialStatus).toBe("tentative");
    });
});
