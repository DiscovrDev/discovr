// docs:start
import Discovr

func findActiveSkipSegment(in segments: [SkipSegment], at positionMs: Int) -> SkipSegment? {
    segments.first { seg in
        positionMs >= seg.startMs && (seg.endMs == nil || positionMs < seg.endMs!)
    }
}

func handleSkipAction(
    _ segment: SkipSegment,
    seekToMs: (Int) -> Void,
    playNextEpisode: () -> Void
) {
    if let endMs = segment.endMs {
        seekToMs(endMs)
    } else {
        // Open-ended credits: advance to the next episode or close playback.
        playNextEpisode()
    }
}
// docs:end
