import { useEffect, useState, useRef } from "react";
import {
    Form,
    Link,
    useActionData,
    useFetcher,
    useNavigate,
    useNavigation,
} from "react-router";

import {
    Alert,
    Button,
    Center,
    Container,
    Group,
    Loader,
    Paper,
    PinInput,
    Stack,
    Text,
    Title,
} from "@mantine/core";
import {
    IconExclamationCircleFilled,
    IconRosetteDiscountCheckFilled,
} from "@tabler/icons-react";

import { appwriteClientContext } from "@/contexts/router";
import { account } from "@/utils/appwrite/client";

/**
 * Load query-string verification params (legacy email links) and current
 * session verification status for the OTP entry UI.
 *
 * @param {object} args - React Router loader arguments
 * @param {Request} args.request - Incoming HTTP request
 * @param {object} args.context - Router context provider
 * @returns {Promise<{secret: string | null, userId: string | null, isAuthenticated: boolean, isVerified: boolean}>}
 */
export async function loader({ request, context }) {
    const url = new URL(request.url);
    const secret = url.searchParams.get("secret");
    const userId = url.searchParams.get("userId");

    let isAuthenticated = false;
    let isVerified = false;

    const sessionClient = context?.get?.(appwriteClientContext);
    if (sessionClient?.account) {
        try {
            const user = await sessionClient.account.get();
            isAuthenticated = Boolean(user);
            isVerified = Boolean(user?.emailVerification);
        } catch {
            // Unauthenticated or expired session
        }
    }

    return { secret, userId, isAuthenticated, isVerified };
}

/**
 * Confirm the 6-digit email verification OTP for the currently signed-in user.
 *
 * @param {object} args - React Router action arguments
 * @param {Request} args.request - Incoming HTTP request
 * @param {object} args.context - Router context provider
 * @returns {Promise<{success: boolean, message?: string, error?: string, status?: number}>}
 */
export async function action({ request, context }) {
    const formData = await request.formData();
    const code = String(formData.get("code") || "").trim();

    if (!/^\d{6}$/.test(code)) {
        return {
            success: false,
            error: "Please enter the 6-digit verification code.",
            status: 400,
        };
    }

    const sessionClient = context?.get?.(appwriteClientContext);
    if (!sessionClient?.account) {
        return {
            success: false,
            error: "Please log in to verify your email.",
            status: 401,
        };
    }

    try {
        const user = await sessionClient.account.get();
        await sessionClient.account.updateEmailVerificationOTP(user.$id, code);
        return {
            success: true,
            message: "Email verified successfully!",
        };
    } catch (error) {
        console.error("OTP verification error:", error);
        return {
            success: false,
            error: error?.message || "Invalid or expired verification code.",
            status: 400,
        };
    }
}

/**
 * Email Verification route supporting both in-app 6-digit OTP entry and
 * legacy query-string verification links.
 *
 * @param {object} props - Component props
 * @param {object} props.loaderData - Data returned by the route loader
 */
