import { useEffect } from "react";

import {
    useLoaderData,
    isRouteErrorResponse,
    Link,
    Links,
    Meta,
    Outlet,
    Scripts,
    ScrollRestoration,
} from "react-router";

import * as Sentry from "@sentry/react-router";

import { parseCookie } from "cookie";

import {
    ColorSchemeScript,
    MantineProvider,
    mantineHtmlProps,
    v8CssVariablesResolver,
    Container,
    Title,
    Text,
    Button,
    Stack,
    Code,
} from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";

import "@mantine/core/styles.css";
import "@mantine/core/styles/baseline.css";
import "@mantine/core/styles/default-css-variables.css";
import "@mantine/core/styles/global.css";
import "@mantine/dates/styles.css";
import "@mantine/carousel/styles.css";
import "@mantine/charts/styles.css";
import "@mantine/notifications/styles.css";

import "@/styles/app.css";
import notificationClasses from "@/styles/notifications.module.css";

import { usePushNotificationListener } from "@/hooks/usePushNotificationListener";
import { NotificationsProvider } from "@/context/NotificationsContext";

import { createSessionClient } from "@/utils/appwrite/server";
import { userContext, appwriteClientContext } from "@/contexts/router";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import PresenceTracker from "@/components/PresenceTracker";

import theme from "./theme";

if (
    !import.meta.env.SSR &&
    import.meta.env.PROD &&
    import.meta.env.VITE_SENTRY_DSN
) {
    const tracesSampleRate = import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE
        ? parseFloat(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE)
        : 0.2;

    const validatedSampleRate =
        Number.isFinite(tracesSampleRate) &&
        tracesSampleRate >= 0 &&
        tracesSampleRate <= 1
            ? tracesSampleRate
            : 0.2;

    try {
        Sentry.init({
            dsn: import.meta.env.VITE_SENTRY_DSN,
            enabled: true,
            dataCollection: {
                userInfo: false,
                cookies: false,
                httpHeaders: {
                    request: {
                        deny: ["forwarded", "-ip", "remote-", "via", "-user"],
                    },
                    response: {
                        deny: ["forwarded", "-ip", "remote-", "via", "-user"],
                    },
                },
                httpBodies: [],
                urlQueryParams: {
                    deny: ["forwarded", "-ip", "remote-", "via", "-user"],
                },
            },
            integrations: [
                Sentry.reactRouterTracingIntegration(),
                Sentry.replayIntegration(),
            ],
            tracesSampleRate: validatedSampleRate,
            replaysSessionSampleRate: 0.1,
            replaysOnErrorSampleRate: 1.0,
        });
    } catch (error) {
        console.warn("Failed to initialize Sentry:", error);
    }
}

export const links = () => [
    { rel: "preconnect", href: "https://fonts.googleapis.com" },
    {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
    },
    {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Roboto:wght@500&display=swap",
    },
    {
        rel: "manifest",
        href: "/manifest.json",
    },
    {
        rel: "icon",
        type: "image/png",
        sizes: "32x32",
        href: "/favicon-32x32.png",
    },
    {
        rel: "icon",
        type: "image/png",
        sizes: "16x16",
        href: "/favicon-16x16.png",
    },
    {
        rel: "shortcut icon",
        href: "/favicon.ico",
    },
    {
        rel: "apple-touch-icon",
        sizes: "180x180",
        href: "/apple-touch-icon.png",
    },
];

export const middleware = [
    async ({ request, context }, next) => {
        try {
            const sessionClient = await createSessionClient(request);
            const { account } = sessionClient;

            // Inject sessionClient into context
            context.set(appwriteClientContext, sessionClient);

            let user = null;
            try {
                user = await account.get();
            } catch (_error) {
                // User is not authenticated
            }

            // Inject user into context
            context.set(userContext, user);
        } catch (error) {
            // Log critical errors during middleware auth setup
            console.error("Root middleware - Auth setup failure:", error);
            context.set(appwriteClientContext, null);
            context.set(userContext, null);
        }

        // Continue down the middleware chain to loaders/actions
        await next();
    },
];

export async function loader({ request }) {
    const cookieHeader = request.headers.get("Cookie");
    let themePreference = "auto";
    let preferences = {};

    if (cookieHeader) {
        try {
            const parsedCookies = parseCookie(cookieHeader);
            if (parsedCookies.themePreference) {
                themePreference = parsedCookies.themePreference;
            }
        } catch (error) {
            console.error("Error parsing cookie:", error);
        }
    }

    // Try to get user preferences from Appwrite if authenticated
    try {
        const { account } = await createSessionClient(request);
        preferences = await account.getPrefs();

        // Update themePreference from preferences if available
        if (preferences.themePreference) {
            themePreference = preferences.themePreference;
        }
    } catch (_error) {
        // User not authenticated or error fetching preferences, use cookie value
    }

    // Validate themePreference
    const validThemes = ["light", "dark", "auto"];
    if (!validThemes.includes(themePreference)) {
        themePreference = "auto";
    }

    return { themePreference, preferences };
}

