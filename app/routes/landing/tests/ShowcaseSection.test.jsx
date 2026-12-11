import { fireEvent, render, screen } from "@/utils/test-utils";

import ShowcaseSection from "../components/ShowcaseSection";

describe("ShowcaseSection", () => {
    it("renders the 3-Tap Gameday Loop and switches scoring steps on click", () => {
        render(<ShowcaseSection />);
        expect(
            screen.getByText("Score games in real-time"),
        ).toBeInTheDocument();
        expect(screen.getByText("Select the Result")).toBeInTheDocument();
        expect(
            screen.getByText("Step 01: Select the Result"),
        ).toBeInTheDocument();

        fireEvent.click(
            screen.getByRole("button", { name: /Choose Hit Location/i }),
        );
        expect(
            screen.getByText("Step 02: Choose Hit Location"),
        ).toBeInTheDocument();

        fireEvent.click(
            screen.getByRole("button", { name: /Adjust Runners/i }),
        );
        expect(screen.getByText("Step 03: Adjust Runners")).toBeInTheDocument();
    });

    it("renders 'Your dugout, unified' by default in the Arena Explorer", () => {
        render(<ShowcaseSection />);
        expect(screen.getByText("Your dugout, unified")).toBeInTheDocument();
        expect(
            screen.getByText(
                /Sculpted team cards with one-tap season, game, and roster access/i,
            ),
        ).toBeInTheDocument();
    });

    it("switches Arena Explorer tabs to Previous Matchups and Defensive Playbook", () => {
        render(<ShowcaseSection />);

        fireEvent.click(screen.getByRole("tab", { name: "Previous Matchups" }));
        expect(
            screen.getByText("Know every opponent before first pitch"),
        ).toBeInTheDocument();

        fireEvent.click(
            screen.getByRole("tab", { name: "Defensive Playbook" }),
        );
        expect(
            screen.getByText("Master every defensive play"),
        ).toBeInTheDocument();
    });

    it("switches Arena Explorer tabs to AI Coverage, Batting Insights, and Awards", () => {
        render(<ShowcaseSection />);

        fireEvent.click(screen.getByRole("tab", { name: "AI Coverage" }));
        expect(
            screen.getByText("Your personal sports journalist"),
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole("tab", { name: "Batting Insights" }));
        expect(
            screen.getByText("Advanced batting analytics"),
        ).toBeInTheDocument();

        fireEvent.click(
            screen.getByRole("tab", { name: "Awards & Milestones" }),
        );
        expect(screen.getByText("Achievements & awards")).toBeInTheDocument();
    });
});
