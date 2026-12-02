import api.discovr.*
import api.discovr.auth.*
import api.discovr.models.*
import kotlinx.coroutines.*
// docs:start
import api.discovr.models.PlaybackStatus
import api.discovr.models.Rating
import api.discovr.models.TitleState
// docs:end

// docs:start
data class PrimaryCta(val label: String, val progress: Double? = null)

fun primaryCta(state: TitleState): PrimaryCta {
    val p = state.playback ?: return PrimaryCta(label = "Play")
    return when (p.status) {
        PlaybackStatus.up_next -> {
            val label = if (p.season != null && p.episode != null) {
                "Play S${p.season}, E${p.episode}"
            } else {
                "Next Episode"
            }
            PrimaryCta(label = label)
        }
        PlaybackStatus.in_progress -> PrimaryCta(label = "Resume", progress = p.progress)
    }
}

fun liked(state: TitleState): Boolean = state.rating == Rating.liked
// docs:end
