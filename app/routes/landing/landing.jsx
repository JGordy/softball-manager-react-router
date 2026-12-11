import { redirect, useLoaderData, useNavigation } from "react-router";
import { LoadingOverlay } from "@mantine/core";

import { logoutAction } from "@/actions/logout";

import FeaturesSection from "./components/FeaturesSection";
import ShowcaseSection from "./components/ShowcaseSection";
import HeroSection from "./components/HeroSection";
import LandingNavbar from "./components/LandingNavbar";
import CTASection from "./components/CTASection";
import Footer from "./components/Footer";

import { isMobileUserAgent } from "@/utils/device";
import { appwriteClientContext } from "@/contexts/router";

import classes from "./landing.module.css";

export const links = () => [
    { rel: "canonical", href: "https://www.rostrhq.app/" },
];

export const meta = () => {
    const title = "RostrHQ | Softball Team Management & Stat Tracking App";
    const description =
        "RostrHQ is the premier softball team management app. Score games in real time, track player stats, manage lineups, and collect RSVPs.";
    const image = "/hero-desktop.jpg"; // Ensure this matches your deployment domain for best results

    return [
        { title },
        { name: "description", content: description },
        {
            name: "keywords",
            content:
                "softball team management, softball stat tracker, softball lineup generator, softball lineup builder, scorekeeper",
        },

        // Open Graph / Facebook
        { property: "og:type", content: "website" },
        { property: "og:url", content: "https://rostrhq.app" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: image },

        // Twitter
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
    ];
};

export async function action({ request, context }) {
    const url = new URL(request.url);
    const redirectTo = url.searchParams.get("redirect");
    const client = context.get(appwriteClientContext);

    return logoutAction({ client, redirectTo });
}

export async function loader({ request, context }) {
    const isMobile = isMobileUserAgent(request);

    try {
        const { account } = context.get(appwriteClientContext);
        const user = await account.get();

        // Use prefs for startingPage preference
        const startingPage = user.prefs?.startingPage || "/dashboard";

        // Validate that the redirect path is safe and internal
        const safePaths = ["/dashboard", "/events"];
        const isSafePath =
            safePaths.includes(startingPage) ||
            startingPage.startsWith("/user/");

        // If authenticated, redirect to preferred starting page if safe, otherwise dashboard
        throw redirect(isSafePath ? startingPage : "/dashboard");
    } catch (error) {
        if (error instanceof Response) throw error; // Handle redirects

        console.error("Landing loader authentication check failed");
        return { isAuthenticated: false, isDesktop: !isMobile, isAdmin: false };
    }
}

export default function Landing() {
    const { isAuthenticated, isDesktop, isAdmin } = useLoaderData();
    const navigation = useNavigation();

    const isNavigating = navigation.state !== "idle";

    const schemaData = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "RostrHQ",
        alternateName: ["RostrHQ Softball App", "RostrHQ Team Management"],
        url: "https://rostrhq.app",
        applicationCategory: "SportsApplication",
        operatingSystem: "Web, iOS, Android",
        description:
            "RostrHQ is a softball team management platform for tracking stats, managing lineups, scoring games, and handling RSVPs.",
        keywords:
            "softball team management, softball stat tracker, softball lineup generator",
        offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
        },
    };

    return (
        <div className={classes.pageRoot}>
            <div
                style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 150,
                    pointerEvents: isNavigating ? "auto" : "none",
                }}
            >
                <LoadingOverlay
                    data-overlay="landing"
                    visible={isNavigating}
                    loaderProps={{
                        color: "lime",
                        size: "xl",
                        type: "dots",
                        style: { display: isNavigating ? undefined : "none" },
                    }}
                    overlayProps={{ radius: "sm", blur: 3 }}
                />
            </div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
            />

            <LandingNavbar isAuthenticated={isAuthenticated} />

            <HeroSection
                isAuthenticated={isAuthenticated}
                isDesktop={isDesktop}
                isAdmin={isAdmin}
            />

            <FeaturesSection />

            <ShowcaseSection />

            <CTASection
                isAuthenticated={isAuthenticated}
                isDesktop={isDesktop}
            />
            <Footer />
        </div>
    );
}
