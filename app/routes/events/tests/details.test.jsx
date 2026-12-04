import { render, screen, fireEvent, act } from "@/utils/test-utils";

import * as gamesActions from "@/actions/games";
import * as attendanceActions from "@/actions/attendance";
import * as awardsActions from "@/actions/awards";
import * as gamesLoaders from "@/loaders/games";
import * as dateTimeUtils from "@/utils/dateTime";
import * as modalHooks from "@/hooks/useModal";
import {
    showNotification,
    useResponseNotification,
} from "@/utils/showNotification";
import { mockContext } from "@/utils/mockContext";

import EventDetails, { loader, action } from "../details";

// Mock dependencies
jest.mock("react-router", () => ({
    useNavigate: jest.fn(),
    useNavigation: jest.fn(),
    useOutletContext: jest.fn(),
    useLocation: jest.fn(),
    Form: ({ children, ...props }) => <form {...props}>{children}</form>,
}));

jest.mock("@/components/BackButton", () => () => <button>Back</button>);
jest.mock(
    "@/components/DrawerContainer",
    () =>
        ({ children, opened, title, onClose }) =>
            opened ? (
                <div role="dialog" aria-label={title}>
                    <button onClick={onClose}>Close {title}</button>
                    {children}
                </div>
            ) : null,
);

jest.mock("@/actions/games");
jest.mock("@/actions/attendance");
jest.mock("@/actions/awards");
jest.mock("@/loaders/games");
jest.mock("@/utils/dateTime");
jest.mock("@/hooks/useModal");
jest.mock("@/utils/showNotification", () => ({
    showNotification: jest.fn(),
    useResponseNotification: jest.fn(),
}));
jest.mock("@/utils/appwrite/server", () => ({
    createSessionClient: jest.fn().mockResolvedValue({ tablesDB: {} }),
}));
jest.mock(
    "@/components/DeferredLoader",
    () =>
        ({ children, resolve }) =>
            children(resolve),
);
jest.mock("@/components/InlineError", () => ({ message }) => (
    <div data-testid="inline-error">{message}</div>
));

// Mock child components
jest.mock("../components/MobileEventDetailsView", () => () => (
    <div data-testid="mobile-event-details-view" />
));
jest.mock("../components/DesktopEventDetailsView", () => () => (
    <div data-testid="desktop-event-details-view" />
));
jest.mock("../components/GameMenu", () => ({ openDeleteDrawer }) => (
    <button onClick={openDeleteDrawer}>Open Delete Drawer</button>
));
jest.mock("@/components/AvailabilityPromptDrawer", () => (props) => (
    <div data-testid="availability-prompt-drawer">
        {props.opened ? "Prompt Opened" : "Prompt Closed"}
    </div>
));
jest.mock("../components/Scoreboard", () => () => (
    <div data-testid="scoreboard" />
));
jest.mock("../components/AwardsDrawerContents", () => () => (
    <div data-testid="awards-drawer-contents" />
));
jest.mock("@/components/OnboardingTour", () => (props) => (
    <div
        data-testid="onboarding-tour"
        data-steps={JSON.stringify(props.steps)}
    />
));

