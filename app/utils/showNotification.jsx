import { useEffect } from "react";
import { notifications } from "@mantine/notifications";
import {
    IconAlertCircle,
    IconAlertTriangle,
    IconCheck,
    IconInfoCircle,
} from "@tabler/icons-react";

import { trackEvent } from "@/utils/analytics";

import useModal from "@/hooks/useModal";

import classes from "@/styles/notifications.module.css";

/**
 * Show a notification with consistent styling
 * @param {Object} options - Notification options
 * @param {string} options.message - The notification message (required)
 * @param {string} [options.title] - The notification title
 * @param {'info'|'success'|'warning'|'error'} [options.variant='info'] - Notification type
 * @param {number|boolean} [options.autoClose=5000] - Auto close delay in ms (false to disable)
 * @param {string} [options.position='top-center'] - Notification position
 * @param {boolean} [options.withCloseButton=true] - Show close button
 * @param {import('react').ReactNode} [options.icon] - Custom icon override (defaults to variant icon)
 * @param {boolean} [options.withAutoCloseProgress] - Override global auto-close progress bar visibility
 * @param {'top'|'bottom'} [options.autoCloseProgressPosition] - Override global progress bar position
 */
export function showNotification({
    message,
    title,
    variant = "info",
    autoClose = 5000,
    position = "top-center",
    withCloseButton = true,
    icon,
    withAutoCloseProgress,
    autoCloseProgressPosition,
    ...rest
}) {
    // Map variant to color
    const variantColors = {
        info: "blue",
        success: "green",
        warning: "orange",
        error: "red.9",
    };

    // Map variant to default title if not provided
    const variantTitles = {
        info: "Info",
        success: "Success",
        warning: "Warning",
        error: "Error",
    };

    const variantIcons = {
        info: <IconInfoCircle size={18} />,
        success: <IconCheck size={18} />,
        warning: <IconAlertTriangle size={18} />,
        error: <IconAlertCircle size={18} />,
    };

    const color = variantColors[variant] || variantColors.info;
    const defaultTitle = title || variantTitles[variant];
    const resolvedIcon =
        icon !== undefined ? icon : variantIcons[variant] || variantIcons.info;

    return notifications.show({
        message,
        title: defaultTitle,
        color,
        autoClose,
        position,
        withCloseButton,
        icon: resolvedIcon,
        ...(withAutoCloseProgress !== undefined && { withAutoCloseProgress }),
        ...(autoCloseProgressPosition !== undefined && {
            autoCloseProgressPosition,
        }),
        classNames: classes,
        ...rest,
    });
}

const NOTIFICATION_DELAY = 1500;
export function useResponseNotification(actionData) {
    const { closeAllModals } = useModal();

    useEffect(() => {
        const timeouts = [];

        closeAllModals();

        if (actionData?.success) {
            // Track event if provided
            if (actionData.event && Object.keys(actionData.event).length) {
                const { name, data } = actionData.event;
                trackEvent(name, data);
            }

            const timeoutId = setTimeout(() => {
                const variant =
                    actionData.variant ||
                    (actionData.partialSync ? "warning" : "success");
                showNotification({
                    variant,
                    message: actionData.message,
                });
            }, NOTIFICATION_DELAY);
            timeouts.push(timeoutId);
        }

        if (actionData && actionData.success === false) {
            const timeoutId = setTimeout(() => {
                showNotification({
                    variant: "error",
                    message: actionData.message,
                });
            }, NOTIFICATION_DELAY);
            timeouts.push(timeoutId);
        }

        return () => {
            timeouts.forEach(clearTimeout);
        };
    }, [actionData]);

    return null;
}
