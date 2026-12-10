import { appwriteClientContext } from "@/contexts/router";

export async function action({ context }) {
    try {
        const sessionClient = context.get(appwriteClientContext);
        if (!sessionClient) {
            return { success: false, error: "Unauthorized", status: 401 };
        }
        const { account } = sessionClient;

        const token = await account.createEmailVerificationOTP();

        return { success: true, phrase: token?.phrase ?? null };
    } catch (error) {
        console.error("Resend verification error:", error);
        return { success: false, error: error.message, status: 500 };
    }
}
