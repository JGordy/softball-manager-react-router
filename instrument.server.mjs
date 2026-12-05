import * as Sentry from "@sentry/react-router";
import { nodeProfilingIntegration } from "@sentry/profiling-node";

const sentryDsn = process.env.SENTRY_DSN;
const isProduction = process.env.NODE_ENV === "production";

// Only initialize if DSN is present and we are in production
if (sentryDsn && isProduction) {
    const allowDefaultPii = process.env.SENTRY_SEND_DEFAULT_PII === "true";

    Sentry.init({
        dsn: sentryDsn,

        // Preserve v10 privacy defaults unless SENTRY_SEND_DEFAULT_PII="true",
        // because v11 collects all categories by default when dataCollection is omitted.
        // https://docs.sentry.io/platforms/javascript/guides/react-router/migration/v10-to-v11/#data-collection
        ...(allowDefaultPii
            ? {}
            : {
                  dataCollection: {
                      userInfo: false,
                      cookies: false,
                      httpHeaders: {
                          request: {
                              deny: [
                                  "forwarded",
                                  "-ip",
                                  "remote-",
                                  "via",
                                  "-user",
                              ],
                          },
                          response: {
                              deny: [
                                  "forwarded",
                                  "-ip",
                                  "remote-",
                                  "via",
                                  "-user",
                              ],
                          },
                      },
                      httpBodies: [],
                      urlQueryParams: {
                          deny: ["forwarded", "-ip", "remote-", "via", "-user"],
                      },
                      genAI: { inputs: false, outputs: false },
                      databaseQueryData: false,
                      graphQL: { document: false, variables: false },
                      queues: false,
                  },
              }),

        integrations: [nodeProfilingIntegration()],
        tracesSampleRate: 0.1, // Capture 10% of the transactions
        profileSessionSampleRate: 0.1, // Profile 10% of sessions
        profileLifecycle: "trace",

        // Set up performance monitoring
        beforeSendTransaction(event) {
            if (event.transaction?.includes("/api/health")) {
                return null;
            }
            return event;
        },

        beforeSend(event) {
            // Filter out 404s from error reporting
            if (event.exception) {
                const error = event.exception.values?.[0];
                if (
                    error?.type === "NotFoundException" ||
                    error?.value?.includes("404")
                ) {
                    return null;
                }
            }
            return event;
        },
    });
}
