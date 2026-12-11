import { Link } from "react-router";

import { Button, Container, Paper, Text, Title, rem } from "@mantine/core";
import { IconArrowRight } from "@tabler/icons-react";

import { trackEvent } from "@/utils/analytics";

import classes from "../landing.module.css";

/**
 * Chamfered Dugout call-to-action banner encouraging visitors to get started.
 *
 * @param {object} props
 * @param {boolean} props.isAuthenticated - Whether the visitor is already signed in.
 * @param {boolean} props.isDesktop - Whether the visitor is on a desktop viewport.
 */
export default function CTASection({ isAuthenticated, isDesktop }) {
    return (
        <Container size="lg" pb={{ base: 72, md: 96 }}>
            <Paper
                p={{ base: rem(36), md: rem(64) }}
                ta="center"
                className={classes.dugoutCta}
            >
                <svg
                    viewBox="0 0 100 100"
                    className={classes.diamondWatermark}
                    aria-hidden="true"
                    style={{ width: 220, height: 220, right: -40, bottom: -40 }}
                >
                    <polygon
                        points="50,8 92,50 50,92 8,50"
                        fill="none"
                        stroke="#c1eb33"
                        strokeWidth="2.5"
                    />
                </svg>

                <Title
                    order={2}
                    fz={{ base: rem(28), md: rem(40) }}
                    fw={900}
                    mb="md"
                    style={{ position: "relative" }}
                >
                    Ready to take the field?
                </Title>
                <Text
                    mb="xl"
                    c="rgba(226, 232, 240, 0.88)"
                    maw={580}
                    mx="auto"
                    size="lg"
                    style={{ position: "relative" }}
                >
                    Simplify your softball management. Join us in building the
                    ultimate toolbox for managers and players.
                </Text>
                {!isAuthenticated && (
                    <Button
                        component={Link}
                        to="/login"
                        onClick={() => trackEvent("get-started")}
                        size="xl"
                        radius="xl"
                        fullWidth={!isDesktop}
                        className={classes.limeCtaButton}
                        rightSection={<IconArrowRight size={20} />}
                        style={{ position: "relative" }}
                    >
                        Get Started Now
                    </Button>
                )}
            </Paper>
        </Container>
    );
}
