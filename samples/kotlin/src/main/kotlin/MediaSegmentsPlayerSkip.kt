import api.discovr.*
import api.discovr.models.*
// docs:start
import api.discovr.models.SkipSegment
// docs:end

// docs:start
fun findActiveSkipSegment(segments: List<SkipSegment>, positionMs: Int): SkipSegment? =
    segments.firstOrNull { seg ->
        val endMs = seg.endMs
        positionMs >= seg.startMs && (endMs == null || positionMs < endMs)
    }

fun handleSkipAction(
    segment: SkipSegment,
    seekToMs: (Int) -> Unit,
    playNextEpisode: () -> Unit,
) {
    val endMs = segment.endMs
    if (endMs != null) {
        seekToMs(endMs)
    } else {
        // Open-ended credits: advance to the next episode or close playback.
        playNextEpisode()
    }
}
// docs:end
