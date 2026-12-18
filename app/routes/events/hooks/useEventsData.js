import { useState, useMemo } from "react";
import getGames from "@/utils/getGames";

/**
 * Derives whether a game already has a saved lineup.
 * @param {Object} game - Game document
 * @returns {Object} Game object with boolean `hasLineup`
 */
function withLineupStatus(game) {
    return {
        ...game,
        hasLineup:
            typeof game.hasLineup === "boolean"
                ? game.hasLineup
                : !!(
                      game.playerChart &&
                      game.playerChart !== "null" &&
                      game.playerChart !== "[]"
                  ),
    };
}

/**
 * Hook to manage team filtering, game lists, attendance mapping, and next-game detection for /events.
 *
 * @param {Object} params
 * @param {Object} params.teams - Object with `managing` and `playing` team arrays
 * @param {Array} [params.attendance] - User attendance records
 * @returns {Object} Derived events state and filter handlers
 */
export function useEventsData({ teams, attendance = [] }) {
    const teamsData = useMemo(() => {
        return [
            ...(teams?.managing?.map((t) => ({ ...t, isManager: true })) || []),
            ...(teams?.playing?.map((t) => ({ ...t, isManager: false })) || []),
        ];
    }, [teams]);

    const teamsById = useMemo(() => {
        const map = {};
        teamsData.forEach((team) => {
            if (team?.$id) {
                map[team.$id] = team;
            }
        });
        return map;
    }, [teamsData]);

    const attendanceMap = useMemo(() => {
        const map = {};
        (attendance || []).forEach((item) => {
            if (item?.gameId) {
                map[item.gameId] = item.status;
            }
        });
        return map;
    }, [attendance]);

    const [filterId, setFilterId] = useState("all");
    const [showFilters, setShowFilters] = useState(false);

    const { futureGames, pastGames } = useMemo(() => {
        const split = getGames({ teams: teamsData });
        return {
            futureGames: (split.futureGames || []).map(withLineupStatus),
            pastGames: (split.pastGames || []).map(withLineupStatus),
        };
    }, [teamsData]);

    const nextGameIds = useMemo(() => {
        const seenTeams = new Set();
        const ids = new Set();
        futureGames.forEach((game) => {
            if (game.eventType === "practice") return;
            const gameId = game.$id || game.id;
            if (!game.teamId || !gameId || seenTeams.has(game.teamId)) return;
            seenTeams.add(game.teamId);
            ids.add(gameId);
        });
        return ids;
    }, [futureGames]);

    const handleFilterChange = (teamId) => {
        setFilterId(teamId);
        setShowFilters(false);
    };

    const toggleFilters = () => setShowFilters((prev) => !prev);
    const closeFilters = () => setShowFilters(false);

    const filteredFutureGames = useMemo(() => {
        if (filterId === "all") return futureGames;
        return futureGames.filter((game) => game.teamId === filterId);
    }, [filterId, futureGames]);

    const filteredPastGames = useMemo(() => {
        if (filterId === "all") return pastGames;
        return pastGames.filter((game) => game.teamId === filterId);
    }, [filterId, pastGames]);

    return {
        teamsData,
        teamsById,
        attendanceMap,
        nextGameIds,
        filterId,
        showFilters,
        onFilterChange: handleFilterChange,
        onToggleFilters: toggleFilters,
        onCloseFilters: closeFilters,
        filteredFutureGames,
        filteredPastGames,
        hasFutureGames: futureGames.length > 0,
    };
}
