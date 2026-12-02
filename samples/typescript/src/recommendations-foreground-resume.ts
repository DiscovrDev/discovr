import { DiscovrClient } from "discovr";

export async function sample(client: DiscovrClient) {
	// docs:start
	// Call when your app returns to the foreground (or a browser tab wakes up).
	// No-op while the session is still live; renews only after expiry.
	const turnedOver = await client.refreshSession();
	if (turnedOver) {
		markRecommendationsStale();
	}
	// docs:end
}
