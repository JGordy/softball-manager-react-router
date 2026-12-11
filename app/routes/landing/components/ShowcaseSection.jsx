import { useMemo, useState } from "react";

import { Carousel } from "@mantine/carousel";
import Autoplay from "embla-carousel-autoplay";
import {
    Badge,
    Box,
    Container,
    Flex,
    Group,
    Image,
    List,
    Stack,
    Text,
    ThemeIcon,
    Title,
    rem,
} from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";

import dashboardImg from "@/assets/scoring-dashboard.png";
import fieldImg from "@/assets/touch-to-score.jpg";
import scoringImg from "@/assets/advance-runners.jpg";
import homeDashboardImg from "@/assets/home-dashboard.jpg";
import previousMatchupsImg from "@/assets/previous-matchups.jpg";
import defensivePlaybookImg from "@/assets/defensive-playbook.jpg";
import sprayChartImg from "@/assets/spray-chart.png";
import awardVoteImg from "@/assets/award-vote.png";
import gameAwardImg from "@/assets/game-award.png";
import playerAwardsImg from "@/assets/player-awards.png";
import aiSportsColumnImg from "@/assets/ai-sports-column.png";
import playerAchievementsImg from "@/assets/player-achievements.png";

import classes from "../landing.module.css";

const AUTOPLAY_DELAY_AWARDS = 4500;

const GAMEDAY_STEPS = [
    {
        step: "01",
        shortLabel: "01 Result",
        title: "Select the Result",
        description:
            "Tap 1B, 2B, HR, walk, or out type from a thumb-friendly dugout pad with live batter stats.",
        src: dashboardImg,
        alt: "Screenshot showing the live game scoring dashboard with real-time batter stats and result buttons",
    },
    {
        step: "02",
        shortLabel: "02 Location",
        title: "Choose Hit Location",
        description:
            "Touch and drag across the field to pinpoint exact ball placement and fielder responsibility.",
        src: fieldImg,
        alt: "Screenshot of the touch-and-drag field input interface for recording hit locations",
    },
    {
        step: "03",
        shortLabel: "03 Runners",
        title: "Adjust Runners",
        description:
            "Drag runners along the base paths (or to Out) and confirm the entire play in one tap.",
        src: scoringImg,
        alt: "Screenshot demonstrating drag-and-drop runner advancement on the diamond",
    },
];

const ARENA_TABS = [
    {
        id: "dashboard",
        label: "Home Dashboard",
        badge: "Command Center",
        color: "lime",
        title: "Your dugout, unified",
        description:
            "Navigate teams, confirm attendance in-place, and jump straight to lineups or gameday from a cyber-athletic mobile hub.",
        features: [
            "Sculpted team cards with one-tap season, game, and roster access",
            "In-place RSVP drawer and upcoming game countdowns",
            "Direct launch into lineup builder or live scoring",
        ],
        images: [
            {
                src: homeDashboardImg,
                alt: "Screenshot of the redesigned mobile home dashboard with sculpted team cards and upcoming event actions",
            },
        ],
    },
    {
        id: "matchups",
        label: "Previous Matchups",
        badge: "Scouting",
        color: "indigo",
        title: "Know every opponent before first pitch",
        description:
            "Inspect head-to-head series records, win/loss streaks, and aggregated batting slash lines against any team on your schedule.",
        features: [
            "All-time series record, streak, R/G, RA/G, and run differential",
            "Series batting AVG, OBP, SLG, and OPS across logged games",
            "Swipeable Past Meetings cards with lineups, plays, and recaps",
        ],
        images: [
            {
                src: previousMatchupsImg,
                alt: "Screenshot of the Opponent Previous Matchups drawer showing all-time record, streak, and series slash line",
            },
        ],
    },
    {
        id: "playbook",
        label: "Defensive Playbook",
        badge: "Tactical Training",
        color: "teal",
        title: "Master every defensive play",
        description:
            "Prepare your infield and outfield with an interactive slow-pitch defensive playbook built around 100 real game situations.",
        features: [
            "100 slow-pitch scenarios across every base and out state",
            "Color-coded Primary, Cutoff, Coverage, and Backup roles",
            "Animated ball flight, throw vectors, and 0.5x/1.0x scrubber",
        ],
        images: [
            {
                src: defensivePlaybookImg,
                alt: "Screenshot of the Defensive Playbook showing fielder roles, hit trajectory, and throw vectors on a softball diamond",
            },
        ],
    },
    {
        id: "ai-recaps",
        label: "AI Coverage",
        badge: "AI Journalist",
        color: "grape",
        title: "Your personal sports journalist",
        description:
            "No more boring box scores. Get automatically generated, professional sports columns summarizing your team's performance immediately after the final out.",
        features: [
            "Automated newspaper-style editorial write-ups",
            "Highlights key plays and game-changing moments",
            "Makes every recreational league feel like the pros",
        ],
        images: [
            {
                src: aiSportsColumnImg,
                alt: "AI Sports Column newspaper-style write-up for a game final",
            },
        ],
    },
    {
        id: "insights",
        label: "Batting Insights",
        badge: "Insights",
        color: "red",
        title: "Advanced batting analytics",
        description:
            "Go beyond the box score. Visualize player tendencies with generated spray charts and advanced stats.",
        features: [
            "Visual spray charts for every player",
            "Filter by batting side (Left/Right), hit type or location",
            "Identify gaps and hitting preferences",
        ],
        images: [
            {
                src: sprayChartImg,
                alt: "Visual spray chart showing a player's hit distribution across the field",
            },
        ],
    },
    {
        id: "awards",
        label: "Awards & Milestones",
        badge: "Recognition",
        color: "orange",
        title: "Achievements & awards",
        description:
            "Track player milestones and celebrate outstanding performances. Build team engagement with real-time achievements and post-game awards.",
        features: [
            "In-game achievements with color-coded rarity tiers",
            "Fun, unlockable milestones on player profiles",
            "Post-game voting for MVP and key accolades",
        ],
        images: [
            {
                src: playerAchievementsImg,
                alt: "Player profile view showing unlocked milestones and achievements with rarity tags",
            },
            {
                src: awardVoteImg,
                alt: "Interface for voting on post-game awards and MVPs",
            },
            {
                src: gameAwardImg,
                alt: "Display of the 'Game Ball' award given to the MVP",
            },
            {
                src: playerAwardsImg,
                alt: "Profile view showing a collection of player awards and badges",
            },
        ],
    },
];

