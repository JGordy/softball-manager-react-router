import { useState, useEffect } from "react";
import { Box, Button, Group, Select, ColorSwatch, Text } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";

import useModal from "@/hooks/useModal";
import { useResponseNotification } from "@/utils/showNotification";
import { useOutletContext } from "react-router";

import branding from "@/constants/branding";
import UserHeader from "@/components/UserHeader";
import AddTeam from "@/forms/AddTeam";
import { createTeam } from "@/actions/teams";
import { getUserTeams } from "@/loaders/teams";
import { getAttendanceByUserId } from "@/loaders/users";
import { appwriteClientContext } from "@/contexts/router";

import MobileDashboard from "./components/MobileDashboard";
import DesktopDashboard from "./components/DesktopDashboard";

export function meta() {
    return [
        { title: branding.name },
        { name: "description", content: branding.tagline },
    ];
}

export async function loader({ context }) {
    const sessionClient = context.get(appwriteClientContext);
    const { managing, playing, userId } = await getUserTeams({
        client: sessionClient,
        isDashboard: true,
    });
    const attendance = userId
        ? await getAttendanceByUserId({ userId, client: sessionClient })
        : [];
    return {
        teams: { managing, playing },
        userId,
        attendance,
    };
}

export async function action({ request, context }) {
    const formData = await request.formData();
    const { _action, userId, ...values } = Object.fromEntries(formData);
    const sessionClient = context.get(appwriteClientContext);

    if (_action === "add-team") {
        return createTeam({ values, userId, client: sessionClient });
    }
}

function DesktopHeaderActions({
    openAddTeamModal,
    teamList,
    activeTeamId,
    setActiveTeamId,
}) {
    return (
        <Group visibleFrom="md">
            <Button
                variant="light"
                color="gray"
                size="sm"
                onClick={openAddTeamModal}
                leftSection={<IconPlus size={16} />}
            >
                Add Team
            </Button>
            {teamList?.length > 0 && (
                <Select
                    data={teamList.map((t) => ({
                        value: t.$id,
                        label: t.name,
                        color: t.primaryColor || "gray",
                    }))}
                    value={activeTeamId}
                    onChange={setActiveTeamId}
                    searchable
                    allowDeselect={false}
                    placeholder="Select a team"
                    w={250}
                    renderOption={({ option }) => (
                        <Group gap="sm">
                            <ColorSwatch color={option.color} size={14} />
                            <Text size="sm">{option.label}</Text>
                        </Group>
                    )}
                    leftSection={
                        <ColorSwatch
                            color={
                                teamList.find((t) => t.$id === activeTeamId)
                                    ?.primaryColor || "gray"
                            }
                            size={14}
                        />
                    }
                />
            )}
        </Group>
    );
}

export default function Dashboard({ loaderData, actionData }) {
    const { openModal } = useModal();
    const context = useOutletContext();
    const { user, isVerified } = context || {};
    const userId = user?.$id;

    const teams = loaderData?.teams;
    const teamList = [
        ...(teams?.managing?.map((t) => ({ ...t, isManager: true })) || []),
        ...(teams?.playing?.map((t) => ({ ...t, isManager: false })) || []),
    ];

    const initialTeamId = teamList?.length > 0 ? teamList[0].$id : null;
    const [activeTeamId, setActiveTeamId] = useState(initialTeamId);

    // If teamList changes and the activeTeamId is no longer in the list, reset it
    useEffect(() => {
        if (!teamList || teamList.length === 0) {
            setActiveTeamId(null);
        } else if (!teamList.find((t) => t.$id === activeTeamId)) {
            setActiveTeamId(teamList[0]?.$id || null);
        }
    }, [teamList, activeTeamId]);

    useResponseNotification(actionData);

    const openAddTeamModal = () =>
        openModal({
            title: "Add a New Team",
            children: <AddTeam actionRoute={"/dashboard"} userId={userId} />,
        });

    return (
        <Box px="md">
            <Box visibleFrom="md">
                <UserHeader subText="Team and events summary">
                    <DesktopHeaderActions
                        openAddTeamModal={openAddTeamModal}
                        teamList={teamList}
                        activeTeamId={activeTeamId}
                        setActiveTeamId={setActiveTeamId}
                    />
                </UserHeader>
                <DesktopDashboard
                    teamList={teamList}
                    activeTeamId={activeTeamId}
                    setActiveTeamId={setActiveTeamId}
                    openAddTeamModal={openAddTeamModal}
                    user={user}
                    userId={userId}
                    attendance={loaderData?.attendance}
                />
            </Box>
            <Box hiddenFrom="md">
                <MobileDashboard
                    teamList={teamList}
                    openAddTeamModal={openAddTeamModal}
                    user={user}
                    isVerified={isVerified}
                    userId={userId}
                    activeTeamId={activeTeamId}
                    setActiveTeamId={setActiveTeamId}
                    attendance={loaderData?.attendance}
                />
            </Box>
        </Box>
    );
}
