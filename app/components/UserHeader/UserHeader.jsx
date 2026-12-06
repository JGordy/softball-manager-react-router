import { useState } from "react";
import { useOutletContext, useFetcher } from "react-router";

import {
    Alert,
    Avatar,
    Box,
    Button,
    Flex,
    Group,
    PinInput,
    Stack,
    Text,
    Title,
    useMantineTheme,
    Skeleton,
} from "@mantine/core";

import { IconRosetteDiscountCheckFilled } from "@tabler/icons-react";
import classes from "./UserHeader.module.css";
import UserStatsRow from "../UserStatsRow";
import DeferredLoader from "@/components/DeferredLoader";
import { getUserPhotoUrl } from "@/utils/avatars";

function UserStatsRowSkeleton() {
    return (
        <Group justify="center" gap="md" mt="md" mb="sm">
            {[1, 2, 3].map((i) => (
                <Group
                    key={i}
                    gap="sm"
                    style={{
                        padding: "8px 12px",
                        border: "1px solid rgba(255,255,255,0.05)",
                        borderRadius: "8px",
                        minWidth: 100,
                        backgroundColor: "rgba(255,255,255,0.02)",
                    }}
                >
                    <Skeleton height={28} width={28} radius="sm" />
                    <Stack gap={4}>
                        <Skeleton height={14} width={20} radius="xl" />
                        <Skeleton height={10} width={35} radius="xl" />
                    </Stack>
                </Group>
            ))}
        </Group>
    );
}

export default function UserHeader({ children, subText, stats }) {
    const context = useOutletContext();
    const { user, isVerified, isDesktop = false } = context || {};
    const theme = useMantineTheme();

    const [emailSent, setEmailSent] = useState(false);
    const [showCodeInput, setShowCodeInput] = useState(false);
    const [verificationCode, setVerificationCode] = useState("");
    const fetcher = useFetcher();
    const verifyFetcher = useFetcher();

    const handleReverificationEmailClick = () => {
        fetcher.submit(
            {},
            { method: "post", action: "/api/resend-verification" },
        );
        setEmailSent(true);
        setShowCodeInput(true);
    };

    const handleVerifyCodeSubmit = (e) => {
        e.preventDefault();
        if (verificationCode.length !== 6) return;
        verifyFetcher.submit(
            { code: verificationCode },
            { method: "post", action: "/verify" },
        );
    };

    const renderStatsRow = () => {
        if (!stats) return null;
        if (typeof stats.then === "function") {
            return (
                <DeferredLoader
                    resolve={stats}
                    fallback={<UserStatsRowSkeleton />}
                >
                    {(resolvedStats) => <UserStatsRow stats={resolvedStats} />}
                </DeferredLoader>
            );
        }
        return <UserStatsRow stats={stats} />;
    };

    const avatarUrl = getUserPhotoUrl({
        userId: user?.$id,
        name: user?.name || user?.email,
        size: 80,
    });

    const avatarElement = (
        <Box className={classes.avatarWrapper}>
            <div className={classes.ring} />
            <Avatar
                src={avatarUrl}
                color="lime"
                name={user?.name}
                alt={user?.name}
                size={80}
                radius="100%"
            />
        </Box>
    );

    return (
        <Box pos="relative" mt="md" mb={isDesktop ? "xl" : "lg"}>
            {!isDesktop && children && (
                <Box pos="absolute" top={0} right={0} style={{ zIndex: 10 }}>
                    {children}
                </Box>
            )}

            {isDesktop ? (
                <Flex direction="row" align="center" justify="space-between">
                    <Group gap="md" wrap="nowrap" style={{ flex: 1 }}>
                        {avatarElement}

                        <Stack align="flex-start" gap={2}>
                            <Title order={2} className={classes.name}>
                                <Group gap={4} justify="flex-start">
                                    {`Hello, ${user?.name?.split(" ")?.[0]}!`}
                                    {isVerified && (
                                        <IconRosetteDiscountCheckFilled
                                            size={20}
                                            color={theme.colors.blue[6]}
                                            className={classes.verifiedIcon}
                                        />
                                    )}
                                </Group>
                            </Title>
                            {subText && (
                                <Text
                                    size="sm"
                                    fw={500}
                                    className={classes.subText}
                                >
                                    {subText}
                                </Text>
                            )}
                        </Stack>
                    </Group>

                    <Box
                        style={{
                            flex: 1,
                            display: "flex",
                            justifyContent: "center",
                        }}
                    >
                        {renderStatsRow()}
                    </Box>

                    <Group justify="flex-end" style={{ flex: 1 }}>
                        {children}
                    </Group>
                </Flex>
            ) : (
                <Stack align="center" gap="md">
                    {avatarElement}

                    <Stack align="center" gap={2}>
                        <Title order={2} className={classes.name}>
                            <Group gap={4} justify="center">
                                {`Hello, ${user?.name?.split(" ")?.[0]}!`}
                                {isVerified && (
                                    <IconRosetteDiscountCheckFilled
                                        size={20}
                                        color={theme.colors.blue[6]}
                                        className={classes.verifiedIcon}
                                    />
                                )}
                            </Group>
                        </Title>
                        {subText && (
                            <Text
                                size="sm"
                                fw={500}
                                className={classes.subText}
                            >
                                {subText}
                            </Text>
                        )}
                    </Stack>

                    {renderStatsRow()}
                </Stack>
            )}

            {!isVerified && (
                <Alert
                    mt="md"
                    variant="light"
                    color="red"
                    title="Email not yet verified"
                    style={{ width: "100%" }}
                >
                    Your email is not verified and certain features may not be
                    available until complete. Check your inbox for a 6-digit
                    verification code or request a new one.
                    {verifyFetcher.data?.error && (
                        <Text size="xs" c="red" mt="xs" fw={500}>
                            {verifyFetcher.data.error}
                        </Text>
                    )}
                    {showCodeInput && (
                        <form onSubmit={handleVerifyCodeSubmit}>
                            <Stack gap="xs" mt="md" align="center">
                                <PinInput
                                    length={6}
                                    type="number"
                                    oneTimeCode
                                    size="sm"
                                    value={verificationCode}
                                    onChange={setVerificationCode}
                                    disabled={
                                        verifyFetcher.state === "submitting"
                                    }
                                    aria-label="6-digit verification code"
                                />
                                <Button
                                    type="submit"
                                    variant="filled"
                                    size="xs"
                                    color="lime"
                                    autoContrast
                                    fullWidth
                                    loading={
                                        verifyFetcher.state === "submitting"
                                    }
                                    disabled={verificationCode.length !== 6}
                                >
                                    Verify Code
                                </Button>
                            </Stack>
                        </form>
                    )}
                    <Group grow mt="md" gap="xs">
                        {!showCodeInput && (
                            <Button
                                variant="light"
                                size="xs"
                                color="red"
                                onClick={() => setShowCodeInput(true)}
                            >
                                Enter Code
                            </Button>
                        )}
                        <Button
                            variant="filled"
                            size="xs"
                            color="red"
                            loading={fetcher.state === "submitting"}
                            onClick={handleReverificationEmailClick}
                            disabled={emailSent}
                        >
                            {emailSent
                                ? "Code Sent!"
                                : "Resend Verification Code"}
                        </Button>
                    </Group>
                </Alert>
            )}
        </Box>
    );
}