/**
 * Displays a single screenshot or multi-slide carousel inside a sleek phone bezel.
 *
 * @param {object} props
 * @param {{ src: string, alt: string }[]} props.images - One or more screenshots to display.
 */
function PhoneShowcaseMedia({ images }) {
    const autoplay = useMemo(
        () => Autoplay({ delay: AUTOPLAY_DELAY_AWARDS }),
        [],
    );

    if (images.length === 1) {
        return (
            <Box className={classes.phoneBezel} mx="auto">
                <Box className={classes.phoneScreen}>
                    <Image
                        src={images[0].src}
                        alt={images[0].alt}
                        h={{ base: 440, md: 500 }}
                        fit="contain"
                        loading="lazy"
                    />
                </Box>
            </Box>
        );
    }

    return (
        <Box className={classes.phoneBezel} mx="auto">
            <Box className={classes.phoneScreen}>
                <Carousel
                    withIndicators
                    loop
                    align="center"
                    plugins={[autoplay]}
                    onMouseEnter={autoplay.stop}
                    onMouseLeave={autoplay.reset}
                    nextControlProps={{ "aria-label": "Next slide" }}
                    previousControlProps={{ "aria-label": "Previous slide" }}
                    classNames={{
                        control: classes.carouselControl,
                        indicator: classes.carouselIndicator,
                    }}
                >
                    {images.map((img) => (
                        <Carousel.Slide key={img.alt}>
                            <Image
                                src={img.src}
                                alt={img.alt}
                                h={{ base: 440, md: 500 }}
                                fit="contain"
                                loading="lazy"
                            />
                        </Carousel.Slide>
                    ))}
                </Carousel>
            </Box>
        </Box>
    );
}

/**
 * Interactive product showcase featuring the 3-Tap Gameday Loop stepper
 * and the tabbed Arena feature explorer.
 */
