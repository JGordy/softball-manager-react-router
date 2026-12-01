import { useState } from "react";
import { PhoneInput as MantinePhoneInput } from "@mantine/core";

import classes from "@/styles/inputs.module.css";

/**
 * Converts a two-letter ISO2 country code into a Unicode emoji flag.
 * @param {string} iso2 - Two-letter ISO 3166-1 alpha-2 country code.
 * @returns {string} Unicode flag emoji.
 */
function getEmojiFlag(iso2) {
    return iso2
        .toUpperCase()
        .split("")
        .map((char) => String.fromCodePoint(0x1f1e6 + char.charCodeAt(0) - 65))
        .join("");
}

/**
 * Normalizes legacy US or raw phone strings into E.164 format for Mantine PhoneInput.
 * @param {string} [value] - Raw or formatted phone number string.
 * @returns {string} E.164 phone number string (e.g. "+15551234567") or "".
 */
export function normalizePhoneValue(value) {
    if (!value || typeof value !== "string") return "";

    const trimmed = value.trim();
    if (!trimmed) return "";

    const digits = trimmed.replace(/\D/g, "");
    if (!digits) return "";

    if (trimmed.startsWith("+")) {
        return `+${digits}`;
    }

    if (digits.length === 10) {
        return `+1${digits}`;
    }

    return `+${digits}`;
}

/**
 * International phone number input wrapping Mantine's PhoneInput with E.164 form submission support.
 * @param {Object} props - Component props.
 * @param {string} [props.defaultValue] - Initial phone number (E.164 or legacy US format).
 * @param {string} [props.name="phoneNumber"] - Form field name submitted via hidden input.
 * @param {string} [props.label="Phone Number"] - Input label.
 * @param {string} [props.placeholder="(xxx) xxx-xxxx"] - Input placeholder.
 * @param {string} [props.defaultCountry="us"] - Default ISO2 country code.
 * @param {Function} [props.onChange] - Optional change handler receiving (rawValue, details).
 */
export default function PhoneInput({
    defaultValue = "",
    name = "phoneNumber",
    label = "Phone Number",
    placeholder = "(xxx) xxx-xxxx",
    defaultCountry = "us",
    onChange,
    ...props
}) {
    const [value, setValue] = useState(() => normalizePhoneValue(defaultValue));
    const [countryDialCode, setCountryDialCode] = useState(
        defaultCountry === "us" ? "1" : "",
    );

    const handleChange = (rawValue, details) => {
        setValue(rawValue);
        if (details?.country?.dialCode) {
            setCountryDialCode(details.country.dialCode);
        }
        onChange?.(rawValue, details);
    };

    const handleCountryChange = (country) => {
        if (country?.dialCode) {
            setCountryDialCode(country.dialCode);
        }
    };

    // Avoid submitting a bare dial code (e.g. "+" or "+1") when no subscriber digits were entered
    const submittedValue =
        !value ||
        value === "+" ||
        (countryDialCode && value === `+${countryDialCode}`)
            ? ""
            : value;

    return (
        <>
            <input type="hidden" name={name} value={submittedValue} />
            <MantinePhoneInput
                className={classes.inputs}
                label={label}
                placeholder={placeholder}
                defaultCountry={defaultCountry}
                preferredCountries={["us", "ca"]}
                withCountryAutoDetect
                withChevron
                radius="md"
                size="md"
                value={value}
                onChange={handleChange}
                onCountryChange={handleCountryChange}
                renderFlag={(country) => (
                    <span
                        style={{ fontSize: 18, lineHeight: 1 }}
                        aria-hidden="true"
                    >
                        {country ? getEmojiFlag(country.iso2) : "🌐"}
                    </span>
                )}
                {...props}
            />
        </>
    );
}
