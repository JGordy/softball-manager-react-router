import { useOutletContext } from "react-router";
import { render, screen } from "@/utils/test-utils";

import * as teamsLoaders from "@/loaders/teams";
import * as usersLoaders from "@/loaders/users";
import { mockContext } from "@/utils/mockContext";
import EventsList, { loader } from "../list";

jest.mock("react-router", () => ({
    ...jest.requireActual("react-router"),
    useOutletContext: jest.fn(),
}));

jest.mock("../components/MobileEvents", () => ({ teams }) => (
    <div data-testid="mobile-events">{teams?.managing?.length}</div>
));
jest.mock("../components/DesktopEvents", () => ({ teams }) => (
    <div data-testid="desktop-events">{teams?.managing?.length}</div>
));
jest.mock("@/loaders/teams");
jest.mock("@/loaders/users");
jest.mock("@/utils/appwrite/server", () => ({
    createSessionClient: jest.fn().mockResolvedValue({}),
}));

describe("EventsList Route", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        usersLoaders.getAttendanceByUserId.mockResolvedValue([]);
    });

    const mockLoaderData = {
        userId: "user1",
        teams: {
            managing: [{ $id: "team1", name: "Team 1" }],
            playing: [{ $id: "team2", name: "Team 2" }],
        },
        attendance: [{ gameId: "g1", status: "accepted" }],
    };

    describe("Loader", () => {
        it("calls getUserTeams and getAttendanceByUserId and returns formatted data", async () => {
            teamsLoaders.getUserTeams.mockResolvedValue({
                managing: ["t1"],
                playing: ["t2"],
                userId: "u1",
            });
            usersLoaders.getAttendanceByUserId.mockResolvedValue([
                { gameId: "g1", status: "accepted" },
            ]);

            const request = new Request("http://localhost/events");
            const result = await loader({ request, context: mockContext });

            expect(teamsLoaders.getUserTeams).toHaveBeenCalledWith({
                client: expect.any(Object),
            });
            expect(usersLoaders.getAttendanceByUserId).toHaveBeenCalledWith({
                userId: "u1",
                client: expect.any(Object),
            });
            expect(result).toEqual({
                userId: "u1",
                teams: { managing: ["t1"], playing: ["t2"] },
                attendance: [{ gameId: "g1", status: "accepted" }],
            });
        });
    });

    describe("Component", () => {
        it("renders MobileEvents with teams when isDesktop is false", () => {
            useOutletContext.mockReturnValue({
                isDesktop: false,
                user: { $id: "user1" },
            });
            render(<EventsList loaderData={mockLoaderData} />);
            expect(screen.getByTestId("mobile-events")).toBeInTheDocument();
            expect(screen.getByText("1")).toBeInTheDocument();
        });

        it("renders DesktopEvents with teams when isDesktop is true", () => {
            useOutletContext.mockReturnValue({
                isDesktop: true,
                user: { $id: "user1" },
            });
            render(<EventsList loaderData={mockLoaderData} />);
            expect(screen.getByTestId("desktop-events")).toBeInTheDocument();
            expect(screen.getByText("1")).toBeInTheDocument();
        });
    });
});
