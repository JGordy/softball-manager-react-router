import { useEffect, useMemo, useRef, useState } from "react";
import {
    Combobox,
    Group,
    Loader,
    Text,
    TextInput,
    useCombobox,
} from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";

import { normalizeOpponentName } from "@/utils/opponents";
import classes from "@/styles/inputs.module.css";

/**
 * Searchable, creatable combobox for selecting an existing team opponent
 * or creating a new one on the fly.
 *
 * Emits both `opponent` (display name) and `opponentId` (hidden field)
 * for standard FormData submission.
 *
 * @param {Object} props
 * @param {string} [props.teamId] - Owning team ID used to load team-scoped opponents.
 * @param {string} [props.label="Opponent's Name"] - Input label.
 * @param {string} [props.name="opponent"] - Form field name for opponent display name.
 * @param {string} [props.placeholder="Who are we playing?"] - Input placeholder.
 * @param {string} [props.defaultValue=""] - Initial opponent name.
 * @param {string} [props.defaultOpponentId=""] - Initial linked opponent ID.
 * @returns {JSX.Element}
 */
export default function OpponentInput({
    teamId,
    label = "Opponent's Name",
    name = "opponent",
    placeholder = "Who are we playing?",
    defaultValue = "",
    defaultOpponentId = "",
}) {
    const combobox = useCombobox({
        onDropdownClose: () => combobox.resetSelectedOption(),
    });

    const [inputValue, setInputValue] = useState(defaultValue || "");
    const [selectedOpponentId, setSelectedOpponentId] = useState(
        defaultOpponentId || "",
    );
    const [opponents, setOpponents] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const hasLoadedRef = useRef(false);

    useEffect(() => {
        setInputValue(defaultValue || "");
    }, [defaultValue]);

    useEffect(() => {
        setSelectedOpponentId(defaultOpponentId || "");
    }, [defaultOpponentId]);

    useEffect(() => {
        if (!teamId || hasLoadedRef.current || typeof fetch !== "function") {
            return;
        }

        const controller = new AbortController();
        setIsLoading(true);

        fetch(`/api/opponents?teamId=${encodeURIComponent(teamId)}`, {
            signal: controller.signal,
        })
            .then((res) => (res.ok ? res.json() : { opponents: [] }))
            .then((data) => {
                if (Array.isArray(data?.opponents)) {
                    setOpponents(data.opponents);
                    hasLoadedRef.current = true;
                }
            })
            .catch((err) => {
                if (err?.name !== "AbortError") {
                    console.warn(
                        "[OpponentInput] Failed to load opponents:",
                        err,
                    );
                }
            })
            .finally(() => {
                setIsLoading(false);
            });

        return () => controller.abort();
    }, [teamId]);

    const normalizedQuery = normalizeOpponentName(inputValue);

    const filteredOpponents = useMemo(() => {
        if (!normalizedQuery) return opponents;
        return opponents.filter((opp) =>
            normalizeOpponentName(opp.name).includes(normalizedQuery),
        );
    }, [opponents, normalizedQuery]);

    const hasExactMatch = useMemo(() => {
        if (!normalizedQuery) return true;
        return opponents.some(
            (opp) =>
                (opp.normalizedName || normalizeOpponentName(opp.name)) ===
                normalizedQuery,
        );
    }, [opponents, normalizedQuery]);

    const handleTextChange = (event) => {
        const nextValue = event.currentTarget.value;
        setInputValue(nextValue);

        const nextNorm = normalizeOpponentName(nextValue);
        const exact = opponents.find(
            (opp) =>
                (opp.normalizedName || normalizeOpponentName(opp.name)) ===
                nextNorm,
        );
        setSelectedOpponentId(exact ? exact.$id : "");

        combobox.openDropdown();
        combobox.updateSelectedOptionIndex();
    };

    const handleOptionSubmit = (val) => {
        if (val === "__create__") {
            setInputValue(inputValue.trim());
            setSelectedOpponentId("");
        } else {
            const matched = opponents.find((opp) => opp.$id === val);
            if (matched) {
                setInputValue(matched.name);
                setSelectedOpponentId(matched.$id);
            }
        }
        combobox.closeDropdown();
    };

    const options = filteredOpponents.map((opp) => {
        const recordText =
            opp.pastGameCount > 0
                ? `${opp.wins}-${opp.losses}${opp.ties ? `-${opp.ties}` : ""}`
                : null;
        const metaParts = [
            `${opp.gameCount || 0} game${opp.gameCount === 1 ? "" : "s"}`,
            recordText,
        ].filter(Boolean);

        return (
            <Combobox.Option value={opp.$id} key={opp.$id}>
                <Group justify="space-between" wrap="nowrap" gap="xs">
                    <Text size="sm" fw={500} truncate>
                        {opp.name}
                    </Text>
                    <Text size="xs" c="dimmed" style={{ flexShrink: 0 }}>
                        {metaParts.join(" · ")}
                    </Text>
                </Group>
            </Combobox.Option>
        );
    });

    const trimmedInput = inputValue.trim();

    return (
        <div>
            <Combobox
                store={combobox}
                onOptionSubmit={handleOptionSubmit}
                withinPortal={false}
            >
                <Combobox.Target>
                    <TextInput
                        className={classes.inputs}
                        label={label}
                        name={name}
                        placeholder={placeholder}
                        value={inputValue}
                        onChange={handleTextChange}
                        onClick={() => combobox.openDropdown()}
                        onFocus={() => combobox.openDropdown()}
                        onBlur={() => combobox.closeDropdown()}
                        rightSection={isLoading ? <Loader size={16} /> : null}
                        autoComplete="off"
                        radius="md"
                        size="md"
                    />
                </Combobox.Target>

                <Combobox.Dropdown
                    hidden={
                        opponents.length === 0 &&
                        (!trimmedInput || hasExactMatch)
                    }
                >
                    <Combobox.Options mah={220} style={{ overflowY: "auto" }}>
                        {options}
                        {!hasExactMatch && trimmedInput && (
                            <Combobox.Option value="__create__">
                                <Group gap="xs" wrap="nowrap">
                                    <IconPlus size={14} />
                                    <Text size="sm" fw={600} c="lime">
                                        Add &ldquo;{trimmedInput}&rdquo; as new
                                        opponent
                                    </Text>
                                </Group>
                            </Combobox.Option>
                        )}
                        {options.length === 0 && !trimmedInput && (
                            <Combobox.Empty>
                                Start typing to add a new opponent
                            </Combobox.Empty>
                        )}
                    </Combobox.Options>
                </Combobox.Dropdown>
            </Combobox>
            <input type="hidden" name="opponentId" value={selectedOpponentId} />
        </div>
    );
}
