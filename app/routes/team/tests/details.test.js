import { useOutletContext, MemoryRouter } from "react-router";
import { render, screen } from "@/utils/test-utils";

import * as teamsLoaders from "@/loaders/teams";
import * as gamesActions from "@/actions/games";
import * as usersActions from "@/actions/users";
import * as seasonsActions from "@/actions/seasons";
import * as teamsActions from "@/actions/teams";
import * as invitationsActions from "@/actions/invitations";
import { useResponseNotification } from "@/utils/showNotification";
import { mockContext } from "@/utils/mockContext";

import TeamDetails, { loader, action } from "../details";

jest.mock("react-router", () => ({
    ...jest.requireActual("react-router"),
    useOutletContext: jest.fn(),
    useNavigation: jest.fn(() => ({ state: "idle" })),
}));

jest.mock("@/loaders/teams");
jest.mock("@/loaders/guests", () => ({
    getTeamGuestPlayers: jest.fn().mockResolvedValue([]),
}));
jest.mock("@/loaders/opponents", () => ({
    getTeamOpponents: jest.fn().mockResolvedValue([]),
}));
jest.mock("@/actions/games");
jest.mock("@/actions/users");
jest.mock("@/actions/seasons");
jest.mock("@/actions/teams");
jest.mock("@/actions/invitations");
jest.mock("@/actions/guests", () => ({
    convertGuestToMember: jest.fn().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/opponents", () => ({
    renameOpponent: jest.fn().mockResolvedValue({ success: true }),
    mergeOpponents: jest.fn().mockResolvedValue({ success: true }),
}));
jest.mock("@/utils/showNotification");
jest.mock("@/utils/appwrite/server", () => ({
    __esModule: true,
    createSessionClient: jest.fn().mockResolvedValue({ tablesDB: {} }),
}));

jest.mock("../components/PlayerList", () => () => (
    <div data-testid="player-list" />
));
jest.mock("../components/SeasonList", () => () => (
    <div data-testid="season-list" />
));
jest.mock("../components/GamesList", () => () => (
    <div data-testid="games-list" />
));
jest.mock("../components/TeamMenu", () => () => (
    <div data-testid="team-menu" />
));
jest.mock("@/components/BackButton", () => () => (
    <div data-testid="back-button" />
));
jest.mock("../components/MobileTeamDetails", () => (props) => (
    <div data-testid="mobile-team-details" data-tab={props.tab} />
));
jest.mock("../components/DesktopTeamDetails", () => () => (
    <div data-testid="desktop-team-details" />
));
jest.mock("@/components/OnboardingTour", () => () => (
    <div data-testid="onboarding-tour" />
));

