import { useActionData, useNavigate, useSearchParams } from "react-router";

import { render, screen, cleanup, waitFor } from "@/utils/test-utils";
import { createAdminClient } from "@/utils/appwrite/server";

import Recover, { action } from "../recover";

jest.mock("react-router", () => ({
    ...jest.requireActual("react-router"),
    useActionData: jest.fn(),
    useNavigate: jest.fn(),
    useSearchParams: jest.fn(),
    useSubmit: jest.fn(),
    useNavigation: () => ({ state: "idle" }),
    Form: ({ children, ...props }) => <form {...props}>{children}</form>,
    Link: ({ children, to, ...props }) => (
        <a href={to} {...props}>
            {children}
        </a>
    ),
}));

jest.mock("@/utils/appwrite/server", () => ({
    createAdminClient: jest.fn(),
}));

describe("Recover Route", () => {
    afterEach(() => {
        cleanup();
        jest.clearAllMocks();
        jest.useRealTimers();
    });

    describe("action", () => {
        it("returns error if userId or secret is missing", async () => {
            const formData = new FormData();
            formData.append("newPassword", "pass1");
            formData.append("confirmPassword", "pass1");
            const request = new Request("http://localhost/recovery", {
                method: "POST",
                body: formData,
            });

            const result = await action({ request });
            expect(result.success).toBe(false);
            expect(result.message).toBe(
                "User ID and recovery code are required.",
            );
        });

        it("returns error if OTP code is not 6 digits", async () => {
            const formData = new FormData();
            formData.append("userId", "user1");
            formData.append("secret", "123");
            formData.append("newPassword", "newpass123");
            formData.append("confirmPassword", "newpass123");
            const request = new Request("http://localhost/recovery", {
                method: "POST",
                body: formData,
            });

            const result = await action({ request });
            expect(result.success).toBe(false);
            expect(result.message).toBe(
                "Please enter the 6-digit recovery code.",
            );
        });

        it("returns error if passwords don't match", async () => {
            const formData = new FormData();
            formData.append("userId", "user1");
            formData.append("secret", "123456");
            formData.append("newPassword", "pass1");
            formData.append("confirmPassword", "pass2");
            const request = new Request("http://localhost/recovery", {
                method: "POST",
                body: formData,
            });

            const result = await action({ request });
            expect(result.success).toBe(false);
            expect(result.message).toBe("Passwords do not match");
        });

        it("updates password successfully with 6-digit OTP", async () => {
            const formData = new FormData();
            formData.append("userId", "user1");
            formData.append("secret", "123456");
            formData.append("newPassword", "newpass123");
            formData.append("confirmPassword", "newpass123");
            const request = new Request("http://localhost/recovery", {
                method: "POST",
                body: formData,
            });

            const mockAccount = {
                updateRecoveryOTP: jest.fn().mockResolvedValue({}),
            };
            createAdminClient.mockReturnValue({ account: mockAccount });

            const result = await action({ request });

            expect(mockAccount.updateRecoveryOTP).toHaveBeenCalledWith(
                "user1",
                "123456",
                "newpass123",
            );
            expect(result.success).toBe(true);
        });

        it("updates password successfully with legacy recovery link token", async () => {
            const formData = new FormData();
            formData.append("userId", "user1");
            formData.append("secret", "secret123");
            formData.append("isLegacy", "true");
            formData.append("newPassword", "newpass123");
            formData.append("confirmPassword", "newpass123");
            const request = new Request("http://localhost/recovery", {
                method: "POST",
                body: formData,
            });

            const mockAccount = {
                updateRecoveryOTP: jest.fn().mockResolvedValue({}),
            };
            createAdminClient.mockReturnValue({ account: mockAccount });

            const result = await action({ request });

            expect(mockAccount.updateRecoveryOTP).toHaveBeenCalledWith(
                "user1",
                "secret123",
                "newpass123",
            );
            expect(result.success).toBe(true);
        });
    });

    describe("Component", () => {
        const mockNavigate = jest.fn();

        beforeEach(() => {
            useNavigate.mockReturnValue(mockNavigate);
            useSearchParams.mockReturnValue([
                new URLSearchParams("userId=user1"),
            ]);
        });

        it("renders PinInput and password fields when userId is present without secret", () => {
            render(<Recover />);
            expect(
                screen.getByText("Create a new password"),
            ).toBeInTheDocument();
            expect(screen.getAllByLabelText("PinInput")).toHaveLength(6);
            expect(screen.getByText(/New Password/)).toBeInTheDocument();
            expect(screen.getByText(/Confirm Password/)).toBeInTheDocument();
            expect(screen.getByText("Request a new code")).toBeInTheDocument();
        });

        it("renders legacy form without PinInput when both userId and secret are in URL", () => {
            useSearchParams.mockReturnValue([
                new URLSearchParams("userId=user1&secret=secret123"),
            ]);
            render(<Recover />);
            expect(
                screen.getByText("Create a new password"),
            ).toBeInTheDocument();
            expect(screen.queryAllByLabelText("PinInput")).toHaveLength(0);
            expect(screen.getByText(/New Password/)).toBeInTheDocument();
            expect(screen.getByText(/Confirm Password/)).toBeInTheDocument();
        });

        it("shows invalid link message when userId is missing", () => {
            useSearchParams.mockReturnValue([new URLSearchParams("")]);
            render(<Recover />);
            expect(
                screen.getByText(
                    "You have reached an invalid password reset link.",
                ),
            ).toBeInTheDocument();
        });

        it("redirects to login on success", async () => {
            jest.useFakeTimers();
            useActionData.mockReturnValue({
                success: true,
                message: "Success",
            });
            render(<Recover />);

            jest.advanceTimersByTime(2500);
            await waitFor(() => {
                expect(mockNavigate).toHaveBeenCalledWith("/login");
            });
        });
    });
});
