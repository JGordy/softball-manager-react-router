import { useMemo, useState } from "react";
import {
    ActionIcon,
    Alert,
    Badge,
    Button,
    Card,
    Group,
    Stack,
    Text,
    TextInput,
    Tooltip,
} from "@mantine/core";
import {
    IconAlertCircle,
    IconEdit,
    IconGitMerge,
    IconHistory,
    IconSearch,
    IconUsersGroup,
} from "@tabler/icons-react";

import DrawerContainer from "@/components/DrawerContainer";
import MatchupHistoryDrawer from "@/components/MatchupHistoryDrawer";
import FormWrapper from "@/forms/FormWrapper";
import MergeOpponentsModal from "@/forms/MergeOpponentsModal";
import useModal from "@/hooks/useModal";
import { findSimilarOpponents } from "@/utils/opponents";

/**
 * Inline modal form for renaming an opponent.
 *
 * @param {Object} props
 * @param {Object} props.opponent
 * @param {string} props.actionRoute
 * @param {string} props.buttonColor
 */
function RenameOpponentForm({ opponent, actionRoute, buttonColor }) {
    return (
        <FormWrapper
            action="rename-opponent"
            actionRoute={actionRoute}
            buttonColor={buttonColor}
            confirmText="Save Name"
        >
            <input type="hidden" name="opponentId" value={opponent.$id} />
            <TextInput
                label="Opponent Name"
                name="name"
                defaultValue={opponent.name}
                required
                radius="md"
                size="md"
                autoFocus
            />
        </FormWrapper>
    );
}

/**
 * Manager drawer for inspecting, renaming, and merging team-scoped opponents.
 * Surfaces proactive duplicate suggestions via `findSimilarOpponents` while
 * always allowing manual merges when 2+ opponents exist.
 *
 * @param {Object} props
 * @param {boolean} props.opened - Whether the drawer is open.
 * @param {Function} props.onClose - Close handler.
 * @param {Array<Object>} [props.opponents=[]] - Team opponent records.
 * @param {string} props.teamId - Team ID.
 * @param {string} [props.teamName="Us"] - Team name.
 * @param {string} [props.buttonColor="lime"] - Theme button color.
 * @param {boolean} [props.isDesktop=false] - Whether screen is desktop.
 * @returns {JSX.Element}
 */
