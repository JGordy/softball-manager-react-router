import { useMemo, useState } from "react";

/**
 * Manages RSVP attendance lookup and AvailabilityPromptDrawer state.
 *
 * @param {Object} params
 * @param {Array} [params.attendance=[]] - User attendance records
 * @param {Object} [params.user] - Current user object
 * @param {string} [params.userId] - Current user ID fallback
 * @param {string} [params.fallbackTeamId] - Team ID fallback when game.teamId is absent
 * @returns {{
 *   attendanceMap: Object,
 *   effectiveUserId: string|undefined,
 *   openRsvp: (game: Object) => void,
 *   rsvpDrawerProps: Object,
 * }}
 */
export default function useRsvpDrawer({
    attendance = [],
    user,
    userId,
    fallbackTeamId,
} = {}) {
    const [rsvpGame, setRsvpGame] = useState(null);
    const [opened, setOpened] = useState(false);

    const attendanceMap = useMemo(() => {
        const map = {};
        (attendance || []).forEach((item) => {
            if (item?.gameId) {
                map[item.gameId] = item.status;
            }
        });
        return map;
    }, [attendance]);

    const openRsvp = (game) => {
        setRsvpGame(game);
        setOpened(true);
    };

    const effectiveUserId = userId || user?.$id;
    const gameId = rsvpGame?.$id || rsvpGame?.id;

    return {
        attendanceMap,
        effectiveUserId,
        openRsvp,
        rsvpDrawerProps: {
            opened,
            onClose: () => setOpened(false),
            game: rsvpGame,
            player: user,
            userId: effectiveUserId,
            teamId: rsvpGame?.teamId || fallbackTeamId,
            initialStatus: gameId ? attendanceMap[gameId] : null,
        },
    };
}
