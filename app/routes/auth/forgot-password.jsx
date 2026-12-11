import { useEffect } from "react";
import { Link, useActionData, useNavigate, Form } from "react-router";
import { Alert, Button, Container, Paper, Text, Title } from "@mantine/core";
import {
    IconRosetteDiscountCheckFilled,
    IconExclamationCircleFilled,
} from "@tabler/icons-react";

import { trackEvent } from "@/utils/analytics";

import branding from "@/constants/branding";
import AutocompleteEmail from "@/components/AutocompleteEmail";
import { createAdminClient } from "@/utils/appwrite/server";
import { redirectIfAuthenticated } from "./utils/redirectIfAuthenticated";

export function meta() {
    return [
        { title: `Forgot Password | ${branding.name}` },
        {
            name: "description",
            content: "Recover your account password.",
        },
    ];
}

export async function loader({ request, context }) {
    return await redirectIfAuthenticated(request, context);
}

export async function action({ request }) {
    const formData = await request.formData();
    const email = formData.get("email");

    if (!email) {
        return { success: false, message: "Email is required" };
    }

    const { account } = createAdminClient(request);

    try {
        const token = await account.createRecoveryOTP(email);
        return {
            success: true,
            userId: token.userId,
            message:
                "If an account with this email exists, a 6-digit recovery code has been sent.",
        };
    } catch (error) {
        console.error("Recovery request error:", error);
        // We generally shouldn't reveal if the email exists or not usually, but for this app simplistic error handling:
        return {
            success: false,
            message: error.message || "Unable to send recovery email.",
        };
    }
}

/**
 * Forgot Password route that sends a 6-digit recovery OTP to the user's email
 * and navigates to /recovery?userId=... on success.
 */
export default function ForgotPassword() {
    const actionData = useActionData();
    const navigate = useNavigate();

    useEffect(() => {
        if (actionData?.success && actionData?.userId) {
            navigate(
                `/recovery?userId=${encodeURIComponent(actionData.userId)}`,
            );
        }
    }, [actionData, navigate]);

    return (
        <Container size={420} my={40}>
            <Title ta="center">Forgot Password?</Title>
            <Text c="dimmed" size="sm" ta="center" mt={5}>
                Enter your email to get a reset code
            </Text>

            <Paper withBorder shadow="md" p={30} mt={30} radius="md">
                {actionData?.message && (
                    <Alert
                        variant="light"
                        color={actionData.success ? "lime" : "red"}
                        title={actionData.success ? "Email Sent" : "Error"}
                        icon={
                            actionData.success ? (
                                <IconRosetteDiscountCheckFilled size={16} />
                            ) : (
                                <IconExclamationCircleFilled size={16} />
                            )
                        }
                        mb="md"
                    >
                        {actionData.message}
                    </Alert>
                )}

                <Form method="post">
                    <AutocompleteEmail required />
                    <Button
                        fullWidth
                        mt="xl"
                        type="submit"
                        color="lime"
                        onClick={() => trackEvent("forgot-password-submit")}
                    >
                        Send Reset Code
                    </Button>
                </Form>

                <Text ta="center" mt="md">
                    <Link
                        to="/login"
                        style={{ textDecoration: "none", color: "inherit" }}
                    >
                        <Text span c="blue" inherit>
                            Back to login
                        </Text>
                    </Link>
                </Text>
            </Paper>
        </Container>
    );
}
