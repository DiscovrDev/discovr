// docs:start
import Discovr
// docs:end

// docs:start
func loadEpisodeSegments(
    client: DiscovrClient,
    tvId: String,
    season: Int,
    episode: Int,
    durationMs: Int? = nil
) async throws -> [SkipSegment] {
    let response = try await client.getMediaSegments(
        mediaId: tvId,
        season: season,
        episode: episode,
        durationMs: durationMs
    )
    return response.segments
}

func loadMovieSegments(
    client: DiscovrClient,
    movieId: String,
    durationMs: Int? = nil
) async throws -> [SkipSegment] {
    let response = try await client.getMediaSegments(
        mediaId: movieId,
        durationMs: durationMs
    )
    return response.segments
}
// docs:end
