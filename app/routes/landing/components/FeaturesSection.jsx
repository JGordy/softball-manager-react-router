import {
    Badge,
    Box,
    Card,
    Container,
    Flex,
    Group,
    SimpleGrid,
    Stack,
    Text,
    ThemeIcon,
    Title,
    rem,
} from "@mantine/core";
import {
    IconAward,
    IconBell,
    IconCalendarStats,
    IconChartBar,
    IconClipboardList,
    IconDeviceMobile,
    IconDeviceMobileMessage,
    IconHistory,
    IconShieldCheck,
    IconSparkles,
    IconTrophy,
    IconUserPlus,
    IconUsers,
} from "@tabler/icons-react";

import classes from "../landing.module.css";

const MASONRY_FEATURES = [
    {
        icon: IconClipboardList,
        color: "blue",
        featured: true,
        shape: classes.shapeChamferRight,
        title: "Dynamic Game Scoring",
        description:
            "Intuitive scoring interface that updates player stats and team analytics in real-time.",
        visual: (
            <Group gap={6} mt="md">
                {[
                    {
                        label: "1B",
                        bg: "rgba(193, 235, 51, 0.2)",
                        c: "#c1eb33",
                    },
                    {
                        label: "2B",
                        bg: "rgba(193, 235, 51, 0.2)",
                        c: "#c1eb33",
                    },
                    {
                        label: "HR",
                        bg: "rgba(193, 235, 51, 0.28)",
                        c: "#c1eb33",
                    },
                    { label: "K", bg: "rgba(239, 68, 68, 0.2)", c: "#f87171" },
                ].map((btn) => (
                    <Box
                        key={btn.label}
                        px={10}
                        py={4}
                        style={{
                            borderRadius: 8,
                            backgroundColor: btn.bg,
                            color: btn.c,
                            fontSize: "0.75rem",
                            fontWeight: 800,
                        }}
                    >
                        {btn.label}
                    </Box>
                ))}
            </Group>
        ),
    },
    {
        icon: IconDeviceMobileMessage,
        color: "orange",
        shape: classes.shapeAsymmetric,
        title: "Attendance Tracking",
        description: "Know who is showing up before game day.",
        visual: (
            <Group gap={6} mt="md">
                <Badge size="xs" variant="light" color="lime">
                    11 Going
                </Badge>
                <Badge size="xs" variant="light" color="orange">
                    2 Maybe
                </Badge>
                <Badge size="xs" variant="light" color="red">
                    1 Out
                </Badge>
            </Group>
        ),
    },
    {
        icon: IconUsers,
        color: "grape",
        shape: classes.shapeChamferLeft,
        title: "Team Management",
        description: "Centralize your roster and player details.",
    },
    {
        icon: IconTrophy,
        color: "yellow",
        shape: classes.shapeChamferLeft,
        title: "Game Awards & Voting",
        description:
            "Keep the friendly rivalry alive with peer-voted MVPs and superlatives.",
        visual: (
            <Group gap={6} mt="md">
                {["Game MVP", "Golden Glove", "Slugger"].map((award) => (
                    <Badge key={award} size="xs" variant="light" color="yellow">
                        {award}
                    </Badge>
                ))}
            </Group>
        ),
    },
    {
        icon: IconChartBar,
        color: "red",
        shape: classes.shapePillTop,
        title: "Player Analytics",
        description:
            "Visualize player performance with deep statistical insights.",
        visual: (
            <Box
                mt="md"
                p="xs"
                style={{
                    borderRadius: 12,
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid rgba(255, 255, 255, 0.06)",
                }}
            >
                <Group justify="space-between" gap="xs">
                    {[
                        { stat: "AVG", val: ".462", c: "#a9e34b" },
                        { stat: "OBP", val: ".518", c: "#22b8cf" },
                        { stat: "SLG", val: ".769", c: "#cc5de8" },
                        { stat: "OPS", val: "1.287", c: "#ff922b" },
                    ].map((item) => (
                        <Stack key={item.stat} gap={0} align="center">
                            <Text size="10px" fw={700} c="dimmed">
                                {item.stat}
                            </Text>
                            <Text size="xs" fw={900} c={item.c}>
                                {item.val}
                            </Text>
                        </Stack>
                    ))}
                </Group>
            </Box>
        ),
    },
    {
        icon: IconBell,
        color: "cyan",
        shape: classes.shapeChamferRight,
        title: "Push Notifications",
        description:
            "Receive instant mobile alerts for RSVP requests, schedule changes, and real-time game updates.",
    },
    {
        icon: IconUserPlus,
        color: "pink",
        shape: classes.shapeAsymmetric,
        title: "Guest Player Conversion",
        description:
            "Reuse former subs in lineups and convert them to full members with retroactive stats.",
    },
    {
        icon: IconHistory,
        color: "indigo",
        shape: classes.shapeChamferRight,
        title: "Opponent & Matchup History",
        description:
            "Track head-to-head records, streaks, and series slash lines against every team.",
        visual: (
            <Group gap={6} mt="md">
                <Badge size="xs" variant="light" color="lime">
                    12-4 Series
                </Badge>
                <Badge size="xs" variant="light" color="indigo">
                    W3 Streak
                </Badge>
            </Group>
        ),
    },
    {
        icon: IconDeviceMobile,
        color: "teal",
        shape: classes.shapeChamferLeft,
        title: "Mobile Command Center",
        description:
            "Sculpted team cards, quick actions, and in-place RSVP built for game day.",
    },
    {
        icon: IconAward,
        color: "violet",
        shape: classes.shapePillTop,
        title: "In-Game Achievements",
        description:
            "Unlock unique milestone awards and track rarity tiers on your player profile.",
        visual: (
            <Group gap={8} mt="md">
                {[
                    { label: "Rare", c: "#38bdf8" },
                    { label: "Epic", c: "#c084fc" },
                    { label: "Legendary", c: "#fb923c" },
                ].map((tier) => (
                    <Group key={tier.label} gap={4}>
                        <span
                            style={{
                                width: 7,
                                height: 7,
                                borderRadius: "50%",
                                backgroundColor: tier.c,
                            }}
                        />
                        <Text size="11px" fw={700} c="dimmed">
                            {tier.label}
                        </Text>
                    </Group>
                ))}
            </Group>
        ),
    },
    {
        icon: IconCalendarStats,
        color: "lime",
        shape: classes.shapeAsymmetric,
        title: "Season Schedules",
        description: "Keep track of games and locations easily.",
    },
    {
        icon: IconShieldCheck,
        color: "lime",
        shape: classes.shapeChamferLeft,
        title: "Defensive Playbook",
        description:
            "Interactive 100-scenario slow-pitch training engine with fielder movement and throw vectors.",
    },
];

