import { showNotification, useResponseNotification } from "../showNotification";
import { notifications } from "@mantine/notifications";
import { renderHook } from "@testing-library/react";
import useModal from "@/hooks/useModal";

// Mock dependencies
jest.mock("@mantine/notifications", () => ({
    notifications: {
        show: jest.fn(),
    },
}));

jest.mock("@/hooks/useModal", () => ({
    __esModule: true,
    default: jest.fn(),
}));

jest.mock("@/utils/analytics", () => ({
    trackEvent: jest.fn(),
}));

import { trackEvent } from "@/utils/analytics";

describe("showNotification utility", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe("showNotification", () => {
        it("should show notification with default options", () => {
            showNotification({ message: "Test message" });

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Test message",
                    title: "Info",
                    color: "blue",
                    autoClose: 5000,
                    position: "top-center",
                    withCloseButton: true,
                }),
            );
        });

        it("should show success notification", () => {
            showNotification({ message: "Success!", variant: "success" });

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Success!",
                    title: "Success",
                    color: "green",
                }),
            );
        });

        it("should show error notification", () => {
            showNotification({ message: "Error!", variant: "error" });

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Error!",
                    title: "Error",
                    color: "red.9",
                }),
            );
        });

        it("should override defaults with provided options", () => {
            showNotification({
                message: "Custom",
                title: "Custom Title",
                autoClose: 1000,
                position: "bottom-right",
            });

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Custom",
                    title: "Custom Title",
                    autoClose: 1000,
                    position: "bottom-right",
                }),
            );
        });

        it("should forward auto-close progress overrides when provided", () => {
            showNotification({
                message: "Progress override",
                withAutoCloseProgress: true,
                autoCloseProgressPosition: "top",
            });

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Progress override",
                    withAutoCloseProgress: true,
                    autoCloseProgressPosition: "top",
                }),
            );
        });

        it("should pass autoClose: false cleanly when disabling auto-close", () => {
            showNotification({
                message: "Persistent error",
                variant: "error",
                autoClose: false,
            });

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Persistent error",
                    color: "red.9",
                    autoClose: false,
                }),
            );
        });

        it("should allow overriding the default variant icon", () => {
            showNotification({
                message: "No icon",
                icon: null,
            });

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "No icon",
                    icon: null,
                }),
            );
        });
    });

    describe("useResponseNotification", () => {
        const mockCloseAllModals = jest.fn();

        beforeEach(() => {
            useModal.mockReturnValue({ closeAllModals: mockCloseAllModals });
            jest.useFakeTimers();
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        it("should do nothing if actionData is null", () => {
            renderHook(() => useResponseNotification(null));
            expect(mockCloseAllModals).toHaveBeenCalled();
            expect(notifications.show).not.toHaveBeenCalled();
        });

        it("should show success notification on success", () => {
            const actionData = { success: true, message: "Action successful" };
            renderHook(() => useResponseNotification(actionData));

            expect(mockCloseAllModals).toHaveBeenCalled();

            // Fast-forward time
            jest.advanceTimersByTime(1500);

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Action successful",
                    title: "Success",
                    color: "green",
                }),
            );
        });

        it("should show error notification on failure", () => {
            const actionData = { success: false, message: "Action failed" };

            renderHook(() => useResponseNotification(actionData));

            expect(mockCloseAllModals).toHaveBeenCalled();

            // Fast-forward time
            jest.advanceTimersByTime(1500);

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Action failed",
                    title: "Error",
                    color: "red.9",
                }),
            );
        });

        it("should show warning notification when actionData has partialSync", () => {
            const actionData = {
                success: true,
                partialSync: true,
                message: "Renamed opponent, though 1 game failed to sync.",
            };

            renderHook(() => useResponseNotification(actionData));
            jest.advanceTimersByTime(1500);

            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Renamed opponent, though 1 game failed to sync.",
                    title: "Warning",
                    color: "orange",
                }),
            );
        });

        it("should call trackEvent if event data is provided", () => {
            const actionData = {
                success: true,
                message: "Action successful",
                event: {
                    name: "test_event",
                    data: { foo: "bar" },
                },
            };

            renderHook(() => useResponseNotification(actionData));

            expect(trackEvent).toHaveBeenCalledWith("test_event", {
                foo: "bar",
            });

            // Fast-forward time
            jest.advanceTimersByTime(1500);

            expect(notifications.show).toHaveBeenCalled();
        });
    });
});
