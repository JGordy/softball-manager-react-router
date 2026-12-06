import { useOutletContext, useFetcher } from "react-router";
import { render, screen, cleanup } from "@/utils/test-utils";

import UserHeader from "./UserHeader";

// Mock react-router
jest.mock("react-router", () => ({
    ...jest.requireActual("react-router"),
    useOutletContext: jest.fn(),
    useFetcher: jest.fn(),
}));

jest.mock("@/utils/avatars", () => ({
    getUserPhotoUrl: jest.fn(() => "http://avatar.com/img.png"),
}));

describe("UserHeader Component", () => {
    afterEach(() => {
        cleanup();
        jest.clearAllMocks();
    });

    const mockUser = {
        $id: "user-123",
        name: "Test User",
    };

    it("renders user name and avatar", () => {
        const mockStats = { awardsCount: 1, teamCount: 2, gameCount: 3 };
        useOutletContext.mockReturnValue({
            user: mockUser,
            isVerified: true,
        });
        useFetcher.mockReturnValue({ submit: jest.fn(), state: "idle" });

        render(<UserHeader subText="Welcome back" stats={mockStats} />);

        // Name check (split logic: "Test User" -> "Test")
        expect(screen.getByText(/Hello, Test!/i)).toBeInTheDocument();
        expect(screen.getByText("Welcome back")).toBeInTheDocument();

        // Avatar check (Avatar uses data-testid="user-avatar" or alt containing name)
        const avatar = screen.getByRole("img");
        expect(avatar).toBeInTheDocument();

        // Stats check (ensure they are passed to UserStatsRow which we've tested separately)
        expect(screen.getByText("1")).toBeInTheDocument();
        expect(screen.getByText("2")).toBeInTheDocument();
        expect(screen.getByText("3")).toBeInTheDocument();
    });

    it("does NOT show verification alert when verified", () => {
        useOutletContext.mockReturnValue({
            user: mockUser,
            isVerified: true,
        });
        useFetcher.mockReturnValue({ submit: jest.fn(), state: "idle" });

        render(<UserHeader />);

        expect(screen.queryByText(/Verify Email/i)).not.toBeInTheDocument();
    });

    it("shows verification alert when not verified", () => {
        useOutletContext.mockReturnValue({
            user: mockUser,
            isVerified: false,
        });
        useFetcher.mockReturnValue({ submit: jest.fn(), state: "idle" });

        render(<UserHeader />);

        expect(screen.getByText("Email not yet verified")).toBeInTheDocument();
        expect(
            screen.getByText(/Your email is not verified/i),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Enter Code" }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Resend Verification Code" }),
        ).toBeInTheDocument();
    });

    it("renders stats when stats is a promise", async () => {
        useOutletContext.mockReturnValue({
            user: mockUser,
            isVerified: true,
        });
        useFetcher.mockReturnValue({ submit: jest.fn(), state: "idle" });

        const mockStats = { awardsCount: 10, teamCount: 5, gameCount: 20 };
        const statsPromise = Promise.resolve(mockStats);

        render(<UserHeader subText="Welcome back" stats={statsPromise} />);

        expect(await screen.findByText("10")).toBeInTheDocument();
        expect(screen.getByText("5")).toBeInTheDocument();
        expect(screen.getByText("20")).toBeInTheDocument();
    });
});
