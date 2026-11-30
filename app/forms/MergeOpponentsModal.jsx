import { useMemo, useState } from "react";
import { Alert, Button, Group, Select, Stack, Text } from "@mantine/core";
import { IconArrowsExchange, IconAlertTriangle } from "@tabler/icons-react";

import FormWrapper from "./FormWrapper";

/**
 * Modal form allowing team managers/owners to merge two opponent records,
 * reassigning all games from sourceOpponentId to targetOpponentId.
 *
 * @param {Object} props
 * @param {Array<Object>} props.opponents - Team's tracked opponent records.
 * @param {string} [props.initialSourceId=""] - Pre-selected source opponent ID to remove.
 * @param {string} [props.initialTargetId=""] - Pre-selected target opponent ID to keep.
 * @param {string} props.actionRoute - Route URL handling the form submission.
 * @param {string} [props.buttonColor="lime"] - Confirm button color.
 * @returns {JSX.Element}
 */
export default function MergeOpponentsModal({
    opponents = [],
    initialSourceId = "",
    initialTargetId = "",
    actionRoute,
    buttonColor = "lime",
}) {
    const [sourceId, setSourceId] = useState(
        initialSourceId || opponents[0]?.$id || "",
    );
    const [targetId, setTargetId] = useState(() => {
        if (initialTargetId && initialTargetId !== initialSourceId) {
            return initialTargetId;
        }
        const fallback = opponents.find(
            (o) => o.$id !== (initialSourceId || opponents[0]?.$id),
        );
        return fallback?.$id || "";
    });

    const sourceOptions = useMemo(
        () =>
            opponents.map((opp) => ({
                value: opp.$id,
                label: `${opp.name} (${opp.gameCount || 0} game${opp.gameCount === 1 ? "" : "s"})`,
            })),
        [opponents],
    );

    const targetOptions = useMemo(
        () =>
            opponents
                .filter((opp) => opp.$id !== sourceId)
                .map((opp) => ({
                    value: opp.$id,
                    label: `${opp.name} (${opp.gameCount || 0} game${opp.gameCount === 1 ? "" : "s"})`,
                })),
        [opponents, sourceId],
    );

    const sourceOpp = opponents.find((o) => o.$id === sourceId);
    const targetOpp = opponents.find((o) => o.$id === targetId);

    const handleSourceChange = (nextSourceId) => {
        setSourceId(nextSourceId || "");
        if (nextSourceId && nextSourceId === targetId) {
            const alt = opponents.find((o) => o.$id !== nextSourceId);
            setTargetId(alt?.$id || "");
        }
    };

    const handleSwap = () => {
        if (!sourceId || !targetId) return;
        setSourceId(targetId);
        setTargetId(sourceId);
    };

    return (
        <FormWrapper
            action="merge-opponents"
            actionRoute={actionRoute}
            buttonColor={buttonColor}
            confirmText="Merge Opponents"
            disabled={!sourceId || !targetId || sourceId === targetId}
        >
            <input type="hidden" name="sourceOpponentId" value={sourceId} />
            <input type="hidden" name="targetOpponentId" value={targetId} />

            <Stack gap="md">
                <Select
                    label="Duplicate to merge & remove"
                    data={sourceOptions}
                    value={sourceId}
                    onChange={handleSourceChange}
                    searchable
                    radius="md"
                    size="md"
                />

                <Group justify="center">
                    <Button
                        type="button"
                        variant="subtle"
                        size="compact-xs"
                        leftSection={<IconArrowsExchange size={14} />}
                        onClick={handleSwap}
                        disabled={!sourceId || !targetId}
                    >
                        Swap direction
                    </Button>
                </Group>

                <Select
                    label="Keep & merge games into"
                    data={targetOptions}
                    value={targetId}
                    onChange={(val) => setTargetId(val || "")}
                    searchable
                    radius="md"
                    size="md"
                />

                {sourceOpp && targetOpp && (
                    <Alert
                        color="yellow"
                        variant="light"
                        icon={<IconAlertTriangle size={16} />}
                    >
                        <Text size="xs">
                            All{" "}
                            <strong>
                                {sourceOpp.gameCount || 0} game
                                {sourceOpp.gameCount === 1 ? "" : "s"}
                            </strong>{" "}
                            for <strong>{sourceOpp.name}</strong> will be
                            reassigned to <strong>{targetOpp.name}</strong>, and{" "}
                            <strong>{sourceOpp.name}</strong> will be removed.
                            This cannot be undone.
                        </Text>
                    </Alert>
                )}
            </Stack>
        </FormWrapper>
    );
}
