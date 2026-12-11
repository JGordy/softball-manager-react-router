import {
    MemoryRouter,
    useLoaderData,
    useNavigate,
    useOutletContext,
} from "react-router";
import { render, screen, waitFor } from "@/utils/test-utils";

import { createSessionClient } from "@/utils/appwrite/server";
import { logoutAction } from "@/actions/logout";
import { resetPassword, updateUser, updateUserPrefs } from "@/actions/users";
import { mockContext } from "@/utils/mockContext";

import Settings, { loader, action } from "../index";

// Mock react-router
jest.mock("react-router", () => ({
    ...jest.requireActual("react-router"),
    useLoaderData: jest.fn(),
    useNavigate: jest.fn(),
    useOutletContext: jest.fn(),
    useNavigation: jest.fn(() => ({ state: "idle" })),
    useFetcher: jest.fn(() => ({
        submit: jest.fn(),
        data: null,
        state: "idle",
    })),
}));

// Mock actions
jest.mock("@/actions/logout", () => ({ logoutAction: jest.fn() }));
jest.mock("@/actions/users", () => ({
    updateUser: jest.fn(),
    updateUserPrefs: jest.fn(),
    updateAccountInfo: jest.fn(),
    updatePassword: jest.fn(),
    resetPassword: jest.fn(),
}));

jest.mock("@/utils/databases", () => ({
    listDocuments: jest.fn().mockResolvedValue({
        rows: [
            { $id: "team-1", archived: false },
            { $id: "team-101", archived: false },
        ],
    }),
}));

jest.mock("@/utils/appwrite/server", () => ({
    createSessionClient: jest.fn(),
}));

jest.mock("../components/DesktopSettingsDashboard", () => () => (
    <div data-testid="desktop-settings-dashboard" />
));
jest.mock("../components/MobileSettingsContainer", () => () => (
    <div data-testid="mobile-settings-container" />
));

describe("Settings Route", () => {
    const mockUser = {
        $id: "user-123",
        email: "test@example.com",
        name: "Test User",
    };

    const mockNavigate = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        useOutletContext.mockReturnValue({ user: mockUser });
        useLoaderData.mockReturnValue({ teams: [] });
        useNavigate.mockReturnValue(mockNavigate);
    });

    describe("loader", () => {
        it("fetches teams and handles pagination", async () => {
            const mockTeamsList = jest
                .fn()
                .mockResolvedValueOnce({
                    teams: Array(100).fill({ $id: "team-1" }),
                })
                .mockResolvedValueOnce({ teams: [{ $id: "team-101" }] });

            const localMockContext = {
                get: jest.fn(() => ({
                    teams: { list: mockTeamsList },
                })),
            };

            const result = await loader({
                request: new Request("http://localhost/"),
                context: localMockContext,
            });
            expect(result.teams.length).toBe(101);
            expect(mockTeamsList).toHaveBeenCalledTimes(2);
        });
    });

    describe("action", () => {
        it("calls logoutAction", async () => {
            const formData = new FormData();
            formData.append("_action", "logout");
            await action({
                request: new Request("http://localhost/", {
                    method: "POST",
                    body: formData,
                }),
                context: mockContext,
            });
            expect(logoutAction).toHaveBeenCalled();
        });

        it("calls updateUser on update-profile-info", async () => {
            const formData = new FormData();
            formData.append("_action", "update-profile-info");
            formData.append("userId", "user-123");
            formData.append("name", "New Name");
            await action({
                request: new Request("http://localhost/", {
                    method: "POST",
                    body: formData,
                }),
                context: mockContext,
            });
            expect(updateUser).toHaveBeenCalledWith({
                userId: "user-123",
                values: { name: "New Name" },
                client: expect.anything(),
            });
        });

        it("calls updateUserPrefs on update-user-preferences", async () => {
            const formData = new FormData();
            formData.append("_action", "update-user-preferences");
            formData.append("userId", "user-123");
            formData.append("startingPage", "/events");
            await action({
                request: new Request("http://localhost/", {
                    method: "POST",
                    body: formData,
                }),
                context: mockContext,
            });
            expect(updateUserPrefs).toHaveBeenCalledWith({
                values: { startingPage: "/events" },
                client: expect.anything(),
            });
        });

        it("calls resetPassword on password-reset", async () => {
            const formData = new FormData();
            formData.append("_action", "password-reset");
            formData.append("email", "test@example.com");
            await action({
                request: new Request("http://localhost/", {
                    method: "POST",
                    body: formData,
                }),
                context: mockContext,
            });
            expect(resetPassword).toHaveBeenCalledWith({
                values: { email: "test@example.com" },
                client: expect.anything(),
            });
        });
    });

    describe("Component", () => {
        it("renders MobileSettingsContainer on mobile", () => {
            useOutletContext.mockReturnValue({
                user: mockUser,
                isDesktop: false,
            });
            render(
                <MemoryRouter>
                    <Settings />
                </MemoryRouter>,
            );

            expect(
                screen.getByTestId("mobile-settings-container"),
            ).toBeInTheDocument();
        });

        it("renders DesktopSettingsDashboard on desktop", () => {
            useOutletContext.mockReturnValue({
                user: mockUser,
                isDesktop: true,
            });
            render(
                <MemoryRouter>
                    <Settings />
                </MemoryRouter>,
            );

            expect(
                screen.getByTestId("desktop-settings-dashboard"),
            ).toBeInTheDocument();
        });

        it("navigates to /recovery with userId when password-reset succeeds", async () => {
            useOutletContext.mockReturnValue({
                user: mockUser,
                isDesktop: true,
            });
            render(
                <MemoryRouter>
                    <Settings
                        actionData={{
                            action: "password-reset",
                            success: true,
                            userId: "user-123",
                        }}
                    />
                </MemoryRouter>,
            );

            await waitFor(() => {
                expect(mockNavigate).toHaveBeenCalledWith(
                    "/recovery?userId=user-123",
                );
            });
        });
    });
});
