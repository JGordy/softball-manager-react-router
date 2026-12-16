import { Box, Skeleton } from "@mantine/core";
import DrawerContainer from "@/components/DrawerContainer";
import DeferredLoader from "@/components/DeferredLoader";
import InlineError from "@/components/InlineError";
import ParkDetailsDrawer from "./ParkDetailsDrawer";

/**
 * EventLocationDrawer Component
 * Wraps the park details drawer with a deferred load of park details inside.
 *
 * @param {Object} props - Component props.
 * @param {Boolean} props.opened - Whether the drawer is open.
 * @param {Function} props.onClose - Callback to close the drawer.
 * @param {Promise|Object} props.deferredData - Resolved or pending data for park details.
 * @param {Object} [props.game] - Event/game record for header context and location notes.
 * @param {string} [props.size="78%"] - Drawer size passed to DrawerContainer.
 * @returns {React.ReactElement} The location/park details drawer.
 */
export default function EventLocationDrawer({
    opened,
    onClose,
    deferredData,
    game,
    size = "78%",
}) {
    // If deferredData is already resolved and park is explicitly missing, render nothing.
    if (
        deferredData &&
        typeof deferredData.then !== "function" &&
        !deferredData.park
    ) {
        return null;
    }

    return (
        <DrawerContainer
            opened={opened}
            onClose={onClose}
            aria-label="Location Details"
            padding={0}
            withCloseButton={false}
            size={size}
        >
            <DeferredLoader
                resolve={deferredData}
                fallback={<Skeleton height="100%" width="100%" radius={0} />}
                errorElement={
                    <Box p="xl">
                        <InlineError message="Error loading location details" />
                    </Box>
                }
            >
                {({ park }) =>
                    park ? (
                        <ParkDetailsDrawer
                            park={park}
                            game={game}
                            onClose={onClose}
                        />
                    ) : (
                        <Box p="xl">
                            <InlineError message="No location details available" />
                        </Box>
                    )
                }
            </DeferredLoader>
        </DrawerContainer>
    );
}
