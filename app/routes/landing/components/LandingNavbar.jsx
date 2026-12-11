import { Link } from "react-router";
import { Box, Button, Container, Group, Image, Text } from "@mantine/core";

import { trackEvent } from "@/utils/analytics";
import branding from "@/constants/branding";

import classes from "../landing.module.css";

/**
 * Smoothly scrolls to an in-page anchor target while respecting reduced motion.
 *
 * @param {React.MouseEvent<HTMLAnchorElement>} event - Anchor click event.
 * @param {string} targetId - Element ID (without `#`) to scroll into view.
 */
function handleAnchorClick(event, targetId) {
    const target = document.getElementById(targetId);
    if (!target) return;

    event.preventDefault();
    const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
    });
    window.history?.replaceState(null, "", `#${targetId}`);
}

/**
 * Sticky glassmorphic navigation bar for the landing page.
 *
 * @param {object} props
 * @param {boolean} props.isAuthenticated - Whether the visitor has an active session.
 */
export default function LandingNavbar({ isAuthenticated }) {
    return (
        <Box component="header" className={classes.navbar}>
            <Container size="lg" py="sm">
                <Group justify="space-between" align="center" wrap="nowrap">
                    <a
                        href="#top"
                        onClick={(e) => handleAnchorClick(e, "top")}
                        className={classes.navBrand}
                    >
                        <Image
                            src="/images/home-plate-icon.png"
                            alt=""
                            w={28}
                            h={28}
                            fit="contain"
                        />
                        <Text
                            fw={900}
                            size="lg"
                            style={{ letterSpacing: -0.5 }}
                        >
                            {branding.name}
                        </Text>
                    </a>

                    <Group gap="xs" visibleFrom="sm">
                        <a
                            href="#features"
                            onClick={(e) => handleAnchorClick(e, "features")}
                            className={classes.navLink}
                        >
                            Features
                        </a>
                        <a
                            href="#gameday"
                            onClick={(e) => handleAnchorClick(e, "gameday")}
                            className={classes.navLink}
                        >
                            Gameday
                        </a>
                        <a
                            href="#arena"
                            onClick={(e) => handleAnchorClick(e, "arena")}
                            className={classes.navLink}
                        >
                            Explore
                        </a>
                    </Group>

                    <Button
                        component={Link}
                        to={isAuthenticated ? "/dashboard" : "/login"}
                        onClick={() =>
                            trackEvent(
                                isAuthenticated
                                    ? "nav-dashboard"
                                    : "nav-get-started",
                            )
                        }
                        size="sm"
                        radius="xl"
                        className={classes.limeCtaButton}
                    >
                        {isAuthenticated ? "Dashboard" : "Sign In"}
                    </Button>
                </Group>
            </Container>
        </Box>
    );
}