/**
 * Validates and returns the theme preference from loader data.
 * @param {Object} data - The loader data.
 * @returns {string} - 'light', 'dark', or 'auto'.
 */
export function getThemePreference(data) {
    const themePreference = data?.themePreference || "auto";
    const validThemes = ["light", "dark", "auto"];
    return validThemes.includes(themePreference) ? themePreference : "auto";
}

export function Layout({ children }) {
    let themePreference = "auto";
    try {
        const data = useLoaderData();
        themePreference = getThemePreference(data);
    } catch (_e) {
        // useLoaderData might throw in some error contexts or during initial SSR states
    }

    useEffect(() => {
        const splash = document.getElementById("pwa-splash-overlay");
        if (splash) {
            splash.classList.add("pwa-splash-hidden");
            const timer = setTimeout(() => {
                splash.remove();
            }, 400);
            return () => clearTimeout(timer);
        }
    }, []);

    return (
        <html lang="en" {...mantineHtmlProps}>
            <head>
                <meta charSet="utf-8" />
                <meta
                    name="viewport"
                    content="width=device-width, initial-scale=1"
                />
                <meta name="theme-color" content="#111827" />
                <meta name="apple-mobile-web-app-capable" content="yes" />
                <meta
                    name="apple-mobile-web-app-status-bar-style"
                    content="black-translucent"
                />

                {/* Umami Tracking Script */}
                {import.meta.env.PROD &&
                    import.meta.env.VITE_UMAMI_WEBSITE_ID &&
                    import.meta.env.VITE_UMAMI_SCRIPT_URL && (
                        <script
                            async
                            defer
                            data-website-id={
                                import.meta.env.VITE_UMAMI_WEBSITE_ID
                            }
                            src={import.meta.env.VITE_UMAMI_SCRIPT_URL}
                        ></script>
                    )}

                <ColorSchemeScript defaultColorScheme={themePreference} />
                <Meta />
                <Links />
            </head>
            <body>
                <div id="pwa-splash-overlay">
                    <div className="pwa-splash-content">
                        <div className="pwa-splash-logo-wrapper">
                            <img
                                src="/images/splash-shield-icon.png"
                                alt="RostrHQ Shield"
                            />
                        </div>
                        <div className="pwa-splash-title">
                            ROSTR<span>HQ</span>
                        </div>
                        <div className="pwa-splash-tagline">
                            The Advantage Starts Here
                        </div>
                    </div>
                </div>
                <MantineProvider
                    defaultColorScheme={themePreference}
                    theme={theme}
                    cssVariablesResolver={v8CssVariablesResolver}
                >
                    <Notifications
                        position="top-center"
                        zIndex={10000}
                        withAutoCloseProgress
                        autoCloseProgressPosition="bottom"
                        pauseResetOnHover="notification"
                        classNames={{ progress: notificationClasses.progress }}
                    />
                    <ModalsProvider>{children}</ModalsProvider>
                </MantineProvider>
                <ScrollRestoration />
                <Scripts />
            </body>
        </html>
    );
}

export default function App() {
    usePushNotificationListener();

    return (
        <NotificationsProvider>
            {import.meta.env.PROD &&
                ((import.meta.env.VITE_UMAMI_WEBSITE_ID &&
                    import.meta.env.VITE_UMAMI_SCRIPT_URL) ||
                    import.meta.env.VITE_APPWRITE_ANALYTICS_PROPERTY_ID) && (
                    <AnalyticsTracker />
                )}
            <PresenceTracker />
            <Outlet />
        </NotificationsProvider>
    );
}

export function ErrorBoundary({ error }) {
    let message = "Oops!";
    let details = "An unexpected error occurred.";
    let stack;

    if (isRouteErrorResponse(error)) {
        message = error.status === 404 ? "404" : "Error";
        details =
            error.status === 404
                ? "The requested page could not be found."
                : error.statusText || details;
    } else if (error && error instanceof Error) {
        Sentry.captureException(error);

        if (import.meta.env.DEV) {
            details = error.message;
            stack = error.stack;
        }
    }

    return (
        <Container size="sm" py="xl">
            <Stack gap="md">
                <Title order={1}>{message}</Title>
                <Text size="lg">{details}</Text>
                {stack && (
                    <Code block style={{ whiteSpace: "pre-wrap" }}>
                        {stack}
                    </Code>
                )}
                <Button component={Link} to="/" variant="filled" mt="md">
                    Go to Home
                </Button>
            </Stack>
        </Container>
    );
}
