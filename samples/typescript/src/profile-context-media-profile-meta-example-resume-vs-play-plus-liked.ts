// docs:start
import type { TitleState } from "discovr";
// docs:end

// docs:start
function primaryCta(state: TitleState): { label: string; progress?: number } {
	const playback = state.playback;
	if (!playback) return { label: "Play" };

	if (playback.status === "up_next") {
		const label =
			playback.season && playback.episode
				? `Play S${playback.season}, E${playback.episode}`
				: "Next Episode";
		return { label };
	}

	return { label: "Resume", progress: playback.progress };
}

function liked(state: TitleState): boolean {
	return state.rating === "liked";
}
// docs:end
