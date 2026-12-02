import { DiscovrClient } from "discovr";

export async function sample(client: DiscovrClient) {
	// docs:start
	const [homePageData, continueWatching] = await Promise.all([
		client.getPage(homePageId),
		client.getPlaybackItems().then((playback) => playback.items),
	]);

	// Each item is either `in_progress` (show a progress bar) or `up_next`
	// (show a "Next Episode" / "Next Season" badge based on `item.reason`).
	for (const item of continueWatching) {
		if (item.status === "up_next") {
			console.log(`Up next: ${item.title} S${item.season}E${item.episode} (${item.reason})`);
		} else {
			console.log(`Resume: ${item.title} (${item.progress ?? 0}%)`);
		}
	}

	// In your UI:
	// 1. Render hero from homePageData.hero
	// 2. Render continueWatching row
	// 3. Render homePageData.rows below
	// docs:end
}
