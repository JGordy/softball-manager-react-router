import { render, screen, fireEvent } from "@/utils/test-utils";

import PhoneInput, { normalizePhoneValue } from "../../components/PhoneInput";

describe("normalizePhoneValue", () => {
    it("returns empty string for falsy or blank values", () => {
        expect(normalizePhoneValue("")).toBe("");
        expect(normalizePhoneValue("   ")).toBe("");
        expect(normalizePhoneValue(null)).toBe("");
        expect(normalizePhoneValue(undefined)).toBe("");
    });

    it("normalizes 10-digit and formatted US numbers to E.164", () => {
        expect(normalizePhoneValue("1234567890")).toBe("+11234567890");
        expect(normalizePhoneValue("(334) 718-6808")).toBe("+13347186808");
    });

    it("preserves existing + prefixed E.164 numbers", () => {
        expect(normalizePhoneValue("+15551234567")).toBe("+15551234567");
        expect(normalizePhoneValue("+44 7700 900000")).toBe("+447700900000");
    });
});

describe("PhoneInput", () => {
    it("renders correctly with label and empty hidden input", () => {
        const { container } = render(<PhoneInput defaultValue="" />);
        expect(screen.getByLabelText("Phone Number")).toBeInTheDocument();
        expect(
            screen.getByPlaceholderText("(xxx) xxx-xxxx"),
        ).toBeInTheDocument();

        const hiddenInput = container.querySelector(
            'input[type="hidden"][name="phoneNumber"]',
        );
        expect(hiddenInput).toHaveValue("");
    });

    it("formats legacy 10-digit defaultValue and submits E.164 via hidden input", () => {
        const { container } = render(<PhoneInput defaultValue="1234567890" />);

        const input = screen.getByPlaceholderText("(xxx) xxx-xxxx");
        expect(input).toHaveValue("+1 (123) 456-7890");

        const hiddenInput = container.querySelector(
            'input[type="hidden"][name="phoneNumber"]',
        );
        expect(hiddenInput).toHaveValue("+11234567890");
    });

    it("supports international E.164 default values", () => {
        const { container } = render(
            <PhoneInput defaultValue="+447700900000" />,
        );

        const hiddenInput = container.querySelector(
            'input[type="hidden"][name="phoneNumber"]',
        );
        expect(hiddenInput).toHaveValue("+447700900000");
        expect(screen.getByLabelText("United Kingdom")).toBeInTheDocument();
    });

    it("updates hidden E.164 value when user types a phone number", () => {
        const onChange = jest.fn();
        const { container } = render(
            <PhoneInput defaultValue="" onChange={onChange} />,
        );

        const input = screen.getByPlaceholderText("(xxx) xxx-xxxx");
        fireEvent.change(input, { target: { value: "3347186808" } });

        const hiddenInput = container.querySelector(
            'input[type="hidden"][name="phoneNumber"]',
        );
        expect(hiddenInput).toHaveValue("+13347186808");
        expect(onChange).toHaveBeenCalledWith(
            "+13347186808",
            expect.objectContaining({
                formattedValue: "+1 (334) 718-6808",
            }),
        );
    });
});
