import {
	AuthTimeoutError,
	CursorExpiredError,
	DiscovrClient,
	DiscovrError,
	NoProfileSelectedError,
	NotSignedInError,
	ProfileNotFoundError,
	RateLimitedError,
	RequestLoopError,
	TokenInvalidError,
} from "discovr";

export async function sample(client: DiscovrClient) {
	// docs:start
	// Ordinary HTTP failures carry the response. Narrow it before reading the status.
	function httpStatus(err: unknown): number | undefined {
		const res = (err as { response?: { status?: number } }).response;
		return typeof res?.status === "number" ? res.status : undefined;
	}

	try {
		const page = await client.createPage();
		// Use page normally
		console.log(page.id);
	} catch (err) {
		if (err instanceof CursorExpiredError) {
			// A pagination token is no longer usable, typically because the
			// recommendations turned over. The page id is still good: reload the
			// page (getPage + getRows, no token) and replace what you're showing.
			await restartPagination();
			return;
		}
		if (err instanceof RateLimitedError) {
			console.log(`Too many requests. Try again in ${err.retryInSeconds}s.`);
			return;
		}
		if (err instanceof RequestLoopError) {
			// Blocked locally by the SDK loop guard — fix the caller loop; don't auto-retry.
			console.log(`Request loop detected. Pausing for ${err.retryInSeconds}s.`);
			return;
		}
		if (err instanceof ProfileNotFoundError || err instanceof NoProfileSelectedError) {
			// Active profile was deleted or none is selected — send the user to the profile picker.
			navigate("/profiles");
			return;
		}
		if (err instanceof NotSignedInError || err instanceof TokenInvalidError) {
			// The user is signed out (or their credential was revoked).
			await showSignInUI();
			return;
		}
		if (err instanceof AuthTimeoutError) {
			console.log("Request timed out. Check your connection and retry.");
			return;
		}
		if (err instanceof DiscovrError) {
			// Any other typed SDK error
			console.log("Request failed:", err.code, err.message);
			return;
		}
		switch (httpStatus(err)) {
			case 401:
				// The user is signed out.
				await showSignInUI();
				break;
			case 403:
				console.log("Internal error. Please report this if it keeps happening.");
				break;
			case undefined:
				// Never reached Discovr.
				console.log("Network error. Check your connection and retry.");
				break;
			default:
				console.log("Something went wrong. Try again.");
		}
	}
	// docs:end
}
