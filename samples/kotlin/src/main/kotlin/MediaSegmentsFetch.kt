import api.discovr.*
import api.discovr.auth.*
import api.discovr.models.*
import kotlinx.coroutines.*
// docs:start
import api.discovr.DiscovrClient
import api.discovr.models.SkipSegment
// docs:end

// docs:start
suspend fun loadEpisodeSegments(
    client: DiscovrClient,
    tvId: String,
    season: Int,
    episode: Int,
    durationMs: Int? = null,
): List<SkipSegment> =
    client.getMediaSegments(
        mediaId = tvId,
        season = season,
        episode = episode,
        durationMs = durationMs,
    ).segments

suspend fun loadMovieSegments(
    client: DiscovrClient,
    movieId: String,
    durationMs: Int? = null,
): List<SkipSegment> =
    client.getMediaSegments(mediaId = movieId, durationMs = durationMs).segments
// docs:end