describe("TeamDetails Route", () => {
    const originalEnv = process.env;

    beforeAll(() => {
        process.env = { ...originalEnv };
        process.env.APPWRITE_ENDPOINT = "http://localhost/v1";
        process.env.APPWRITE_PROJECT_ID = "test";
    });

    afterAll(() => {
        process.env = originalEnv;
    });

    const mockUser = { $id: "user1", firstName: "John", lastName: "Doe" };
    const mockTeam = {
        $id: "team1",
        name: "Test Team",
        leagueName: "Test League",
        primaryColor: "blue",
        seasons: [
            {
                $id: "season1",
                name: "Season 1",
                games: [{ $id: "game1" }],
            },
        ],
    };
    const mockLoaderData = {
        teamData: mockTeam,
        players: [{ $id: "player1", firstName: "Player", lastName: "One" }],
        managerIds: ["user1"],
        ownerIds: ["user1"],
        teamLogs: [],
    };

    beforeEach(() => {
        jest.clearAllMocks();
        useOutletContext.mockReturnValue({
            user: mockUser,
            isDesktop: true,
            isAuthenticated: true,
        });
    });

    describe("loader", () => {
        it("calls getTeamById with correct params", async () => {
            const params = { teamId: "team1" };
            const request = { url: "http://localhost/team/team1" };
            await loader({ params, request, context: mockContext });
            expect(teamsLoaders.getTeamById).toHaveBeenCalledWith({
                teamId: "team1",
                client: expect.any(Object),
            });
        });
    });

    describe("action", () => {
        const params = { teamId: "team1" };

        it("calls createPlayer for add-player action", async () => {
            const formData = new FormData();
            formData.append("_action", "add-player");
            formData.append("name", "New Player");
            const request = {
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            await action({ request, params, context: mockContext });
            expect(usersActions.createPlayer).toHaveBeenCalledWith(
                expect.objectContaining({
                    values: expect.objectContaining({ name: "New Player" }),
                    teamId: "team1",
                    client: expect.any(Object),
                }),
            );
        });

        it("calls updatePreferences for update-preferences action", async () => {
            const formData = new FormData();
            formData.append("_action", "update-preferences");
            formData.append("maxMaleBatters", "3");
            formData.append("lineupStrategy", "best_first");
            const request = {
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            await action({ request, params, context: mockContext });
            expect(teamsActions.updatePreferences).toHaveBeenCalledWith(
                expect.objectContaining({
                    teamId: "team1",
                    prefs: expect.objectContaining({
                        maxMaleBatters: "3",
                        lineupStrategy: "best_first",
                    }),
                }),
            );
        });

        it("calls updatePlayerLabels for update-player-labels action via json", async () => {
            const request = {
                json: () =>
                    Promise.resolve({
                        _action: "update-player-labels",
                        labels: { player1: ["Power"] },
                    }),
                url: "http://localhost/team/team1",
                headers: { get: () => "application/json" },
            };

            await action({ request, params, context: mockContext });
            expect(teamsActions.updatePlayerLabels).toHaveBeenCalledWith(
                expect.objectContaining({
                    teamId: "team1",
                    values: { labels: { player1: ["Power"] } },
                    client: expect.any(Object),
                }),
            );
        });

        it("calls invitePlayersServer for invite-player action", async () => {
            const formData = new FormData();
            formData.append("_action", "invite-player");
            formData.append("email", "test@test.com");
            formData.append("name", "Test User");
            const request = {
                url: "http://localhost/team/team1",
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            await action({ request, params, context: mockContext });
            expect(invitationsActions.invitePlayersServer).toHaveBeenCalledWith(
                {
                    players: [{ email: "test@test.com", name: "Test User" }],
                    teamId: "team1",
                    url: "http://localhost/team/team1/accept-invite",
                    client: expect.any(Object),
                },
            );
        });

        it("calls createSeason for add-season action", async () => {
            const formData = new FormData();
            formData.append("_action", "add-season");
            formData.append("name", "New Season");
            const request = {
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            await action({ request, params, context: mockContext });
            expect(seasonsActions.createSeason).toHaveBeenCalledWith(
                expect.objectContaining({
                    values: expect.objectContaining({ name: "New Season" }),
                    teamId: "team1",
                    client: expect.any(Object),
                }),
            );
        });

        it("calls updateTeam for edit-team action", async () => {
            const formData = new FormData();
            formData.append("_action", "edit-team");
            formData.append("name", "Updated Team");
            const request = {
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            await action({ request, params, context: mockContext });
            expect(teamsActions.updateTeam).toHaveBeenCalledWith(
                expect.objectContaining({
                    values: expect.objectContaining({ name: "Updated Team" }),
                    teamId: "team1",
                    client: expect.any(Object),
                }),
            );
        });

        it("calls createSingleGame for add-single-game action", async () => {
            const formData = new FormData();
            formData.append("_action", "add-single-game");
            formData.append("opponent", "Opponent");
            const request = {
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            await action({ request, params, context: mockContext });
            expect(gamesActions.createSingleGame).toHaveBeenCalledWith(
                expect.objectContaining({
                    values: expect.objectContaining({ opponent: "Opponent" }),
                    teamId: "team1",
                    client: expect.any(Object),
                }),
            );
        });

        it("calls convertGuestToMember for convert-guest-player action", async () => {
            const guestsActions = require("@/actions/guests");
            const formData = new FormData();
            formData.append("_action", "convert-guest-player");
            formData.append("guestPlayerId", "guest-1");
            formData.append("email", "guest@example.com");
            formData.append("firstName", "John");
            formData.append("lastName", "Doe");
            formData.append("gender", "Male");

            const request = {
                url: "https://example.com/team/team1",
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            await action({ request, params, context: mockContext });
            expect(guestsActions.convertGuestToMember).toHaveBeenCalledWith(
                expect.objectContaining({
                    guestPlayerId: "guest-1",
                    teamId: "team1",
                    email: "guest@example.com",
                    firstName: "John",
                    lastName: "Doe",
                    gender: "Male",
                }),
            );
        });

        it("calls renameOpponent and mergeOpponents actions", async () => {
            const opponentsActions = require("@/actions/opponents");

            const renameData = new FormData();
            renameData.append("_action", "rename-opponent");
            renameData.append("opponentId", "opp1");
            renameData.append("name", "Kirkwood Hawks");
            await action({
                request: {
                    formData: () => Promise.resolve(renameData),
                    headers: { get: jest.fn() },
                },
                params,
                context: mockContext,
            });
            expect(opponentsActions.renameOpponent).toHaveBeenCalledWith(
                expect.objectContaining({
                    opponentId: "opp1",
                    name: "Kirkwood Hawks",
                    teamId: "team1",
                }),
            );

            const mergeData = new FormData();
            mergeData.append("_action", "merge-opponents");
            mergeData.append("sourceOpponentId", "opp1");
            mergeData.append("targetOpponentId", "opp2");
            await action({
                request: {
                    formData: () => Promise.resolve(mergeData),
                    headers: { get: jest.fn() },
                },
                params,
                context: mockContext,
            });
            expect(opponentsActions.mergeOpponents).toHaveBeenCalledWith(
                expect.objectContaining({
                    sourceOpponentId: "opp1",
                    targetOpponentId: "opp2",
                    teamId: "team1",
                }),
            );
        });

        it("calls updateMemberRole for update-role action", async () => {
            const formData = new FormData();
            formData.append("_action", "update-role");
            formData.append("playerId", "player1");
            formData.append("role", "manager");
            const request = {
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            await action({ request, params, context: mockContext });
            expect(teamsActions.updateMemberRole).toHaveBeenCalledWith(
                expect.objectContaining({
                    values: expect.objectContaining({
                        playerId: "player1",
                        role: "manager",
                    }),
                    teamId: "team1",
                    client: expect.any(Object),
                }),
            );
        });

        it("calls syncInvitedPlayersServer for invite-player-sync JSON action with players", async () => {
            const players = [
                { email: "a@b.com", name: "A", userId: "u1", success: true },
            ];
            const request = {
                url: "http://localhost/team/team1",
                json: () =>
                    Promise.resolve({ _action: "invite-player-sync", players }),
                headers: { get: jest.fn(() => "application/json") },
            };

            await action({ request, params, context: mockContext });
            expect(
                invitationsActions.syncInvitedPlayersServer,
            ).toHaveBeenCalledWith({
                players,
                teamId: "team1",
            });
        });

        it("returns error response for invite-player-sync JSON action with error field", async () => {
            const request = {
                url: "http://localhost/team/team1",
                json: () =>
                    Promise.resolve({
                        _action: "invite-player-sync",
                        error: "Something failed",
                    }),
                headers: { get: jest.fn(() => "application/json") },
            };

            const result = await action({
                request,
                params,
                context: mockContext,
            });
            expect(result).toEqual({
                success: false,
                message: "Something failed",
            });
            expect(
                invitationsActions.syncInvitedPlayersServer,
            ).not.toHaveBeenCalled();
        });

        it("calls removePlayersFromTeam for remove-players action when membershipIds is a JSON string", async () => {
            const formData = new FormData();
            formData.append("_action", "remove-players");
            formData.append("membershipIds", JSON.stringify(["m1", "m2"]));
            const request = {
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            await action({ request, params, context: mockContext });
            expect(teamsActions.removePlayersFromTeam).toHaveBeenCalledWith({
                teamId: "team1",
                membershipIds: ["m1", "m2"],
                client: expect.any(Object),
            });
        });

        it("calls removePlayersFromTeam for remove-players action when membershipIds is already an array in JSON request", async () => {
            const request = {
                url: "http://localhost/team/team1",
                json: () =>
                    Promise.resolve({
                        _action: "remove-players",
                        membershipIds: ["m1", "m2"],
                    }),
                headers: { get: jest.fn(() => "application/json") },
            };

            await action({ request, params, context: mockContext });
            expect(teamsActions.removePlayersFromTeam).toHaveBeenCalledWith({
                teamId: "team1",
                membershipIds: ["m1", "m2"],
                client: expect.any(Object),
            });
        });

        it("returns error response for remove-players action with invalid membershipIds", async () => {
            const formData = new FormData();
            formData.append("_action", "remove-players");
            formData.append("membershipIds", "invalid-json");
            const request = {
                formData: () => Promise.resolve(formData),
                headers: { get: jest.fn() },
            };

            const result = await action({
                request,
                params,
                context: mockContext,
            });
            expect(result).toEqual({
                success: false,
                message: "Invalid membershipIds format",
            });
            expect(teamsActions.removePlayersFromTeam).not.toHaveBeenCalled();
        });
    });

    describe("Component", () => {
        const renderComponent = (
            loaderData = mockLoaderData,
            actionData = null,
        ) => {
            return render(
                <MemoryRouter>
                    <TeamDetails
                        loaderData={loaderData}
                        actionData={actionData}
                    />
                </MemoryRouter>,
            );
        };

        it("renders team details correctly", () => {
            renderComponent();

            expect(screen.getByText("Test Team")).toBeInTheDocument();
            expect(screen.getByText("Test League")).toBeInTheDocument();
            expect(screen.getByTestId("back-button")).toBeInTheDocument();
            expect(screen.getByTestId("team-menu")).toBeInTheDocument();
        });

        it("calls useResponseNotification with actionData", () => {
            const actionData = { success: true };
            renderComponent(mockLoaderData, actionData);
            expect(useResponseNotification).toHaveBeenCalledWith(actionData);
        });

        it("does not render TeamMenu if user is not manager", () => {
            const nonManagerLoaderData = {
                ...mockLoaderData,
                managerIds: ["other-user"],
            };
            renderComponent(nonManagerLoaderData);
            expect(screen.queryByTestId("team-menu")).not.toBeInTheDocument();
        });

        it("renders Mobile and Desktop details components", () => {
            renderComponent();

            expect(
                screen.getByTestId("mobile-team-details"),
            ).toBeInTheDocument();
            expect(
                screen.getByTestId("desktop-team-details"),
            ).toBeInTheDocument();
        });

        it("renders OnboardingTour component for managers", () => {
            renderComponent();
            expect(screen.getByTestId("onboarding-tour")).toBeInTheDocument();
        });

        it("does not render OnboardingTour component for non-managers", () => {
            const nonManagerLoaderData = {
                ...mockLoaderData,
                managerIds: ["other-user"],
            };
            renderComponent(nonManagerLoaderData);
            expect(
                screen.queryByTestId("onboarding-tour"),
            ).not.toBeInTheDocument();
        });

        it("renders Archive View notice and hides TeamMenu/OnboardingTour when isArchiveView is true", () => {
            const archiveLoaderData = {
                ...mockLoaderData,
                isArchiveView: true,
            };
            renderComponent(archiveLoaderData);

            expect(
                screen.getByText(
                    /You are viewing a read-only archive of this team's seasons/i,
                ),
            ).toBeInTheDocument();
            expect(screen.queryByTestId("team-menu")).not.toBeInTheDocument();
            expect(
                screen.queryByTestId("onboarding-tour"),
            ).not.toBeInTheDocument();
        });

        it("renders private page prompt when isAuthenticated is false", () => {
            useOutletContext.mockReturnValue({
                user: null,
                isDesktop: true,
                isAuthenticated: false,
            });

            render(
                <MemoryRouter>
                    <TeamDetails loaderData={mockLoaderData} />
                </MemoryRouter>,
            );

            expect(screen.getByText("Private Team Page")).toBeInTheDocument();
            expect(
                screen.getByText(
                    "You must be logged in to view this team's details.",
                ),
            ).toBeInTheDocument();
            expect(
                screen.getByRole("link", { name: "Log In" }),
            ).toBeInTheDocument();
        });

        it("syncs the tab state based on the URL hash", () => {
            useOutletContext.mockReturnValue({
                user: mockUser,
                isDesktop: false,
                isAuthenticated: true,
            });

            render(
                <MemoryRouter initialEntries={["/team/team1#games"]}>
                    <TeamDetails loaderData={mockLoaderData} />
                </MemoryRouter>,
            );

            const mobileDetails = screen.getByTestId("mobile-team-details");
            expect(mobileDetails).toHaveAttribute("data-tab", "games");
        });
    });

    describe("meta", () => {
        it("generates correct metadata elements", () => {
            const { meta } = require("../details");
            const result = meta({
                data: {
                    teamData: {
                        name: "Thunder",
                    },
                },
            });

            expect(result).toContainEqual(
                expect.objectContaining({
                    title: "Thunder | RostrHQ",
                }),
            );
            expect(result).toContainEqual(
                expect.objectContaining({
                    name: "description",
                    content: expect.stringContaining("Thunder"),
                }),
            );
        });
    });

    describe("shouldRevalidate", () => {
        it("returns false if only hash changes", () => {
            const { shouldRevalidate } = require("../details");
            const result = shouldRevalidate({
                currentUrl: new URL("http://localhost/team/team1#seasons"),
                nextUrl: new URL("http://localhost/team/team1#games"),
                defaultShouldRevalidate: true,
            });
            expect(result).toBe(false);
        });

        it("returns defaultShouldRevalidate if path changes", () => {
            const { shouldRevalidate } = require("../details");
            const result = shouldRevalidate({
                currentUrl: new URL("http://localhost/team/team1"),
                nextUrl: new URL("http://localhost/team/team2"),
                defaultShouldRevalidate: true,
            });
            expect(result).toBe(true);
        });

        it("returns defaultShouldRevalidate after a form submission on the same URL", () => {
            const { shouldRevalidate } = require("../details");
            const result = shouldRevalidate({
                currentUrl: new URL("http://localhost/team/team1"),
                nextUrl: new URL("http://localhost/team/team1"),
                formMethod: "POST",
                defaultShouldRevalidate: true,
            });
            expect(result).toBe(true);
        });
    });
});