describe("EventDetails Route", () => {
    const mockNavigate = jest.fn();
    const mockNavigation = { state: "idle", formData: null };
    const mockUser = { $id: "user123" };
    const mockCloseAllModals = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        require("react-router").useNavigate.mockReturnValue(mockNavigate);
        require("react-router").useNavigation.mockReturnValue(mockNavigation);
        require("react-router").useOutletContext.mockReturnValue({
            user: mockUser,
            isAuthenticated: true,
        });
        require("react-router").useLocation.mockReturnValue({
            hash: "",
            search: "",
            pathname: "/events/game123",
        });
        modalHooks.default.mockReturnValue({
            closeAllModals: mockCloseAllModals,
        });
        dateTimeUtils.getGameDayStatus.mockReturnValue("upcoming");

        // Mock window.history.replaceState
        if (typeof window !== "undefined") {
            jest.spyOn(window.history, "replaceState").mockImplementation(
                () => {},
            );
        }
    });

    afterEach(() => {
        if (typeof window !== "undefined") {
            window.history.replaceState.mockRestore();
        }
    });

    const mockLoaderData = {
        game: {
            $id: "game123",
            gameDate: "2023-01-01",
            result: "W",
            playerChart: {},
        },
        deferredData: {},
        managerIds: ["user123"], // Current user is manager
        scorekeeperIds: [],
        season: { id: "season1" },
        teams: [{ id: "team1" }],
        weatherPromise: Promise.resolve({}),
    };

    describe("Loader", () => {
        it("calls getEventById with correct params", async () => {
            const params = { eventId: "evt123" };
            const request = { url: "http://test.com" };
            await loader({ params, request, context: mockContext });
            expect(gamesLoaders.getEventById).toHaveBeenCalledWith({
                eventId: "evt123",
                client: expect.any(Object),
            });
        });
    });

    describe("Action", () => {
        it("handles update-game action", async () => {
            const formData = new FormData();
            formData.append("_action", "update-game");
            formData.append("someField", "value");

            await action({
                request: { formData: () => Promise.resolve(formData) },
                params: { eventId: "evt1" },
                context: mockContext,
            });

            expect(gamesActions.updateGame).toHaveBeenCalledWith({
                eventId: "evt1",
                values: { someField: "value" },
                client: expect.any(Object),
            });
        });

        it("handles delete-game action", async () => {
            const formData = new FormData();
            formData.append("_action", "delete-game");

            const request = { formData: () => Promise.resolve(formData) };
            await action({
                request,
                params: { eventId: "evt1" },
                context: mockContext,
            });

            expect(gamesActions.deleteGame).toHaveBeenCalledWith({
                eventId: "evt1",
                client: expect.any(Object),
            });
        });

        it("handles update-attendance action", async () => {
            const formData = new FormData();
            formData.append("_action", "update-attendance");

            await action({
                request: { formData: () => Promise.resolve(formData) },
                params: { eventId: "evt1" },
                context: mockContext,
            });

            expect(
                attendanceActions.updatePlayerAttendance,
            ).toHaveBeenCalledWith({
                eventId: "evt1",
                values: {},
                client: expect.any(Object),
            });
        });

        it("handles send-votes action", async () => {
            const formData = new FormData();
            formData.append("_action", "send-votes");

            await action({
                request: { formData: () => Promise.resolve(formData) },
                params: { eventId: "evt1" },
                context: mockContext,
            });

            expect(awardsActions.sendAwardVotes).toHaveBeenCalledWith({
                eventId: "evt1",
                values: {},
                client: expect.any(Object),
            });
        });
    });

    describe("Component", () => {
        it("renders 'Game Not Found' if gameDeleted is true", () => {
            render(<EventDetails loaderData={{ gameDeleted: true }} />);
            expect(screen.getByText("Game Not Found")).toBeInTheDocument();
            expect(screen.queryByTestId("scoreboard")).not.toBeInTheDocument();
        });

        it("calls useResponseNotification with actionData", () => {
            const actionData = {
                success: true,
                message: "Game updated successfully!",
            };
            render(
                <EventDetails
                    loaderData={{ gameDeleted: true }}
                    actionData={actionData}
                />,
            );
            expect(useResponseNotification).toHaveBeenCalledWith(actionData);
        });

        it("renders main components when data is present", () => {
            render(<EventDetails loaderData={mockLoaderData} />);

            expect(screen.getByText("Back")).toBeInTheDocument();
            expect(screen.getByTestId("scoreboard")).toBeInTheDocument();
            expect(
                screen.getByTestId("mobile-event-details-view"),
            ).toBeInTheDocument();
            expect(
                screen.getByTestId("desktop-event-details-view"),
            ).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: /share page/i }),
            ).toBeInTheDocument();
        });

        it("does NOT render scoreboard for practices", () => {
            const practiceData = {
                ...mockLoaderData,
                game: {
                    ...mockLoaderData.game,
                    eventType: "practice",
                },
            };
            render(<EventDetails loaderData={practiceData} />);

            expect(screen.queryByTestId("scoreboard")).not.toBeInTheDocument();
        });

        it("renders delete drawer for managers", () => {
            render(<EventDetails loaderData={mockLoaderData} />); // User is manager
            expect(screen.getByText("Open Delete Drawer")).toBeInTheDocument();
        });

        it("does NOT render GameMenu for non-managers", () => {
            const nonManagerData = {
                ...mockLoaderData,
                managerIds: ["otherUser"],
            };
            render(<EventDetails loaderData={nonManagerData} />);
            expect(
                screen.queryByText("Open Delete Drawer"),
            ).not.toBeInTheDocument();
        });

        it("handles delete drawer interaction", async () => {
            render(<EventDetails loaderData={mockLoaderData} />);

            // Drawer closed initially
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

            // Open drawer
            fireEvent.click(screen.getByText("Open Delete Drawer"));
            expect(
                screen.getByRole("dialog", { name: "Delete Game" }),
            ).toBeInTheDocument();
            expect(
                screen.getByText(/Are you sure you want to delete this game/),
            ).toBeInTheDocument();
        });

        it("handles successful action completion (close modals)", () => {
            const { rerender } = render(
                <EventDetails loaderData={mockLoaderData} actionData={null} />,
            );

            // Simulate action success response
            rerender(
                <EventDetails
                    loaderData={mockLoaderData}
                    actionData={{ success: true }}
                />,
            );

            expect(mockCloseAllModals).toHaveBeenCalled();
            expect(mockNavigate).not.toHaveBeenCalled(); // Not deleted, just success
        });

        it("handles delete action completion (navigate back)", () => {
            const { rerender } = render(
                <EventDetails loaderData={mockLoaderData} actionData={null} />,
            );

            rerender(
                <EventDetails
                    loaderData={mockLoaderData}
                    actionData={{
                        success: true,
                        deleted: true,
                        message: "Game deleted successfully!",
                    }}
                />,
            );

            expect(mockCloseAllModals).toHaveBeenCalled();
            expect(showNotification).toHaveBeenCalledWith({
                variant: "success",
                message: "Game deleted successfully!",
            });
            expect(mockNavigate).toHaveBeenCalledWith(-1);
        });

        describe("Availability Prompt", () => {
            it("opens the prompt if user attendance is unknown", async () => {
                const attendance = Promise.resolve({
                    rows: [{ playerId: "user123", status: "unknown" }],
                });

                const dataWithMissingAttendance = {
                    ...mockLoaderData,
                    deferredData: { attendance },
                };

                render(<EventDetails loaderData={dataWithMissingAttendance} />);

                // Wait for the prompt to open. waitFor handles act() internally
                // for the state changes triggered by the resolved promise.
                await expect(
                    screen.findByText("Prompt Opened"),
                ).resolves.toBeInTheDocument();
            });

            it("opens the prompt if user is not in attendance list", async () => {
                const attendance = Promise.resolve({
                    rows: [{ playerId: "otherUser", status: "accepted" }],
                });

                const dataWithOtherAttendance = {
                    ...mockLoaderData,
                    deferredData: { attendance },
                };

                render(<EventDetails loaderData={dataWithOtherAttendance} />);

                await expect(
                    screen.findByText("Prompt Opened"),
                ).resolves.toBeInTheDocument();
            });

            it("does NOT open the prompt if user is already attending", async () => {
                const attendance = Promise.resolve({
                    rows: [{ playerId: "user123", status: "accepted" }],
                });

                const dataAttending = {
                    ...mockLoaderData,
                    deferredData: { attendance },
                };

                render(<EventDetails loaderData={dataAttending} />);

                // Manually wait for the attendance promise to ensure effects have had time to run
                await attendance;
                // Since findByText would fail here if it doesn't appear, we check for Closed
                expect(screen.getByText("Prompt Closed")).toBeInTheDocument();
            });
        });

        describe("Awards Drawer Auto-open & Cleanup", () => {
            beforeEach(() => {
                jest.useFakeTimers();
                dateTimeUtils.getGameDayStatus.mockReturnValue("past");
            });

            afterEach(() => {
                jest.useRealTimers();
            });

            it("auto-opens when 'awards' is in location query after 500ms delay", async () => {
                require("react-router").useLocation.mockReturnValue({
                    hash: "",
                    search: "?open=awards",
                    pathname: "/events/game123",
                    key: "key1",
                });

                render(<EventDetails loaderData={mockLoaderData} />);

                // Fast-forward 500ms
                act(() => {
                    jest.advanceTimersByTime(500);
                });

                expect(
                    screen.getByRole("dialog", {
                        name: "Awards & Recognition",
                    }),
                ).toBeInTheDocument();
            });

            it("auto-opens when '#awards' is in location hash after 500ms delay", async () => {
                require("react-router").useLocation.mockReturnValue({
                    hash: "#awards",
                    search: "",
                    pathname: "/events/game123",
                    key: "key2",
                });

                render(<EventDetails loaderData={mockLoaderData} />);

                act(() => {
                    jest.advanceTimersByTime(500);
                });

                expect(
                    screen.getByRole("dialog", {
                        name: "Awards & Recognition",
                    }),
                ).toBeInTheDocument();
            });

            it("cleans up URL when drawer is closed and preserves other hashes", async () => {
                require("react-router").useLocation.mockReturnValue({
                    hash: "#awards",
                    search: "?other=param",
                    pathname: "/events/game123",
                    key: "key3",
                });

                render(<EventDetails loaderData={mockLoaderData} />);

                act(() => {
                    jest.advanceTimersByTime(500);
                });

                const closeButton = screen.getByText(
                    "Close Awards & Recognition",
                );
                act(() => {
                    fireEvent.click(closeButton);
                });

                expect(mockNavigate).toHaveBeenCalledWith(
                    "/events/game123?other=param",
                    { replace: true },
                );
            });
        });

        describe("OnboardingTour", () => {
            it("renders the tour with administrative steps for managers", () => {
                render(<EventDetails loaderData={mockLoaderData} />);
                const tourEl = screen.getByTestId("onboarding-tour");
                expect(tourEl).toBeInTheDocument();

                const steps = JSON.parse(tourEl.getAttribute("data-steps"));
                const targets = steps.map((s) => s.target);

                expect(targets).toContain("body");
                expect(targets).toContain(".tour-share-game-button");
                expect(targets).toContain(".tour-interactive-badge-row");
                expect(targets).toContain(".tour-gameday-hub-card");
                expect(targets).toContain(".tour-lineup-field-card");
                expect(targets).toContain(".tour-game-menu-trigger");
                expect(targets).toContain(".tour-game-details-menu-dropdown");
                expect(steps.length).toBe(7);
            });

            it("renders the tour without administrative steps for standard players", () => {
                const nonManagerData = {
                    ...mockLoaderData,
                    managerIds: ["otherUser"],
                };
                render(<EventDetails loaderData={nonManagerData} />);
                const tourEl = screen.getByTestId("onboarding-tour");
                expect(tourEl).toBeInTheDocument();

                const steps = JSON.parse(tourEl.getAttribute("data-steps"));
                const targets = steps.map((s) => s.target);

                expect(targets).toContain("body");
                expect(targets).toContain(".tour-share-game-button");
                expect(targets).toContain(".tour-interactive-badge-row");
                expect(targets).toContain(".tour-gameday-hub-card");
                expect(targets).toContain(".tour-lineup-field-card");

                expect(targets).not.toContain(".tour-game-menu-trigger");
                expect(targets).not.toContain(
                    ".tour-game-details-menu-dropdown",
                );
                expect(steps.length).toBe(5);
            });
        });

        describe("Private Page Preview Bypass", () => {
            it("renders private page prompt when isAuthenticated is false", () => {
                require("react-router").useOutletContext.mockReturnValue({
                    user: null,
                    isAuthenticated: false,
                });

                render(<EventDetails loaderData={mockLoaderData} />);

                expect(
                    screen.getByText("Private Event Page"),
                ).toBeInTheDocument();
                expect(
                    screen.getByText(
                        "You must be logged in to view this game's details.",
                    ),
                ).toBeInTheDocument();
                expect(
                    screen.getByRole("button", { name: "Log In" }),
                ).toBeInTheDocument();
            });
        });
    });

    describe("meta", () => {
        it("generates correct metadata elements", () => {
            const { meta } = require("../details");
            const result = meta({
                data: {
                    game: {
                        opponent: "Red Hots",
                        gameDate: "2026-07-15T19:00:00.000Z",
                    },
                    teams: [{ name: "Thunder" }],
                },
            });

            expect(result).toContainEqual(
                expect.objectContaining({
                    property: "og:title",
                    content: expect.stringContaining("Thunder vs Red Hots"),
                }),
            );
            expect(result).toContainEqual(
                expect.objectContaining({
                    name: "description",
                    content: expect.stringContaining("Thunder vs Red Hots"),
                }),
            );
        });
    });
});