/**
 * Pinterest-style masonry feature grid topped by an AI coaching spotlight,
 * combining varied card shapes with compact stat and status visuals.
 */
export default function FeaturesSection() {
    return (
        <Container
            component="section"
            id="features"
            size="lg"
            py={{ base: 72, md: 96 }}
        >
            <Stack align="center" mb={48}>
                <Badge variant="light" color="lime" size="lg" radius="sm">
                    The Synthetic Arena
                </Badge>
                <Title
                    order={2}
                    ta="center"
                    fz={{ base: rem(32), md: rem(44) }}
                    fw={900}
                >
                    Everything you need to manage your team
                </Title>
                <Text c="dimmed" ta="center" maw={600} fz="lg">
                    Ditch the spreadsheets and group chats. RostrHQ brings
                    advanced tools to your recreational league.
                </Text>
            </Stack>

            {/* Full-Width AI Spotlight Card */}
            <Card
                className={`${classes.bentoCard} ${classes.aiBentoCard} ${classes.shapeChamferRight}`}
                mb={24}
            >
                <Flex
                    direction={{ base: "column", sm: "row" }}
                    align={{ base: "flex-start", sm: "center" }}
                    gap="lg"
                >
                    <ThemeIcon
                        size={56}
                        radius="md"
                        variant="gradient"
                        gradient={{ from: "grape", to: "cyan", deg: 135 }}
                        style={{ flexShrink: 0 }}
                    >
                        <IconSparkles size={30} color="white" />
                    </ThemeIcon>
                    <Stack gap="sm" style={{ flex: 1 }}>
                        <Text
                            fw={900}
                            size="xl"
                            variant="gradient"
                            gradient={{
                                from: "grape.4",
                                to: "cyan.4",
                                deg: 135,
                            }}
                        >
                            AI-Powered Features
                        </Text>
                        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                            <Stack gap={4}>
                                <Text fw={700} size="md">
                                    Smart Lineups
                                </Text>
                                <Text size="sm" c="dimmed" lh={1.55}>
                                    Generate the best lineup available using
                                    in-depth game and individual player history.
                                </Text>
                            </Stack>
                            <Stack gap={4}>
                                <Text fw={700} size="md">
                                    Game Recaps
                                </Text>
                                <Text size="sm" c="dimmed" lh={1.55}>
                                    Receive automatically generated,
                                    newspaper-style editorial game summaries
                                    instantly after the final out.
                                </Text>
                            </Stack>
                        </SimpleGrid>
                    </Stack>
                </Flex>
            </Card>

            {/* Mobile Swipe Hint */}
            <Text
                hiddenFrom="sm"
                size="xs"
                fw={700}
                c="dimmed"
                ta="right"
                mb="xs"
            >
                Swipe to explore &rarr;
            </Text>

            {/* Pinterest-Style Masonry Columns (Swipe Track on Mobile) */}
            <Box className={classes.masonryGrid}>
                {MASONRY_FEATURES.map((feature) => (
                    <Card
                        key={feature.title}
                        className={`${classes.bentoCard} ${feature.shape} ${
                            feature.featured ? classes.playbookBentoCard : ""
                        }`}
                    >
                        {feature.featured && (
                            <svg
                                viewBox="0 0 100 100"
                                className={classes.diamondWatermark}
                                aria-hidden="true"
                            >
                                <polygon
                                    points="50,10 90,50 50,90 10,50"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                />
                            </svg>
                        )}
                        <ThemeIcon
                            size={46}
                            radius="md"
                            variant="light"
                            color={feature.color}
                            mb="md"
                        >
                            <feature.icon size={24} />
                        </ThemeIcon>
                        <Text fw={800} size="lg" mb={6}>
                            {feature.title}
                        </Text>
                        <Text size="sm" c="dimmed" lh={1.6}>
                            {feature.description}
                        </Text>
                        {feature.visual}
                    </Card>
                ))}
            </Box>
        </Container>
    );
}