export default function ManageOpponentsDrawer({
    opened,
    onClose,
    opponents = [],
    teamId,
    teamName = "Us",
    buttonColor = "lime",
    isDesktop = false,
}) {
    const { openModal } = useModal();
    const [searchQuery, setSearchQuery] = useState("");
    const [historyTarget, setHistoryTarget] = useState(null);

    const duplicateSuggestions = useMemo(
        () => findSimilarOpponents(opponents),
        [opponents],
    );

    const filteredOpponents = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return opponents;
        return opponents.filter((opp) =>
            (opp.name || "").toLowerCase().includes(q),
        );
    }, [opponents, searchQuery]);

    const handleOpenMergeModal = (sourceId = "", targetId = "") => {
        onClose();
        openModal({
            title: "Merge Opponents",
            children: (
                <MergeOpponentsModal
                    opponents={opponents}
                    initialSourceId={sourceId}
                    initialTargetId={targetId}
                    actionRoute={`/team/${teamId}`}
                    buttonColor={buttonColor}
                />
            ),
        });
    };

    const handleOpenRenameModal = (opponent) => {
        onClose();
        openModal({
            title: `Rename ${opponent.name}`,
            children: (
                <RenameOpponentForm
                    opponent={opponent}
                    actionRoute={`/team/${teamId}`}
                    buttonColor={buttonColor}
                />
            ),
        });
    };

    return (
        <>
            <DrawerContainer
                opened={opened}
                onClose={onClose}
                title="Manage Opponents"
                size={isDesktop ? "md" : "95%"}
            >
                <Stack gap="md" mt="xs">
                    {opponents.length >= 2 && (
                        <Group justify="space-between" align="center">
                            <Text size="xs" c="dimmed">
                                {opponents.length} opponent
                                {opponents.length === 1 ? "" : "s"} tracked
                            </Text>
                            <Button
                                size="compact-sm"
                                variant="light"
                                color="lime"
                                leftSection={<IconGitMerge size={14} />}
                                onClick={() => handleOpenMergeModal()}
                                data-testid="open-merge-opponents-btn"
                            >
                                Merge Opponents
                            </Button>
                        </Group>
                    )}

                    {/* Proactive duplicate suggestions */}
                    {duplicateSuggestions.length > 0 && (
                        <Alert
                            color="yellow"
                            variant="light"
                            icon={<IconAlertCircle size={18} />}
                            title={`${duplicateSuggestions.length} possible duplicate${duplicateSuggestions.length === 1 ? "" : "s"} found`}
                            data-testid="duplicate-opponents-alert"
                        >
                            <Stack gap="xs" mt="xs">
                                {duplicateSuggestions
                                    .slice(0, 4)
                                    .map(({ source, target }) => (
                                        <Group
                                            key={`${source.$id}-${target.$id}`}
                                            justify="space-between"
                                            wrap="nowrap"
                                            gap="xs"
                                        >
                                            <Text size="xs" style={{ flex: 1 }}>
                                                <strong>{source.name}</strong> →{" "}
                                                <strong>{target.name}</strong>
                                            </Text>
                                            <Button
                                                size="compact-xs"
                                                variant="light"
                                                color="yellow"
                                                onClick={() =>
                                                    handleOpenMergeModal(
                                                        source.$id,
                                                        target.$id,
                                                    )
                                                }
                                            >
                                                Merge
                                            </Button>
                                        </Group>
                                    ))}
                            </Stack>
                        </Alert>
                    )}

                    {opponents.length > 5 && (
                        <TextInput
                            placeholder="Filter opponents..."
                            value={searchQuery}
                            onChange={(e) =>
                                setSearchQuery(e.currentTarget.value)
                            }
                            leftSection={<IconSearch size={14} />}
                            radius="md"
                            size="sm"
                        />
                    )}

                    {opponents.length === 0 ? (
                        <Card withBorder radius="md" p="xl" ta="center">
                            <Stack align="center" gap="sm">
                                <IconUsersGroup
                                    size={36}
                                    stroke={1.5}
                                    color="gray"
                                />
                                <Text fw={600} size="md">
                                    No Opponents Tracked Yet
                                </Text>
                                <Text size="sm" c="dimmed" maw={360}>
                                    Opponents are automatically saved here
                                    whenever you schedule or update a game.
                                </Text>
                            </Stack>
                        </Card>
                    ) : (
                        <Stack gap="xs">
                            {filteredOpponents.map((opp) => (
                                <Card
                                    key={opp.$id}
                                    withBorder
                                    radius="md"
                                    p="sm"
                                    data-testid={`opponent-row-${opp.$id}`}
                                >
                                    <Group
                                        justify="space-between"
                                        wrap="nowrap"
                                        gap="xs"
                                    >
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <Text fw={600} size="sm" truncate>
                                                {opp.name}
                                            </Text>
                                            <Group gap="xs" mt={4}>
                                                <Badge
                                                    size="xs"
                                                    variant="light"
                                                    color="gray"
                                                >
                                                    {opp.gameCount || 0} game
                                                    {opp.gameCount === 1
                                                        ? ""
                                                        : "s"}
                                                </Badge>
                                                {opp.pastGameCount > 0 && (
                                                    <Badge
                                                        size="xs"
                                                        variant="light"
                                                        color="lime"
                                                    >
                                                        {opp.wins}-{opp.losses}
                                                        {opp.ties
                                                            ? `-${opp.ties}`
                                                            : ""}
                                                    </Badge>
                                                )}
                                            </Group>
                                        </div>

                                        <Group
                                            gap={4}
                                            wrap="nowrap"
                                            style={{ flexShrink: 0 }}
                                        >
                                            {opp.pastGameCount > 0 && (
                                                <Tooltip label="Previous Matchups">
                                                    <ActionIcon
                                                        variant="subtle"
                                                        color="lime"
                                                        aria-label={`View matchups against ${opp.name}`}
                                                        onClick={() =>
                                                            setHistoryTarget(
                                                                opp,
                                                            )
                                                        }
                                                    >
                                                        <IconHistory
                                                            size={16}
                                                        />
                                                    </ActionIcon>
                                                </Tooltip>
                                            )}
                                            <Tooltip label="Rename Opponent">
                                                <ActionIcon
                                                    variant="subtle"
                                                    color="gray"
                                                    aria-label={`Rename ${opp.name}`}
                                                    onClick={() =>
                                                        handleOpenRenameModal(
                                                            opp,
                                                        )
                                                    }
                                                >
                                                    <IconEdit size={16} />
                                                </ActionIcon>
                                            </Tooltip>
                                            {opponents.length >= 2 && (
                                                <Tooltip label="Merge into another opponent">
                                                    <ActionIcon
                                                        variant="subtle"
                                                        color="yellow"
                                                        aria-label={`Merge ${opp.name}`}
                                                        onClick={() =>
                                                            handleOpenMergeModal(
                                                                opp.$id,
                                                            )
                                                        }
                                                    >
                                                        <IconGitMerge
                                                            size={16}
                                                        />
                                                    </ActionIcon>
                                                </Tooltip>
                                            )}
                                        </Group>
                                    </Group>
                                </Card>
                            ))}
                        </Stack>
                    )}
                </Stack>
            </DrawerContainer>

            {historyTarget && (
                <MatchupHistoryDrawer
                    opened={Boolean(historyTarget)}
                    onClose={() => setHistoryTarget(null)}
                    teamId={teamId}
                    teamName={teamName}
                    opponentId={historyTarget.$id}
                    opponentName={historyTarget.name}
                />
            )}
        </>
    );
}
