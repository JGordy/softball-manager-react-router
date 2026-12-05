import { layout, route } from "@react-router/dev/routes";

export default [
    // Authentication routes (public)
    route("/login", "routes/auth/login.jsx"),
    route("/register", "routes/auth/register.jsx"),
    route("/verify", "routes/auth/verify.jsx"),
    route("/recovery", "routes/auth/recover.jsx"),
    route("/forgot-password", "routes/auth/forgot-password.jsx"),
    route("/auth/oauth", "routes/auth/oauth.jsx"),
    route("/auth/callback", "routes/auth/callback.jsx"),

    // Landing Page
    route("/", "routes/landing/landing.jsx"),

    // Team invitation acceptance (public - users may not be logged in yet)
    route("/team/:teamId/accept-invite", "routes/team/accept-invite.jsx"),
    route("/auth/setup", "routes/auth/setup.jsx"),

    // Dynamic Open Graph preview image (public for social crawlers)
    route("/api/og/game/:eventId", "routes/api/og/game.js"),

    // Public health check endpoint (for Appwrite Monitors & hosting probes)
    route("/api/health", "routes/api/health.js"),

    // The App shell (NavBar) in layout.jsx - protected routes
    layout("routes/layout.jsx", [
        // index('routes/dashboard/dashboard.jsx'),
        route("dashboard", "routes/dashboard/dashboard.jsx"),

        // User routes
        route("/user/:userId", "routes/user/profile.jsx"),
        // TODO: Eventually make this the profile route?
        // route('/user/:userId/profile', 'routes/user/profile.jsx'),
        route("/teams", "routes/user/teams.jsx"),
        // route('/user/:userId/events', 'routes/user/events.jsx'),

        // Team routes
        route("/team/:teamId", "routes/team/details.jsx"),
        route("/team/:teamId/lineup", "routes/team/lineup.jsx"),

        // Season routes
        route("/season/:seasonId", "routes/season/details.jsx"),

        // Event routes
        route("/events", "routes/events/list.jsx"),
        route("/events/:eventId", "routes/events/details.jsx"),
        route("/events/:eventId/lineup", "routes/lineup/lineup.jsx"),
        route("/events/:eventId/gameday", "routes/gameday/gameday.jsx"),

        // User settings routes
        route("/settings", "routes/settings/index.jsx"),

        // Training routes
        route(
            "/training/defensive-playbook",
            "routes/training/defensive-playbook.jsx",
        ),

        // Admin routes
        route("/admin", "routes/admin/dashboard.jsx"),

        // Api routes
        route("/api/lineup", "routes/api/generate/lineup.js"),
        route("/api/stats", "routes/api/stats.js"),
        route("/api/opponents", "routes/api/opponents.js"),
        route("/api/matchups", "routes/api/matchups.js"),
        route("/api/agreements", "routes/api/agreements.js"),
        route("/api/push-target", "routes/api/push-target.js"),
        route("/api/resend-verification", "routes/api/resend-verification.js"),
        route("/api/session", "routes/api/session.js"),
        route("/api/user-preferences", "routes/api/user-preferences.js"),
        route("/api/test-notification", "routes/api/test-notification.js"),
        route(
            "/api/notifications/preferences",
            "routes/api/notifications/preferences.js",
        ),

        // Catch all route, 404
        route("*", "routes/notfound/404.jsx"),
    ]),
];
