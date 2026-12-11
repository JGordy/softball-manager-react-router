import { Form, Link } from "react-router";
import {
    ActionIcon,
    Box,
    Button,
    Container,
    Flex,
    Group,
    Image,
    SimpleGrid,
    Stack,
    Text,
    Title,
    rem,
} from "@mantine/core";

import {
    IconArrowRight,
    IconBolt,
    IconShieldLock,
    IconSparkles,
} from "@tabler/icons-react";

import homeDashboardImg from "@/assets/home-dashboard.jpg";
import { trackEvent } from "@/utils/analytics";
import branding from "@/constants/branding";

import classes from "../landing.module.css";

const SCOREBOARD_STATS = [
    { value: "3-Tap", label: "Live Game Scoring" },
    { value: "AI", label: "Lineups & Game Recaps" },
    { value: "Live", label: "Spray Charts & Analytics" },
    { value: "100%", label: "Mobile-First Dugout OS" },
];

/**
 * Split-screen Stadium Floodlight hero featuring RostrHQ branding,
 * auth-aware CTAs, an above-the-fold phone preview, and a scoreboard ticker.
 *
 * @param {object} props
 * @param {boolean} props.isAuthenticated - Whether the visitor has an active session.
 * @param {boolean} props.isDesktop - Whether the request came from a desktop user agent.
 * @param {boolean} props.isAdmin - Whether the authenticated user has admin access.
 */
