import type { Config } from "@react-router/dev/config";

export default {
    // Config options...
    // Server-side render by default, to enable SPA mode set this to `false`
    ssr: true,
    // Allow production and Render preview origins when reverse proxy terminates TLS
    allowedActionOrigins: ["rostrhq.app", "*.rostrhq.app", "*.onrender.com"],
} satisfies Config;
