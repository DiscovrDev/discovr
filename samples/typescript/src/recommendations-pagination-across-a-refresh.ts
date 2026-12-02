import { CursorExpiredError, DiscovrClient } from "discovr";

export async function sample(client: DiscovrClient, pageId: string) {
	// docs:start
	try {
		return await client.getRows(pageId, { nextPageToken: token });
	} catch (err) {
		if (err instanceof CursorExpiredError) {
			// The recommendations turned over, so this token is done. Flag the
			// page stale and offer a refresh control rather than swapping rows
			// mid-scroll; when the user triggers it, reload with getPage + getRows.
			markRecommendationsStale();
			return null;
		}
		throw err;
	}
	// docs:end
}
