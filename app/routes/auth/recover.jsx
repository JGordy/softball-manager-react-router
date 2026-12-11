import { useEffect, useState } from "react";
import {
    Link,
    useSearchParams,
    useActionData,
    useNavigate,
} from "react-router";

import {
    Alert,
    Button,
    Group,
    Paper,
    PasswordInput,
    PinInput,
    Stack,
    Text,
    Title,
} from "@mantine/core";

import {
    IconRosetteDiscountCheckFilled,
    IconExclamationCircleFilled,
} from "@tabler/icons-react";

import FormWrapper from "@/forms/FormWrapper";

import { createAdminClient } from "@/utils/appwrite/server";

import classes from "@/styles/inputs.module.css";

/**
 * Complete password recovery using a 6-digit OTP (or legacy recovery secret)
 * and a new password.
 *
 * @param {object} args - React Router action arguments
 * @param {Request} args.request - Incoming HTTP request
 * @returns {Promise<{success: boolean, message: string}>}
 */
export async function action({ request }) {
    const formData = await request.formData();
    const userId = String(formData.get("userId") || "").trim();
    const secret = String(formData.get("secret") || "").trim();
    const isLegacy = formData.get("isLegacy") === "true";
    const newPassword = formData.get("newPassword");
    const confirmPassword = formData.get("confirmPassword");

    if (!userId || !secret) {
        return {
            success: false,
            message: "User ID and recovery code are required.",
        };
    }

    if (!isLegacy && !/^\d{6}$/.test(secret)) {
        return {
            success: false,
            message: "Please enter the 6-digit recovery code.",
        };
    }

    if (newPassword !== confirmPassword) {
        return { success: false, message: "Passwords do not match" };
    }

    try {
        const { account } = createAdminClient(request);
        await account.updateRecoveryOTP(userId, secret, newPassword);

        return {
            success: true,
            message: "Password updated successfully",
        };
    } catch (error) {
        console.error("Password recovery error:", error);
        return {
            message: error?.message || "Error: Could not update password.",
            success: false,
        };
    }
}

/**
 * Password recovery route supporting in-app 6-digit OTP entry via
 * ?userId=... as well as legacy ?userId=...&secret=... links.
 */
export default function Recover() {
    const [searchParams] = useSearchParams();
    const actionData = useActionData();
    const navigate = useNavigate();

    const [params] = useState({
        secret: searchParams.get("secret"),
        userId: searchParams.get("userId"),
    });
    const { secret: secretFromUrl, userId } = params;
    const isLegacyLink = Boolean(userId && secretFromUrl);
    const [code, setCode] = useState("");

    useEffect(() => {
        if (actionData?.success) {
            setTimeout(() => {
                navigate("/login");
            }, 2500);
        }
    }, [actionData, navigate]);

    return (
        <Paper p="xl">
            <Title order={2} mb="lg">
                Create a new password
            </Title>
            {userId ? (
                <>
                    {actionData?.message && (
                        <Alert
                            variant="light"
                            color={actionData.success ? "lime" : "red"}
                            icon={
                                actionData.success ? (
                                    <IconRosetteDiscountCheckFilled size={16} />
                                ) : (
                                    <IconExclamationCircleFilled size={16} />
                                )
                            }
                        >
                            {actionData.message}
                        </Alert>
                    )}
                    <Text my="lg" c="dimmed">
                        {isLegacyLink
                            ? "Your new password must be different from your previous used passwords."
                            : "Enter the 6-digit recovery code sent to your email and choose a new password."}
                    </Text>
                    <FormWrapper
                        action="reset-password"
                        actionRoute="/recovery"
                        confirmText="Submit new password"
                        hideButtons
                    >
                        <input type="hidden" name="userId" value={userId} />
                        {isLegacyLink ? (
                            <>
                                <input
                                    type="hidden"
                                    name="secret"
                                    value={secretFromUrl}
                                />
                                <input
                                    type="hidden"
                                    name="isLegacy"
                                    value="true"
                                />
                            </>
                        ) : (
                            <>
                                <input
                                    type="hidden"
                                    name="secret"
                                    value={code}
                                />
                                <Stack align="flex-start" gap="xs" mt="md">
                                    <Text size="sm" fw={500}>
                                        Recovery Code
                                    </Text>
                                    <PinInput
                                        length={6}
                                        type="number"
                                        oneTimeCode
                                        value={code}
                                        onChange={setCode}
                                        aria-label="6-digit recovery code"
                                    />
                                </Stack>
                            </>
                        )}
                        <PasswordInput
                            className={classes.inputs}
                            type="password"
                            name="newPassword"
                            label="New Password"
                            description="Must be at least 8 characters long"
                            mt="md"
                            withAsterisk
                        />
                        <PasswordInput
                            className={classes.inputs}
                            type="password"
                            name="confirmPassword"
                            label="Confirm Password"
                            description="Both passwords must match"
                            mt="md"
                            withAsterisk
                        />
                        <Button
                            mt="xl"
                            type="submit"
                            color="lime"
                            autoContrast
                            fullWidth
                            disabled={!isLegacyLink && code.length !== 6}
                        >
                            Reset Password
                        </Button>
                    </FormWrapper>
                    {!isLegacyLink && (
                        <Group justify="center" gap="xs" mt="md">
                            <Text size="xs" c="dimmed">
                                Didn&apos;t receive a code?
                            </Text>
                            <Link
                                to="/forgot-password"
                                style={{ textDecoration: "none" }}
                            >
                                <Text size="xs" c="blue">
                                    Request a new code
                                </Text>
                            </Link>
                        </Group>
                    )}
                </>
            ) : (
                <>
                    <Text mt="xl">
                        You have reached an invalid password reset link.
                    </Text>
                    <Text mt="md" size="sm">
                        <Link
                            to="/forgot-password"
                            style={{ textDecoration: "none" }}
                        >
                            <Text span c="blue" inherit>
                                Request a new reset code
                            </Text>
                        </Link>
                    </Text>
                </>
            )}
        </Paper>
    );
}
