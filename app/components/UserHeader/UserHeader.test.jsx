import { useOutletContext, useFetcher } from "react-router";
import { render, screen, cleanup, fireEvent } from "@/utils/test-utils";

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

    it("reveals PinInput when Enter Code is clicked and submits 6-digit code", () => {
        const mockResendFetcher = { submit: jest.fn(), state: "idle" };
        const mockVerifyFetcher = { submit: jest.fn(), state: "idle" };
        let callCount = 0;
        useFetcher.mockImplementation(() => {
            callCount += 1;
            return callCount % 2 === 1 ? mockResendFetcher : mockVerifyFetcher;
        });

        useOutletContext.mockReturnValue({
            user: mockUser,
            isVerified: false,
        });

        render(<UserHeader />);

        fireEvent.click(screen.getByRole("button", { name: "Enter Code" }));

        const verifyBtn = screen.getByRole("button", { name: "Verify Code" });
        expect(verifyBtn).toBeDisabled();

        const inputs = screen.getAllByLabelText("PinInput");
        expect(inputs).toHaveLength(6);

        "123456".split("").forEach((digit, idx) => {
            fireEvent.change(inputs[idx], { target: { value: digit } });
        });

        expect(verifyBtn).toBeEnabled();
        fireEvent.click(verifyBtn);

        expect(mockVerifyFetcher.submit).toHaveBeenCalledWith(
            { code: "123456" },
            { method: "post", action: "/verify" },
        );
    });

    it("sends verification code and shows PinInput when Resend Verification Code is clicked", () => {
        const mockResendFetcher = { submit: jest.fn(), state: "idle" };
        const mockVerifyFetcher = { submit: jest.fn(), state: "idle" };
        let callCount = 0;
        useFetcher.mockImplementation(() => {
            callCount += 1;
            return callCount % 2 === 1 ? mockResendFetcher : mockVerifyFetcher;
        });

        useOutletContext.mockReturnValue({
            user: mockUser,
            isVerified: false,
        });

        render(<UserHeader />);

        fireEvent.click(
            screen.getByRole("button", { name: "Resend Verification Code" }),
        );

        expect(mockResendFetcher.submit).toHaveBeenCalledWith(
            {},
            { method: "post", action: "/api/resend-verification" },
        );
        expect(
            screen.getByRole("button", { name: "Code Sent!" }),
        ).toBeDisabled();
        expect(screen.getAllByLabelText("PinInput")).toHaveLength(6);
    });

    it("displays verification error from verifyFetcher", () => {
        const mockResendFetcher = { submit: jest.fn(), state: "idle" };
        const mockVerifyFetcher = {
            submit: jest.fn(),
            state: "idle",
            data: { error: "Invalid or expired verification code." },
        };
        let callCount = 0;
        useFetcher.mockImplementation(() => {
            callCount += 1;
            return callCount % 2 === 1 ? mockResendFetcher : mockVerifyFetcher;
        });

        useOutletContext.mockReturnValue({
            user: mockUser,
            isVerified: false,
        });

        render(<UserHeader />);

        expect(
            screen.getByText("Invalid or expired verification code."),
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
