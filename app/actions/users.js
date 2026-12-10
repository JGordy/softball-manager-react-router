import { ID, Permission, Role } from "node-appwrite";
import {
    createDocument,
    updateDocument,
    readDocument,
} from "@/utils/databases.js";

import { hasBadWords } from "@/utils/badWordsApi";
import { isUserProfileComplete } from "@/utils/users";

import { removeEmptyValues } from "./utils/formUtils";

export async function createPlayer({ values, teamId, userId, client }) {
    try {
        // Check first and last name for inappropriate language
        if (values.firstName && (await hasBadWords(values.firstName))) {
            return {
                success: false,
                status: 400,
                message:
                    "First name contains inappropriate language. Please use a different name.",
            };
        }

        if (values.lastName && (await hasBadWords(values.lastName))) {
            return {
                success: false,
                status: 400,
                message:
                    "Last name contains inappropriate language. Please use a different name.",
            };
        }

        const _userId = userId || ID.unique(); // Create this now so it's easier to use later

        const preferredPositions = values.preferredPositions
            ? values.preferredPositions.split(",")
            : [];
        const dislikedPositions = values.dislikedPositions
            ? values.dislikedPositions
                  .split(",")
                  .filter((pos) => !preferredPositions.includes(pos))
            : [];

        const docPermissions = teamId
            ? [
                  Permission.read(Role.any()),
                  Permission.update(Role.user(_userId)),
                  Permission.delete(Role.user(_userId)),
              ]
            : [];

        const isSwitch = values.bats?.toLowerCase() === "switch";
        const defaultBats = isSwitch
            ? (values.defaultBats || "right").toLowerCase()
            : null;

        const player = await createDocument(
            "users",
            _userId,
            {
                ...values,
                preferredPositions,
                dislikedPositions,
                userId: _userId,
                defaultBats,
            },
            docPermissions,
            client,
        );

        return { response: { player }, status: 201, success: true };
    } catch (error) {
        console.error("Error creating player:", error);
        throw error;
    }
}

