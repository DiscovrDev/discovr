// docs:start
import { DiscovrClient } from "discovr";
import type { SkipSegment } from "discovr";
// docs:end

export async function sample() {
	// docs:start
	const client = new DiscovrClient("your-client-id");

	async function loadEpisodeSegments(
		tvId: string,
		season: number,
		episode: number,
		durationMs?: number,
	): Promise<SkipSegment[]> {
		const res = await client.getMediaSegments(tvId, { season, episode, durationMs });
		return res.segments;
	}

	async function loadMovieSegments(movieId: string, durationMs?: number): Promise<SkipSegment[]> {
		const res = await client.getMediaSegments(movieId, { durationMs });
		return res.segments;
	}
	// docs:end
	void loadEpisodeSegments;
	void loadMovieSegments;
}
