import { useActionData, useNavigate } from "react-router";

import { render, screen, cleanup, waitFor } from "@/utils/test-utils";
import { createAdminClient } from "@/utils/appwrite/server";
import { mockContext } from "@/utils/mockContext";

import { redirectIfAuthenticated } from "../utils/redirectIfAuthenticated";
import ForgotPassword, { loader, action } from "../forgot-password";

jest.mock("react-router", () => ({
    ...jest.requireActual("react-router"),
    useActionData: jest.fn(),
    useNavigate: jest.fn(),
    Form: ({ children, ...props }) => <form {...props}>{children}</form>,
    Link: ({ children, to, ...props }) => (
        <a href={to} {...props}>
            {children}
        </a>
    ),
}));

jest.mock("../utils/redirectIfAuthenticated", () => ({
    redirectIfAuthenticated: jest.fn(),
}));

jest.mock("@/utils/appwrite/server", () => ({
    createAdminClient: jest.fn(),
}));

jest.mock("@/utils/analytics", () => ({
    trackEvent: jest.fn(),
}));

describe("Forgot Password Route", () => {
    afterEach(() => {
        cleanup();
        jest.clearAllMocks();
    });

    describe("loader", () => {
        it("calls redirectIfAuthenticated", async () => {
            const request = new Request("http://localhost/forgot-password");
            await loader({ request, context: mockContext });
            expect(redirectIfAuthenticated).toHaveBeenCalledWith(
                request,
                mockContext,
            );
        });
    });

    describe("action", () => {
        it("returns error if email missing", async () => {
            const formData = new FormData();
            const request = new Request("http://localhost/forgot-password", {
                method: "POST",
                body: formData,
            });

            const result = await action({ request, context: mockContext });
            expect(result.success).toBe(false);
            expect(result.message).toBe("Email is required");
        });

        it("sends recovery OTP successfully", async () => {
            const formData = new FormData();
            formData.append("email", "test@test.com");
            const request = new Request("http://localhost/forgot-password", {
                method: "POST",
                body: formData,
            });

            const mockAccount = {
                createRecoveryOTP: jest
                    .fn()
                    .mockResolvedValue({ userId: "user-otp-1" }),
            };
            createAdminClient.mockReturnValue({ account: mockAccount });

            const result = await action({ request, context: mockContext });

            expect(mockAccount.createRecoveryOTP).toHaveBeenCalledWith(
                "test@test.com",
            );
            expect(result.success).toBe(true);
            expect(result.userId).toBe("user-otp-1");
            expect(result.message).toContain(
                "6-digit recovery code has been sent",
            );
        });

        it("returns error message on Appwrite failure", async () => {
            const formData = new FormData();
            formData.append("email", "test@test.com");
            const request = new Request("http://localhost/forgot-password", {
                method: "POST",
                body: formData,
            });

            const mockAccount = {
                createRecoveryOTP: jest
                    .fn()
                    .mockRejectedValue(new Error("Email not found")),
            };
            createAdminClient.mockReturnValue({ account: mockAccount });

            const result = await action({ request, context: mockContext });
            expect(result.success).toBe(false);
            expect(result.message).toBe("Email not found");
        });
    });

    describe("Component", () => {
        const mockNavigate = jest.fn();

        beforeEach(() => {
            useNavigate.mockReturnValue(mockNavigate);
        });

        it("renders form", () => {
            render(<ForgotPassword />);
            expect(screen.getByText("Forgot Password?")).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: /Send Reset Code/i }),
            ).toBeInTheDocument();
        });

        it("shows success alert", () => {
            useActionData.mockReturnValue({
                success: true,
                message: "Check your email",
            });
            render(<ForgotPassword />);
            expect(screen.getByText("Email Sent")).toBeInTheDocument();
            expect(screen.getByText("Check your email")).toBeInTheDocument();
        });

        it("navigates to /recovery with userId on success", async () => {
            useActionData.mockReturnValue({
                success: true,
                userId: "user-otp-1",
                message: "Check your email",
            });
            render(<ForgotPassword />);
            await waitFor(() => {
                expect(mockNavigate).toHaveBeenCalledWith(
                    "/recovery?userId=user-otp-1",
                );
            });
        });

        it("shows error alert", () => {
            useActionData.mockReturnValue({
                success: false,
                message: "Error Occurred",
            });
            render(<ForgotPassword />);
            expect(screen.getByText("Error Occurred")).toBeInTheDocument();
        });
    });
});