export async function updateUser({ values, userId, client }) {
    // Removes undefined or empty string values from data to update
    let dataToUpdate = removeEmptyValues({ values });

    if (dataToUpdate.preferredPositions) {
        dataToUpdate.preferredPositions =
            dataToUpdate.preferredPositions.split(",");
    }

    if (dataToUpdate.dislikedPositions) {
        dataToUpdate.dislikedPositions =
            dataToUpdate.dislikedPositions.split(",");
    }

    if (dataToUpdate.bats) {
        if (dataToUpdate.bats.toLowerCase() === "switch") {
            dataToUpdate.defaultBats = (
                dataToUpdate.defaultBats || "right"
            ).toLowerCase();
        } else {
            dataToUpdate.defaultBats = null;
        }
    } else if (dataToUpdate.defaultBats) {
        dataToUpdate.defaultBats = dataToUpdate.defaultBats.toLowerCase();
    }

    try {
        // Check first and last name for inappropriate language
        if (
            dataToUpdate.firstName &&
            (await hasBadWords(dataToUpdate.firstName))
        ) {
            return {
                success: false,
                status: 400,
                message:
                    "First name contains inappropriate language. Please use a different name.",
            };
        }

        if (
            dataToUpdate.lastName &&
            (await hasBadWords(dataToUpdate.lastName))
        ) {
            return {
                success: false,
                status: 400,
                message:
                    "Last name contains inappropriate language. Please use a different name.",
            };
        }

        // Fetch the existing user to determine prior profile completion state
        let wasComplete = false;
        let existingUser = null;
        let userDocMissing = false;
        try {
            existingUser = await readDocument("users", userId, [], client);
            wasComplete = isUserProfileComplete(existingUser);
        } catch (fetchError) {
            // Only treat as missing (and eligible for self-heal) on a definitive 404.
            // All other errors (network, permissions, etc.) are re-thrown — continuing
            // without a baseline document would break the preferred/disliked position
            // invariant and could result in data corruption.
            if (fetchError?.code === 404) {
                userDocMissing = true;
            } else {
                throw fetchError;
            }
        }

        // Apply cross-field validation against existing data to maintain invariant
        // preferredPositions always takes precedence over dislikedPositions
        if (dataToUpdate.preferredPositions || dataToUpdate.dislikedPositions) {
            const currentPreferred =
                dataToUpdate.preferredPositions ||
                existingUser?.preferredPositions ||
                [];

            // If we are updating preferred, ensure they don't exist in existing/new disliked
            if (dataToUpdate.preferredPositions) {
                const targetDisliked =
                    dataToUpdate.dislikedPositions ||
                    existingUser?.dislikedPositions ||
                    [];
                const newDisliked = targetDisliked.filter(
                    (pos) => !dataToUpdate.preferredPositions.includes(pos),
                );

                // If we cleaned the existing disliked list, we must include it in the update
                if (newDisliked.length !== targetDisliked.length) {
                    dataToUpdate.dislikedPositions = newDisliked;
                }
            }

            // If we are updating disliked, explicitly remove any that are in currentPreferred
            if (dataToUpdate.dislikedPositions) {
                dataToUpdate.dislikedPositions =
                    dataToUpdate.dislikedPositions.filter(
                        (pos) => !currentPreferred.includes(pos),
                    );
            }
        }

        let updatedUser;
        if (userDocMissing) {
            // Self-heal: The document is definitively missing (404). Create it instead
            // of updating. Fetch account info to fill in name/email if not in values.
            let email = values.email || "";
            let firstName = values.firstName || "";
            let lastName = values.lastName || "";

            try {
                const userAccount = await client.account.get();
                if (userAccount?.$id && userAccount.$id !== userId) {
                    const mismatchError = new Error(
                        "updateUser - Auth userId mismatch; refusing to create user document.",
                    );
                    mismatchError.code = 400;
                    throw mismatchError;
                }
                email = email || userAccount.email;
                if (userAccount.name) {
                    const parts = userAccount.name.trim().split(" ");
                    firstName = firstName || parts[0] || "";
                    lastName = lastName || parts.slice(1).join(" ") || "";
                }
            } catch (accountErr) {
                if (accountErr.code === 400) {
                    throw accountErr;
                }
                console.error(
                    "updateUser - Failed to get account info before create:",
                    accountErr,
                );
            }

            // Apply removeEmptyValues on the final combined values so we don't write empty strings
            // to the new document for any fields (including email, firstName, or lastName).
            // Spread values first so that non-empty derived values will override any empty values from the caller.
            const cleanMergedValues = removeEmptyValues({
                values: {
                    ...values,
                    email,
                    firstName,
                    lastName,
                    // Ensure status is always "verified" and cannot be overridden by caller values
                    status: "verified",
                },
            });

            const createResult = await createPlayer({
                values: cleanMergedValues,
                teamId: "self", // Passed to force permissions generation
                userId,
                client,
            });

            if (!createResult.success) {
                return createResult;
            }
            updatedUser = createResult.response.player;
        } else {
            updatedUser = await updateDocument(
                "users",
                userId,
                dataToUpdate,
                client,
            );
        }

        // Check if the profile is now considered "complete"
        const isNowComplete = isUserProfileComplete(updatedUser);

        const event =
            !wasComplete && isNowComplete
                ? { name: "player-profile-completed", data: { userId } }
                : { name: "player-profile-updated", data: { userId } };

        return {
            response: updatedUser,
            status: 204,
            success: true,
            message: "User updated successfully.",
            event,
        };
    } catch (error) {
        console.error("Error updating user:", error);
        throw error;
    }
}

