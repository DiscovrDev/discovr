// docs:start
import {
	AccessNotGrantedError,
	AuthCancelledError,
	ClientNotFoundError,
	DeviceCodeDeniedError,
	DeviceCodeExpiredError,
	DiscovrError,
	LegalAcceptanceRequiredError,
	RateLimitedError,
} from "discovr";
// docs:end
import type { DiscovrClient } from "discovr";

export async function sample(client: DiscovrClient) {
	// docs:start
	try {
		const result = await client.signInWithDeviceCode();
		// Render result.qrCode, result.userCode, and result.verificationUrl, then wait for completion:
		await result.completion;
		// Signed in — continue to getProfiles() and selectProfile()
	} catch (err) {
		if (err instanceof ClientNotFoundError) {
			// clientID is not registered — check your configuration
			console.log("Invalid client ID. Check your app configuration.");
		} else if (err instanceof AccessNotGrantedError) {
			// Account is on the closed-alpha waitlist — don't retry the same code
			console.log("This account isn't active yet. Try another account.");
		} else if (err instanceof LegalAcceptanceRequiredError) {
			console.log("Please accept the latest Terms on discovr.media, then try again.");
		} else if (err instanceof DeviceCodeDeniedError) {
			console.log("Sign-in was declined on the other device.");
		} else if (err instanceof DeviceCodeExpiredError) {
			console.log("The code expired — request a new one.");
		} else if (err instanceof RateLimitedError) {
			console.log(`Too many attempts. Try again in ${err.retryInSeconds}s.`);
		} else if (err instanceof AuthCancelledError) {
			// Stopped by the user or unsubscribe() — stay quiet
		} else if (err instanceof DiscovrError) {
			console.log("Sign-in failed:", err.code, err.message);
		} else {
			console.log("Network error:", (err as Error).message);
		}
	}
	// docs:end
}
