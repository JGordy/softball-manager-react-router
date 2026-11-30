import { render, screen, fireEvent, waitFor } from "@/utils/test-utils";
import OpponentInput from "../../components/OpponentInput";

describe("OpponentInput", () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
        jest.clearAllMocks();
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                opponents: [
                    {
                        $id: "opp1",
                        name: "Kirkwood",
                        normalizedName: "kirkwood",
                        gameCount: 5,
                        pastGameCount: 4,
                        wins: 3,
                        losses: 1,
                        ties: 0,
                    },
                    {
                        $id: "opp2",
                        name: "Oakhurst",
                        normalizedName: "oakhurst",
                        gameCount: 2,
                        pastGameCount: 2,
                        wins: 0,
                        losses: 2,
                        ties: 0,
                    },
                ],
            }),
        });
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("loads opponents for teamId and shows suggestions on focus", async () => {
        render(<OpponentInput teamId="team1" />);

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                "/api/opponents?teamId=team1",
                expect.objectContaining({ signal: expect.any(Object) }),
            );
        });

        const input = screen.getByLabelText(/opponent's name/i);
        fireEvent.focus(input);

        expect(await screen.findByText("Kirkwood")).toBeInTheDocument();
        expect(screen.getByText("5 games · 3-1")).toBeInTheDocument();
        expect(screen.getByText("Oakhurst")).toBeInTheDocument();
    });

    it("selects an opponent and populates hidden opponentId", async () => {
        const { container } = render(<OpponentInput teamId="team1" />);

        const input = screen.getByLabelText(/opponent's name/i);
        fireEvent.focus(input);

        const kirkwoodOption = await screen.findByText("Kirkwood");
        fireEvent.click(kirkwoodOption);

        expect(input).toHaveValue("Kirkwood");
        expect(container.querySelector('input[name="opponentId"]')).toHaveValue(
            "opp1",
        );
    });

    it("shows create option when typing a new opponent name", async () => {
        const { container } = render(<OpponentInput teamId="team1" />);

        await waitFor(() => expect(global.fetch).toHaveBeenCalled());

        const input = screen.getByLabelText(/opponent's name/i);
        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "East Atlanta" } });

        expect(
            await screen.findByText(/Add .*East Atlanta.* as new opponent/i),
        ).toBeInTheDocument();
        expect(container.querySelector('input[name="opponentId"]')).toHaveValue(
            "",
        );
    });
});
