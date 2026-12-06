import {
    serializeSessionCookie,
    parseSessionCookie,
    createSessionClient,
    createSessionClientFromSecret,
    createAdminClient,
} from "./server";
import { Client, Account, Databases, TablesDB, Functions } from "node-appwrite";
import { appwriteConfig } from "./config";

jest.mock("./config", () => ({
    appwriteConfig: {
        endpoint: "https://test.appwrite.io",
        projectId: "test-project",
        apiKey: "test-key",
        validate: jest.fn(),
    },
}));

describe("appwrite server utility", () => {
    let mockClientInstance;

    beforeEach(() => {
        jest.clearAllMocks();
        mockClientInstance = {
            setEndpoint: jest.fn().mockReturnThis(),
            setProject: jest.fn().mockReturnThis(),
            setSession: jest.fn().mockReturnThis(),
            setKey: jest.fn().mockReturnThis(),
            setForwardedUserAgent: jest.fn().mockReturnThis(),
            setForwardedIP: jest.fn().mockReturnThis(),
            addHeader: jest.fn().mockReturnThis(),
        };
        Client.mockImplementation(() => mockClientInstance);
    });

    describe("serializeSessionCookie", () => {
        it("should serialize cookie correctly", () => {
            const secret = "session-secret";
            const cookie = serializeSessionCookie(secret);

            expect(cookie).toContain("appwrite-session=session-secret");
            expect(cookie).toContain("Max-Age=31536000");
            expect(cookie).toContain("Path=/");
            expect(cookie).toContain("HttpOnly");
            expect(cookie).toContain("SameSite=Lax");
        });

        it("should add Secure flag in production", () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = "production";

            const cookie = serializeSessionCookie("secret");
            expect(cookie).toContain("Secure");

            process.env.NODE_ENV = originalEnv;
        });
    });

    describe("parseSessionCookie", () => {
        it("should parse session secret from cookie header", () => {
            const header = "other=value; appwrite-session=secret; another=val";
            const secret = parseSessionCookie(header);
            expect(secret).toBe("secret");
        });

        it("should return null if cookie not found", () => {
            const header = "other=value";
            const secret = parseSessionCookie(header);
            expect(secret).toBeNull();
        });

        it("should return null if header is missing", () => {
            const secret = parseSessionCookie(null);
            expect(secret).toBeNull();
        });
    });

    describe("createSessionClient", () => {
        it("should create client with session", async () => {
            const request = {
                headers: {
                    get: jest.fn().mockReturnValue("appwrite-session=secret"),
                },
            };

            const client = await createSessionClient(request);

            expect(appwriteConfig.validate).toHaveBeenCalled();
            expect(Client).toHaveBeenCalled();
            expect(mockClientInstance.setEndpoint).toHaveBeenCalledWith(
                "https://test.appwrite.io",
            );
            expect(mockClientInstance.setProject).toHaveBeenCalledWith(
                "test-project",
            );
            expect(mockClientInstance.setSession).toHaveBeenCalledWith(
                "secret",
            );

            expect(client.account).toBeInstanceOf(Account);
            expect(client.databases).toBeInstanceOf(Databases);
            expect(client.tablesDB).toBeInstanceOf(TablesDB);
            expect(client.functions).toBeInstanceOf(Functions);
            expect(client.client).toBe(mockClientInstance);
        });

        it("should create client without session if cookie missing", async () => {
            const request = {
                headers: {
                    get: jest.fn().mockReturnValue(null),
                },
            };

            await createSessionClient(request);

            expect(mockClientInstance.setSession).not.toHaveBeenCalled();
        });

        it("should forward trusted Origin header when present", async () => {
            const headers = new Map([
                ["Cookie", "appwrite-session=secret"],
                ["origin", "https://app.example.com/some/path"],
            ]);
            const request = { headers };

            await createSessionClient(request);

            expect(mockClientInstance.addHeader).toHaveBeenCalledWith(
                "Origin",
                "https://app.example.com",
            );
        });

        it("should fall back to request.url origin when Origin header is absent", async () => {
            const headers = new Map([["Cookie", "appwrite-session=secret"]]);
            const request = {
                headers,
                url: "http://localhost:5173/api/resend-verification",
            };

            await createSessionClient(request);

            expect(mockClientInstance.addHeader).toHaveBeenCalledWith(
                "Origin",
                "http://localhost:5173",
            );
        });

        it("should not forward untrusted non-localhost http origins", async () => {
            const headers = new Map([
                ["Cookie", "appwrite-session=secret"],
                ["origin", "http://insecure.example.com"],
            ]);
            const request = { headers };

            await createSessionClient(request);

            expect(mockClientInstance.addHeader).not.toHaveBeenCalled();
        });
    });

    describe("createSessionClientFromSecret", () => {
        it("should create client with provided secret", () => {
            const secret = "manual-secret";
            const client = createSessionClientFromSecret(secret);

            expect(appwriteConfig.validate).toHaveBeenCalled();
            expect(Client).toHaveBeenCalled();
            expect(mockClientInstance.setEndpoint).toHaveBeenCalledWith(
                "https://test.appwrite.io",
            );
            expect(mockClientInstance.setProject).toHaveBeenCalledWith(
                "test-project",
            );
            expect(mockClientInstance.setSession).toHaveBeenCalledWith(
                "manual-secret",
            );

            expect(client.account).toBeInstanceOf(Account);
            expect(client.databases).toBeInstanceOf(Databases);
            expect(client.tablesDB).toBeInstanceOf(TablesDB);
            expect(client.functions).toBeInstanceOf(Functions);
            expect(client.client).toBe(mockClientInstance);
            expect(mockClientInstance.addHeader).not.toHaveBeenCalled();
        });

        it("should forward Origin when request is provided", () => {
            const request = {
                headers: new Map([["origin", "https://app.example.com"]]),
            };

            createSessionClientFromSecret("manual-secret", request);

            expect(mockClientInstance.addHeader).toHaveBeenCalledWith(
                "Origin",
                "https://app.example.com",
            );
        });
    });

    describe("createAdminClient", () => {
        it("should create admin client with API key", () => {
            const client = createAdminClient();

            expect(appwriteConfig.validate).toHaveBeenCalledWith(true);
            expect(Client).toHaveBeenCalled();
            expect(mockClientInstance.setEndpoint).toHaveBeenCalledWith(
                "https://test.appwrite.io",
            );
            expect(mockClientInstance.setProject).toHaveBeenCalledWith(
                "test-project",
            );
            expect(mockClientInstance.setKey).toHaveBeenCalledWith("test-key");

            expect(client.account).toBeInstanceOf(Account);
            expect(client.databases).toBeInstanceOf(Databases);
            expect(client.tablesDB).toBeInstanceOf(TablesDB);
            expect(client.functions).toBeInstanceOf(Functions);
            expect(client.client).toBe(mockClientInstance);
            expect(
                mockClientInstance.setForwardedUserAgent,
            ).not.toHaveBeenCalled();
            expect(mockClientInstance.setForwardedIP).not.toHaveBeenCalled();
        });

        it("should forward user-agent, client IP, and Origin when request is provided", () => {
            const headers = new Map([
                ["user-agent", "Mozilla/5.0 TestBrowser"],
                ["x-forwarded-for", "203.0.113.42, 10.0.0.1"],
                ["origin", "https://app.example.com"],
            ]);
            const request = { headers };

            createAdminClient(request);

            expect(
                mockClientInstance.setForwardedUserAgent,
            ).toHaveBeenCalledWith("Mozilla/5.0 TestBrowser");
            expect(mockClientInstance.setForwardedIP).toHaveBeenCalledWith(
                "203.0.113.42",
            );
            expect(mockClientInstance.addHeader).toHaveBeenCalledWith(
                "Origin",
                "https://app.example.com",
            );
        });

        it("should fall back to x-real-ip when x-forwarded-for is absent", () => {
            const headers = new Map([["x-real-ip", "198.51.100.7"]]);
            const request = { headers };

            createAdminClient(request);

            expect(
                mockClientInstance.setForwardedUserAgent,
            ).not.toHaveBeenCalled();
            expect(mockClientInstance.setForwardedIP).toHaveBeenCalledWith(
                "198.51.100.7",
            );
        });

        it("should fall back to x-real-ip when x-forwarded-for is empty", () => {
            const headers = new Map([
                ["x-forwarded-for", "  , 10.0.0.1"],
                ["x-real-ip", "198.51.100.8"],
            ]);
            const request = { headers };

            createAdminClient(request);

            expect(mockClientInstance.setForwardedIP).toHaveBeenCalledWith(
                "198.51.100.8",
            );
        });

        it("should safely ignore a request without headers", () => {
            createAdminClient({});

            expect(
                mockClientInstance.setForwardedUserAgent,
            ).not.toHaveBeenCalled();
            expect(mockClientInstance.setForwardedIP).not.toHaveBeenCalled();
        });
    });
});