export default function ShowcaseSection() {
    const [activeStepIdx, setActiveStepIdx] = useState(0);
    const [activeTabId, setActiveTabId] = useState(ARENA_TABS[0].id);

    const activeStep = GAMEDAY_STEPS[activeStepIdx];
    const activeTab =
        ARENA_TABS.find((tab) => tab.id === activeTabId) || ARENA_TABS[0];

    return (
        <>
            {/* Band 1: The 3-Tap Gameday Loop */}
            <Box
                component="section"
                id="gameday"
                className={classes.showcaseBand}
                py={{ base: 72, md: 96 }}
            >
                <Container size="lg">
                    <Flex
                        direction={{ base: "column", md: "row" }}
                        gap={{ base: 40, md: 64 }}
                        align="center"
                    >
                        <Stack flex={1} gap="md" w="100%">
                            <Badge
                                variant="light"
                                color="blue"
                                size="lg"
                                w="fit-content"
                            >
                                Game Day
                            </Badge>
                            <Title
                                order={2}
                                fz={{ base: rem(32), md: rem(42) }}
                                fw={900}
                            >
                                Score games in real-time
                            </Title>
                            <Text c="dimmed" size="lg">
                                An intuitive, touch-first 3-tap workflow
                                designed for the dugout. Every play updates box
                                scores, spray charts, and team stats live.
                            </Text>

                            {/* Desktop: Full 3-Step Vertical Stack */}
                            <Stack gap="sm" mt="sm" visibleFrom="md">
                                {GAMEDAY_STEPS.map((item, idx) => {
                                    const isActive = idx === activeStepIdx;
                                    return (
                                        <button
                                            key={item.step}
                                            type="button"
                                            aria-pressed={isActive}
                                            onClick={() =>
                                                setActiveStepIdx(idx)
                                            }
                                            className={`${classes.stepButton} ${
                                                isActive
                                                    ? classes.stepButtonActive
                                                    : ""
                                            }`}
                                        >
                                            <span
                                                className={classes.stepNumber}
                                            >
                                                {item.step}
                                            </span>
                                            <Stack gap={2}>
                                                <Text fw={800} size="md">
                                                    {item.title}
                                                </Text>
                                                <Text
                                                    size="sm"
                                                    c="dimmed"
                                                    lh={1.5}
                                                >
                                                    {item.description}
                                                </Text>
                                            </Stack>
                                        </button>
                                    );
                                })}
                            </Stack>

                            {/* Mobile: Compact 1-Row Step Bar + Active Description */}
                            <Stack gap="xs" hiddenFrom="md">
                                <Box className={classes.mobileStepBar}>
                                    {GAMEDAY_STEPS.map((item, idx) => {
                                        const isActive = idx === activeStepIdx;
                                        return (
                                            <button
                                                key={item.step}
                                                type="button"
                                                aria-pressed={isActive}
                                                onClick={() =>
                                                    setActiveStepIdx(idx)
                                                }
                                                className={`${classes.mobileStepPill} ${
                                                    isActive
                                                        ? classes.mobileStepPillActive
                                                        : ""
                                                }`}
                                            >
                                                {item.shortLabel}
                                            </button>
                                        );
                                    })}
                                </Box>
                                <Text
                                    size="sm"
                                    c="dimmed"
                                    ta="center"
                                    lh={1.45}
                                >
                                    <Text
                                        component="span"
                                        fw={800}
                                        c="var(--mantine-color-text)"
                                    >
                                        {activeStep.title}:{" "}
                                    </Text>
                                    {activeStep.description}
                                </Text>
                            </Stack>
                        </Stack>

                        <Box flex={1} w="100%">
                            <Box className={classes.phoneBezel} mx="auto">
                                <Box className={classes.phoneScreen}>
                                    <Image
                                        src={activeStep.src}
                                        alt={activeStep.alt}
                                        w="100%"
                                        h="auto"
                                        fit="contain"
                                    />
                                </Box>
                            </Box>
                            <Text
                                ta="center"
                                size="sm"
                                c="dimmed"
                                mt="md"
                                visibleFrom="md"
                            >
                                Step {activeStep.step}: {activeStep.title}
                            </Text>
                        </Box>
                    </Flex>
                </Container>
            </Box>

            {/* Band 2: Tabbed Arena Explorer */}
            <Container
                component="section"
                id="arena"
                size="lg"
                py={{ base: 72, md: 96 }}
            >
                <Stack align="center" mb={36}>
                    <Badge variant="light" color="lime" size="lg" radius="sm">
                        Explore the Platform
                    </Badge>
                    <Title
                        order={2}
                        ta="center"
                        fz={{ base: rem(30), md: rem(42) }}
                        fw={900}
                    >
                        Built for every role on the roster
                    </Title>
                    <Group justify="center" gap="xs" mt="sm" role="tablist">
                        {ARENA_TABS.map((tab) => {
                            const isSelected = tab.id === activeTab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isSelected}
                                    onClick={() => setActiveTabId(tab.id)}
                                    className={`${classes.tabPill} ${
                                        isSelected ? classes.tabPillActive : ""
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </Group>
                </Stack>

                <Box className={classes.showcaseStage} role="tabpanel">
                    <Flex
                        direction={{ base: "column-reverse", md: "row" }}
                        gap={{ base: 36, md: 56 }}
                        align="center"
                    >
                        <Box flex={1} w="100%">
                            <PhoneShowcaseMedia images={activeTab.images} />
                        </Box>

                        <Stack flex={1} gap="md">
                            <Badge
                                variant="light"
                                color={activeTab.color}
                                size="lg"
                                w="fit-content"
                            >
                                {activeTab.badge}
                            </Badge>
                            <Title
                                order={3}
                                fz={{ base: rem(28), md: rem(38) }}
                                fw={900}
                            >
                                {activeTab.title}
                            </Title>
                            <Text c="dimmed" size="lg">
                                {activeTab.description}
                            </Text>
                            <List
                                spacing="sm"
                                size="md"
                                mt="sm"
                                center
                                icon={
                                    <ThemeIcon
                                        color={activeTab.color}
                                        size={24}
                                        radius="xl"
                                    >
                                        <IconCheck size={14} />
                                    </ThemeIcon>
                                }
                            >
                                {activeTab.features.map((feature) => (
                                    <List.Item key={feature}>
                                        {feature}
                                    </List.Item>
                                ))}
                            </List>
                        </Stack>
                    </Flex>
                </Box>
            </Container>
        </>
    );
}