export default function HeroSection({ isAuthenticated, isDesktop, isAdmin }) {
    const isMobile = !isDesktop;

    return (
        <>
            <Box component="section" id="top" className={classes.heroSection}>
                <img
                    src="/hero-desktop.jpg"
                    srcSet="/hero-mobile.jpg 480w, /hero-tablet.jpg 800w, /hero-desktop.jpg 1920w"
                    alt=""
                    sizes="100vw"
                    className={classes.heroBgImage}
                />
                <div className={classes.heroSpotlight} />
                <div className={classes.heroGridLines} />

                <Container
                    size="lg"
                    style={{ position: "relative", zIndex: 2 }}
                >
                    <Flex
                        direction={{ base: "column", md: "row" }}
                        align="center"
                        justify="space-between"
                        gap={{ base: 48, md: 56 }}
                    >
                        {/* Left Editorial Column */}
                        <Stack
                            flex={1}
                            gap="lg"
                            align={isMobile ? "center" : "flex-start"}
                            ta={isMobile ? "center" : "left"}
                            maw={580}
                        >
                            <span className={classes.heroEyebrow}>
                                <IconBolt size={14} />
                                Slow-Pitch &amp; Rec Softball OS
                            </span>

                            <Title order={1} className={classes.heroTitle}>
                                {branding.name}
                            </Title>

                            <Text
                                size="xl"
                                fw={700}
                                c="#c1eb33"
                                style={{ fontSize: rem(24), lineHeight: 1.25 }}
                            >
                                {branding.tagline}
                            </Text>

                            <Text
                                size="md"
                                c="rgba(226, 232, 240, 0.86)"
                                style={{ fontSize: rem(16), lineHeight: 1.65 }}
                            >
                                RostrHQ is a dedicated softball team management
                                application built for coaches, players, and
                                scorekeepers.
                            </Text>

                            <Box w="100%" mt="xs">
                                {isAuthenticated ? (
                                    <Stack
                                        gap="sm"
                                        w={isMobile ? "100%" : "auto"}
                                        maw={420}
                                        mx={isMobile ? "auto" : 0}
                                    >
                                        <Text
                                            c="white"
                                            fw={600}
                                            size="sm"
                                            bg="rgba(193, 235, 51, 0.14)"
                                            px="md"
                                            py={6}
                                            w="fit-content"
                                            mx={isMobile ? "auto" : 0}
                                            style={{
                                                borderRadius: 999,
                                                border: "1px solid rgba(193, 235, 51, 0.3)",
                                            }}
                                        >
                                            You are currently logged in.
                                        </Text>
                                        <Flex gap="sm" w="100%">
                                            <Button
                                                component={Link}
                                                to="/dashboard"
                                                onClick={() =>
                                                    trackEvent(
                                                        "go-to-dashboard",
                                                    )
                                                }
                                                size="xl"
                                                radius="xl"
                                                fullWidth={isMobile}
                                                className={
                                                    classes.limeCtaButton
                                                }
                                                style={{ flex: 1 }}
                                                rightSection={
                                                    <IconArrowRight size={20} />
                                                }
                                            >
                                                Go to Dashboard
                                            </Button>
                                            {isAdmin && (
                                                <ActionIcon
                                                    component={Link}
                                                    to="/admin"
                                                    onClick={() =>
                                                        trackEvent(
                                                            "go-to-admin",
                                                        )
                                                    }
                                                    aria-label="Admin Panel"
                                                    size={rem(60)}
                                                    radius="xl"
                                                    variant="white"
                                                    color="dark"
                                                    style={{ flexShrink: 0 }}
                                                >
                                                    <IconShieldLock size={28} />
                                                </ActionIcon>
                                            )}
                                        </Flex>
                                        <Form
                                            method="post"
                                            style={{ width: "100%" }}
                                        >
                                            <Button
                                                type="submit"
                                                size="lg"
                                                variant="outline"
                                                color="white"
                                                radius="xl"
                                                fullWidth
                                                style={{
                                                    color: "white",
                                                    borderColor:
                                                        "rgba(255,255,255,0.3)",
                                                }}
                                            >
                                                Log out
                                            </Button>
                                        </Form>
                                    </Stack>
                                ) : (
                                    <Group
                                        justify={
                                            isMobile ? "center" : "flex-start"
                                        }
                                        gap="md"
                                    >
                                        <Button
                                            component={Link}
                                            to="/login"
                                            onClick={() =>
                                                trackEvent("get-started")
                                            }
                                            size="xl"
                                            radius="xl"
                                            fullWidth={isMobile}
                                            className={classes.limeCtaButton}
                                            rightSection={
                                                <IconArrowRight size={20} />
                                            }
                                        >
                                            Get Started
                                        </Button>
                                        <Button
                                            component="a"
                                            href="#gameday"
                                            size="xl"
                                            variant="outline"
                                            radius="xl"
                                            fullWidth={isMobile}
                                            style={{
                                                color: "#ffffff",
                                                borderColor:
                                                    "rgba(255, 255, 255, 0.25)",
                                            }}
                                        >
                                            See It in Action
                                        </Button>
                                    </Group>
                                )}
                            </Box>
                        </Stack>

                        {/* Right Live Phone Preview */}
                        <Box flex={1} w="100%" maw={420}>
                            <Box className={classes.heroPhoneStage}>
                                <div className={classes.heroPhoneGlow} />

                                <Box
                                    className={classes.floatingChip}
                                    visibleFrom="sm"
                                    style={{ top: 28, left: -12 }}
                                >
                                    <IconSparkles size={18} color="#c1eb33" />
                                    <span>AI Lineups &amp; Recaps</span>
                                </Box>

                                <Box className={classes.phoneBezel}>
                                    <Box className={classes.phoneScreen}>
                                        <Image
                                            src={homeDashboardImg}
                                            alt="RostrHQ mobile command center showing sculpted team cards and upcoming game actions"
                                            fit="cover"
                                        />
                                    </Box>
                                </Box>

                                <Box
                                    className={classes.floatingChip}
                                    visibleFrom="sm"
                                    style={{ bottom: 36, right: -12 }}
                                >
                                    <span
                                        style={{
                                            width: 8,
                                            height: 8,
                                            borderRadius: "50%",
                                            backgroundColor: "#c1eb33",
                                        }}
                                    />
                                    <span>Live Gameday Scoring</span>
                                </Box>
                            </Box>
                        </Box>
                    </Flex>
                </Container>
            </Box>

            {/* Scoreboard Ticker Strip */}
            <Box className={classes.scoreboardStrip}>
                <Container size="lg">
                    <SimpleGrid cols={{ base: 2, sm: 4 }} spacing={0}>
                        {SCOREBOARD_STATS.map((stat) => (
                            <Box
                                key={stat.label}
                                className={classes.scoreboardCell}
                            >
                                <Text className={classes.scoreboardStat}>
                                    {stat.value}
                                </Text>
                                <Text size="xs" fw={700} c="dimmed" mt={4}>
                                    {stat.label}
                                </Text>
                            </Box>
                        ))}
                    </SimpleGrid>
                </Container>
            </Box>
        </>
    );
}