export default function Verify({ loaderData }) {
    const { secret, userId, isAuthenticated, isVerified } = loaderData || {};
    const isLegacyLink = Boolean(secret && userId);

    const navigate = useNavigate();
    const navigation = useNavigation();
    const actionData = useActionData();
    const resendFetcher = useFetcher();

    const [status, setStatus] = useState("verifying"); // verifying, success, error (for legacy links)
    const [message, setMessage] = useState("Verifying your email...");
    const [code, setCode] = useState("");
    const verifyAttempted = useRef(false);

    const isSubmitting = navigation.state === "submitting";
    const isResending = resendFetcher.state === "submitting";
    const otpVerified = Boolean(actionData?.success || isVerified);

    // Handle legacy ?userId=...&secret=... links
    useEffect(() => {
        if (!isLegacyLink || verifyAttempted.current) return;

        verifyAttempted.current = true;

        const verify = async () => {
            try {
                await account.updateVerification(userId, secret);
                setStatus("success");
                setMessage(
                    "Account verified successfully! You can now log in.",
                );

                setTimeout(() => {
                    navigate("/login");
                }, 3000);
            } catch (error) {
                console.error("Verification error:", error);
                setStatus("error");
                setMessage(
                    "Verification failed: " +
                        (error?.message || "Unknown error"),
                );
            }
        };

        verify();
    }, [isLegacyLink, secret, userId, navigate]);

    // Redirect after successful OTP verification
    useEffect(() => {
        if (isLegacyLink || !actionData?.success) return;

        const timer = setTimeout(() => {
            navigate("/dashboard", { replace: true });
        }, 1500);

        return () => clearTimeout(timer);
    }, [isLegacyLink, actionData, navigate]);

    if (isLegacyLink) {
        return (
            <Container size="xs" style={{ marginTop: "4rem" }}>
                <Stack align="center">
                    <Title order={2} mb="md">
                        Email Verification
                    </Title>

                    {status === "verifying" && (
                        <Center>
                            <Loader size="sm" mr="sm" />
                            <Text size="lg">Verifying...</Text>
                        </Center>
                    )}

                    {status !== "verifying" && (
                        <Text
                            size="lg"
                            c={status === "success" ? "lime" : "red"}
                            fw={500}
                        >
                            {message}
                        </Text>
                    )}

                    {status === "success" && (
                        <Text size="sm" c="dimmed" mt="md">
                            Redirecting to login page...
                        </Text>
                    )}
                </Stack>
            </Container>
        );
    }

    return (
        <Container size="xs" style={{ marginTop: "4rem" }}>
            <Paper withBorder shadow="md" p="xl" radius="md">
                <Stack align="center" gap="md">
                    <Title order={2} ta="center">
                        Verify Your Email
                    </Title>

                    {otpVerified ? (
                        <>
                            <Alert
                                variant="light"
                                color="lime"
                                title="Email Verified"
                                icon={
                                    <IconRosetteDiscountCheckFilled size={16} />
                                }
                                style={{ width: "100%" }}
                            >
                                {actionData?.message ||
                                    "Your email is verified."}
                            </Alert>
                            <Button
                                component={Link}
                                to="/dashboard"
                                color="lime"
                                autoContrast
                                fullWidth
                            >
                                Continue to Dashboard
                            </Button>
                        </>
                    ) : !isAuthenticated ? (
                        <>
                            <Text size="sm" c="dimmed" ta="center">
                                Please log in to enter your 6-digit verification
                                code.
                            </Text>
                            <Button
                                component={Link}
                                to="/login"
                                color="lime"
                                autoContrast
                                fullWidth
                            >
                                Go to Login
                            </Button>
                        </>
                    ) : (
                        <>
                            <Text size="sm" c="dimmed" ta="center">
                                Enter the 6-digit code sent to your email
                                address. Codes expire after 15 minutes.
                            </Text>

                            {actionData?.error && (
                                <Alert
                                    variant="light"
                                    color="red"
                                    title="Verification Failed"
                                    icon={
                                        <IconExclamationCircleFilled
                                            size={16}
                                        />
                                    }
                                    style={{ width: "100%" }}
                                >
                                    {actionData.error}
                                </Alert>
                            )}

                            {resendFetcher.data?.success && (
                                <Alert
                                    variant="light"
                                    color="lime"
                                    style={{ width: "100%" }}
                                >
                                    A new 6-digit code has been sent to your
                                    email.
                                </Alert>
                            )}

                            {resendFetcher.data?.error && (
                                <Alert
                                    variant="light"
                                    color="red"
                                    style={{ width: "100%" }}
                                >
                                    {resendFetcher.data.error}
                                </Alert>
                            )}

                            <Form method="post" style={{ width: "100%" }}>
                                <Stack align="center" gap="md">
                                    <PinInput
                                        length={6}
                                        type="number"
                                        oneTimeCode
                                        name="code"
                                        value={code}
                                        onChange={setCode}
                                        disabled={isSubmitting}
                                        aria-label="6-digit verification code"
                                    />
                                    <Button
                                        type="submit"
                                        color="lime"
                                        autoContrast
                                        fullWidth
                                        loading={isSubmitting}
                                        disabled={code.length !== 6}
                                    >
                                        Verify Email
                                    </Button>
                                </Stack>
                            </Form>

                            <Group justify="center" gap="xs">
                                <Text size="xs" c="dimmed">
                                    Didn&apos;t receive a code?
                                </Text>
                                <Button
                                    variant="subtle"
                                    size="xs"
                                    loading={isResending}
                                    onClick={() =>
                                        resendFetcher.submit(
                                            {},
                                            {
                                                method: "post",
                                                action: "/api/resend-verification",
                                            },
                                        )
                                    }
                                >
                                    Resend Code
                                </Button>
                            </Group>
                        </>
                    )}
                </Stack>
            </Paper>
        </Container>
    );
}