// Server action - uses server-side session for authentication
export async function updateAccountInfo({ values, client }) {
    if (!client || !client.account) {
        return {
            success: false,
            status: 400,
            message:
                "Missing or invalid Appwrite client provided to updateAccountInfo.",
            action: "update-account-info",
        };
    }
    const { user: _user, ...newContactInfo } = values;
    const user = JSON.parse(_user);
    const { email, password, phoneNumber } = newContactInfo;
    const userId = user.$id;

    let emailUpdated = false;
    let phoneUpdated = false;

    try {
        // Get authenticated account from server session
        const { account } = client;

        if (email && email !== user.email) {
            await account.updateEmail(email, password);
            emailUpdated = true;
        }

        if (phoneNumber && phoneNumber !== user.phoneNumber) {
            // Format phone number to E.164 format (required by Appwrite)
            // If it doesn't start with +, assume US number and add +1
            const digits = phoneNumber.replace(/\D/g, ""); // Remove non-digits
            const formattedPhone = phoneNumber.trim().startsWith("+")
                ? `+${digits}`
                : `+1${digits}`;

            await account.updatePhone(formattedPhone, password);
            phoneUpdated = true;
        }

        if (emailUpdated || phoneUpdated) {
            // Update the email or phone number in the user profile
            try {
                await updateUser({
                    userId,
                    values: { phoneNumber, email },
                    client: client,
                });
            } catch (dbError) {
                console.error(
                    "Data inconsistency: Appwrite account updated, but failed to update user document in database.",
                    dbError,
                );
                return {
                    success: false,
                    status: 500,
                    message:
                        "Appwrite account updated, but failed to update user document in database. Please contact support.",
                    action: "update-account-info",
                };
            }
        }

        return {
            success: true,
            status: 204,
            message: "Account information updated successfully.",
            action: "update-account-info",
        };
    } catch (error) {
        console.error("Error updating account info:", error);
        return {
            success: false,
            status: 500,
            message: error.message || "Failed to update account information.",
            action: "update-account-info",
        };
    }
}

export async function updatePassword({ values, client }) {
    if (!client || !client.account) {
        return {
            success: false,
            status: 400,
            message:
                "Missing or invalid Appwrite client provided to updatePassword.",
            action: "update-password",
        };
    }
    const { currentPassword, newPassword } = values;

    try {
        // Get authenticated account from server session
        const { account } = client;

        await account.updatePassword(newPassword, currentPassword);
        return {
            success: true,
            status: 204,
            message: "Password updated successfully.",
            action: "update-password",
        };
    } catch (error) {
        console.error("Error updating password:", error);
        return {
            success: false,
            status: 500,
            message: error.message || "Failed to update password.",
            action: "update-password",
        };
    }
}

/**
 * Send a 6-digit password recovery OTP to the user's email address.
 *
 * @param {object} params
 * @param {object} params.values - Form values containing `email`
 * @param {object} params.client - Appwrite session client
 * @returns {Promise<{success: boolean, status: number, userId?: string, message: string, action: string}>}
 */
