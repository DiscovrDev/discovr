// docs:start
import type { SkipSegment } from "discovr";

function findActiveSkipSegment(segments: SkipSegment[], positionMs: number): SkipSegment | null {
	return (
		segments.find(
			(seg) => positionMs >= seg.startMs && (seg.endMs === null || positionMs < seg.endMs),
		) ?? null
	);
}

function handleSkipAction(
	segment: SkipSegment,
	player: { seekToMs: (ms: number) => void; playNextEpisode: () => void },
) {
	if (segment.endMs !== null) {
		player.seekToMs(segment.endMs);
	} else {
		// Open-ended credits: advance to the next episode or close playback.
		player.playNextEpisode();
	}
}
// docs:end

export function sample() {
	void findActiveSkipSegment;
	void handleSkipAction;
}
