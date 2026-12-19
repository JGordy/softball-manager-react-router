import { useState, useMemo } from "react";
import getGames from "@/utils/getGames";

/**
 * Hook to manage team filtering, game lists, and next-game detection for /events.
 *
 * @param {Object} params
 * @param {Object} params.teams - Object with `managing` and `playing` team arrays
 * @returns {Object} Derived events state and filter handlers
 */
export function useEventsData({ teams }) {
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

    const [filterId, setFilterId] = useState("all");
    const [showFilters, setShowFilters] = useState(false);

    const { futureGames, pastGames } = useMemo(() => {
        const split = getGames({ teams: teamsData });
        return {
            futureGames: split.futureGames || [],
            pastGames: split.pastGames || [],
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