export async function resetPassword({ values, client }) {
    if (!client || !client.account) {
        return {
            success: false,
            status: 400,
            message:
                "Missing or invalid Appwrite client provided to resetPassword.",
            action: "password-reset",
        };
    }
    const { email } = values;

    try {
        // Get authenticated account from server session
        const { account } = client;

        const token = await account.createRecoveryOTP(email);
        return {
            success: true,
            status: 200,
            userId: token.userId,
            message:
                "Password reset code sent. Enter the 6-digit code from your email.",
            action: "password-reset",
        };
    } catch (error) {
        console.error("Error sending password reset code:", error);
        return {
            success: false,
            status: 500,
            message: error.message || "Failed to send password reset code.",
            action: "password-reset",
        };
    }
}
export async function updateUserPrefs({ values, client }) {
    if (!client || !client.account) {
        return {
            success: false,
            status: 400,
            message:
                "Missing or invalid Appwrite client provided to updateUserPrefs.",
            action: "update-user-prefs",
        };
    }
    try {
        // Validate allowed keys
        const allowedKeys = [
            "startingPage",
            "themePreference",
            "statsPrivacy",
            "defaultAvailability",
            "onboardingTours",
        ];
        const keys = Object.keys(values);
        const isValid = keys.every((key) => allowedKeys.includes(key));

        if (!isValid) {
            return {
                success: false,
                status: 400,
                message: "Invalid preference key provided.",
                action: "update-user-prefs",
            };
        }

        // Validate values
        if (Object.prototype.hasOwnProperty.call(values, "themePreference")) {
            const validThemes = ["light", "dark", "auto"];
            if (
                !validThemes.includes(values.themePreference) ||
                values.themePreference === ""
            ) {
                return {
                    success: false,
                    status: 400,
                    message: "Invalid theme preference.",
                    action: "update-user-prefs",
                };
            }
        }

        if (Object.prototype.hasOwnProperty.call(values, "statsPrivacy")) {
            const validPrivacy = ["public", "private"];
            if (!validPrivacy.includes(values.statsPrivacy)) {
                return {
                    success: false,
                    status: 400,
                    message: "Invalid stats privacy preference.",
                    action: "update-user-prefs",
                };
            }
        }

        if (
            Object.prototype.hasOwnProperty.call(values, "defaultAvailability")
        ) {
            if (typeof values.defaultAvailability !== "string") {
                return {
                    success: false,
                    status: 400,
                    message: "Invalid default availability preference.",
                    action: "update-user-prefs",
                };
            }
        }

        if (Object.prototype.hasOwnProperty.call(values, "startingPage")) {
            // Simplified validation: must be a string and start with /
            if (
                typeof values.startingPage !== "string" ||
                !values.startingPage.startsWith("/") ||
                values.startingPage === ""
            ) {
                return {
                    success: false,
                    status: 400,
                    message: "Invalid starting page.",
                    action: "update-user-prefs",
                };
            }
        }

        if (Object.prototype.hasOwnProperty.call(values, "onboardingTours")) {
            if (typeof values.onboardingTours === "string") {
                try {
                    values.onboardingTours = JSON.parse(values.onboardingTours);
                } catch (_e) {
                    return {
                        success: false,
                        status: 400,
                        message: "Invalid onboarding tours preference format.",
                        action: "update-user-prefs",
                    };
                }
            }
            if (
                typeof values.onboardingTours !== "object" ||
                values.onboardingTours === null ||
                Array.isArray(values.onboardingTours)
            ) {
                return {
                    success: false,
                    status: 400,
                    message: "Onboarding tours preference must be an object.",
                    action: "update-user-prefs",
                };
            }
        }

        const { account } = client;
        const user = await account.get();
        const updatedPrefs = { ...(user.prefs || {}), ...(values || {}) };

        await account.updatePrefs({ prefs: updatedPrefs });

        return {
            success: true,
            status: 204,
            message: "Preferences updated successfully.",
            action: "update-user-prefs",
        };
    } catch (error) {
        console.error("Error updating user prefs:", error);
        return {
            success: false,
            status: 500,
            message: error.message || "Failed to update preferences.",
            action: "update-user-prefs",
        };
    }
}

export async function createTemporaryPlayer({
    values,
    teamId,
    eventId,
    client,
}) {
    try {
        // Check first and last name for inappropriate language
        if (values.firstName && (await hasBadWords(values.firstName))) {
            return {
                success: false,
                status: 400,
                message:
                    "First name contains inappropriate language. Please use a different name.",
            };
        }

        if (values.lastName && (await hasBadWords(values.lastName))) {
            return {
                success: false,
                status: 400,
                message:
                    "Last name contains inappropriate language. Please use a different name.",
            };
        }

        const _userId = ID.unique();

        const docPermissions = teamId
            ? [
                  Permission.read(Role.any()),
                  // Minimum permissions for a temporary player, allows scorekeeper and manager roles to edit
                  Permission.update(Role.team(teamId, "scorekeeper")),
                  Permission.delete(Role.team(teamId, "scorekeeper")),
              ]
            : [];

        // Destructure values to remove internal fields that aren't in the Appwrite schema
        const { eventId: _eventId, teamId: _teamId, ...playerData } = values;

        const player = await createDocument(
            "users",
            _userId,
            {
                ...playerData,
                isTemporary: true,
                createdForEvent: eventId,
                teamId,
                userId: _userId,
                preferredPositions: [],
                dislikedPositions: [],
            },
            docPermissions,
            client,
        );

        return { response: { player }, status: 201, success: true };
    } catch (error) {
        console.error("Error creating temporary player:", error);
        throw error;
    }
}
