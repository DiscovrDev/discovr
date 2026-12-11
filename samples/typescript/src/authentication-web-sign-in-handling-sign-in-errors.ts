// docs:start
import {
	AccessNotGrantedError,
	AuthCancelledError,
	DiscovrClient,
	LegalAcceptanceRequiredError,
} from "discovr";
// docs:end

export async function sample(client: DiscovrClient) {
	// docs:start
	try {
		await client.signInWithPopup();
	} catch (err) {
		if (err instanceof AuthCancelledError) {
			// They closed the window or pressed Cancel. Usually best answered with silence.
			console.log("User cancelled sign-in");
		} else if (err instanceof AccessNotGrantedError) {
			// Account is still on the closed-alpha waitlist — let them try another account.
			console.log("This account isn't in the alpha yet. Try another account.");
		} else if (err instanceof LegalAcceptanceRequiredError) {
			console.log("Please accept the latest Terms on discovr.media, then try again.");
		} else if (err instanceof Error && err.message.startsWith("Failed to open popup")) {
			console.log("Popup blocked. Allow popups for this site and retry.");
		} else {
			console.log("Sign-in failed:", err);
			// Show user: "Sign-in failed. Try again."
		}
	}
	// docs:end
}
