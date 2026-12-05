import { Query } from "node-appwrite";

import { createAdminClient } from "@/utils/appwrite/server";

import { loader } from "../health";

jest.mock("@/utils/appwrite/server");

describe("health API loader", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("returns 200 ok without calling Appwrite on default requests", async () => {
        const request = new Request("http://localhost/api/health");
        const response = await loader({ request });
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(response.headers.get("Cache-Control")).toBe("no-store");
        expect(data.status).toBe("ok");
        expect(typeof data.timestamp).toBe("string");
        expect(typeof data.uptime).toBe("number");
        expect(data.checks).toBeUndefined();
        expect(createAdminClient).not.toHaveBeenCalled();
    });

    it("returns 200 ok when ?check=appwrite succeeds", async () => {
        const mockDatabases = {
            list: jest.fn().mockResolvedValue({ databases: [] }),
        };
        createAdminClient.mockReturnValue({ databases: mockDatabases });

        const request = new Request(
            "http://localhost/api/health?check=appwrite",
        );
        const response = await loader({ request });
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(response.headers.get("Cache-Control")).toBe("no-store");
        expect(createAdminClient).toHaveBeenCalledWith(request);
        expect(mockDatabases.list).toHaveBeenCalledWith({
            queries: [Query.limit(1)],
            total: false,
        });
        expect(data.status).toBe("ok");
        expect(data.checks).toEqual({ appwrite: "ok" });
    });

    it("returns 503 error when ?check=appwrite fails", async () => {
        const consoleSpy = jest
            .spyOn(console, "error")
            .mockImplementation(() => {});
        const mockDatabases = {
            list: jest.fn().mockRejectedValue(new Error("Connection refused")),
        };
        createAdminClient.mockReturnValue({ databases: mockDatabases });

        const request = new Request(
            "http://localhost/api/health?check=appwrite",
        );
        const response = await loader({ request });
        const data = await response.json();

        expect(response.status).toBe(503);
        expect(response.headers.get("Cache-Control")).toBe("no-store");
        expect(data.status).toBe("error");
        expect(data.checks).toEqual({ appwrite: "error" });
        expect(consoleSpy).toHaveBeenCalled();

        consoleSpy.mockRestore();
    });
});
