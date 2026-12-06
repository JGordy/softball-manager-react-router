import {
    useActionData,
    useFetcher,
    useNavigate,
    useNavigation,
} from "react-router";

import { render, screen, cleanup, waitFor } from "@/utils/test-utils";
import { account } from "@/utils/appwrite/client";

import Verify, { loader, action } from "../verify";

jest.mock("react-router", () => ({
    ...jest.requireActual("react-router"),
    useNavigate: jest.fn(),
    useNavigation: jest.fn(),
    useActionData: jest.fn(),
    useFetcher: jest.fn(),
    Form: ({ children, ...props }) => <form {...props}>{children}</form>,
    Link: ({ children, to, ...props }) => (
        <a href={to} {...props}>
            {children}
        </a>
    ),
}));

jest.mock("@/utils/appwrite/client", () => ({
    account: {
        updateVerification: jest.fn(),
    },
}));

describe("Verify Route", () => {
    afterEach(() => {
        cleanup();
        jest.clearAllMocks();
        jest.useRealTimers();
    });

    describe("loader", () => {
        it("extracts legacy params from URL", async () => {
            const request = new Request(
                "http://localhost/verify?userId=user1&secret=secret123",
            );
            const result = await loader({ request });
            expect(result).toEqual({
                userId: "user1",
                secret: "secret123",
                isAuthenticated: false,
                isVerified: false,
            });
        });

        it("reads session verification status from context", async () => {
            const request = new Request("http://localhost/verify");
            const mockContext = {
                get: jest.fn().mockReturnValue({
                    account: {
                        get: jest.fn().mockResolvedValue({
                            $id: "user1",
                            emailVerification: true,
                        }),
                    },
                }),
            };

            const result = await loader({ request, context: mockContext });
            expect(result).toEqual({
                userId: null,
                secret: null,
                isAuthenticated: true,
                isVerified: true,
            });
        });
    });

    describe("action", () => {
        it("returns error when code is not 6 digits", async () => {
            const formData = new FormData();
            formData.append("code", "123");
            const request = new Request("http://localhost/verify", {
                method: "POST",
                body: formData,
            });

            const result = await action({
                request,
                context: { get: jest.fn() },
            });
            expect(result.success).toBe(false);
            expect(result.error).toMatch(/6-digit verification code/i);
        });

        it("returns 401 when user is not authenticated", async () => {
            const formData = new FormData();
            formData.append("code", "123456");
            const request = new Request("http://localhost/verify", {
                method: "POST",
                body: formData,
            });

            const result = await action({
                request,
                context: { get: jest.fn().mockReturnValue(null) },
            });
            expect(result.success).toBe(false);
            expect(result.status).toBe(401);
        });

        it("verifies OTP code for authenticated user", async () => {
            const formData = new FormData();
            formData.append("code", "123456");
            const request = new Request("http://localhost/verify", {
                method: "POST",
                body: formData,
            });

            const mockUpdateOTP = jest.fn().mockResolvedValue({});
            const mockContext = {
                get: jest.fn().mockReturnValue({
                    account: {
                        get: jest.fn().mockResolvedValue({ $id: "user1" }),
                        updateEmailVerificationOTP: mockUpdateOTP,
                    },
                }),
            };

            const result = await action({ request, context: mockContext });
            expect(mockUpdateOTP).toHaveBeenCalledWith("user1", "123456");
            expect(result.success).toBe(true);
        });

        it("returns error when OTP verification fails", async () => {
            const formData = new FormData();
            formData.append("code", "000000");
            const request = new Request("http://localhost/verify", {
                method: "POST",
                body: formData,
            });

            const mockContext = {
                get: jest.fn().mockReturnValue({
                    account: {
                        get: jest.fn().mockResolvedValue({ $id: "user1" }),
                        updateEmailVerificationOTP: jest
                            .fn()
                            .mockRejectedValue(new Error("Invalid token")),
                    },
                }),
            };

            const result = await action({ request, context: mockContext });
            expect(result.success).toBe(false);
            expect(result.error).toBe("Invalid token");
        });
    });

    describe("Component", () => {
        const mockNavigate = jest.fn();

        beforeEach(() => {
            useNavigate.mockReturnValue(mockNavigate);
            useNavigation.mockReturnValue({ state: "idle" });
            useActionData.mockReturnValue(undefined);
            useFetcher.mockReturnValue({
                submit: jest.fn(),
                state: "idle",
                data: undefined,
            });
        });

        it("renders OTP input when authenticated and unverified", () => {
            render(
                <Verify
                    loaderData={{
                        isAuthenticated: true,
                        isVerified: false,
                    }}
                />,
            );
            expect(screen.getByText("Verify Your Email")).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: "Verify Email" }),
            ).toBeDisabled();
            expect(
                screen.getByRole("button", { name: "Resend Code" }),
            ).toBeInTheDocument();
        });

        it("renders login prompt when unauthenticated without legacy params", () => {
            render(
                <Verify
                    loaderData={{
                        isAuthenticated: false,
                        isVerified: false,
                    }}
                />,
            );
            expect(
                screen.getByRole("link", { name: "Go to Login" }),
            ).toBeInTheDocument();
        });

        it("verifies legacy link and redirects on success", async () => {
            jest.useFakeTimers();
            account.updateVerification.mockResolvedValue({});

            render(
                <Verify
                    loaderData={{ userId: "user1", secret: "secret123" }}
                />,
            );

            expect(screen.getByText("Verifying...")).toBeInTheDocument();
            expect(account.updateVerification).toHaveBeenCalledWith(
                "user1",
                "secret123",
            );

            await waitFor(() => {
                expect(
                    screen.getByText(/Account verified successfully/i),
                ).toBeInTheDocument();
            });

            jest.advanceTimersByTime(3000);
            await waitFor(() => {
                expect(mockNavigate).toHaveBeenCalledWith("/login");
            });
        });

        it("shows error if legacy verification fails", async () => {
            account.updateVerification.mockRejectedValue(
                new Error("Verification failed"),
            );

            render(
                <Verify
                    loaderData={{ userId: "user1", secret: "secret123" }}
                />,
            );

            await waitFor(() => {
                expect(
                    screen.getByText(/Verification failed/i),
                ).toBeInTheDocument();
            });
        });
    });
});
