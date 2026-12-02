import api.discovr.*
import api.discovr.auth.*
import api.discovr.models.*
import kotlinx.coroutines.*

private suspend fun sample() {
    // docs:start
    val homePageData = client.getPage(homePageId)
    val continueWatching = client.getPlaybackItems().items

    // Each item is either `in_progress` (show a progress bar) or `up_next`
    // (show a "Next Episode" / "Next Season" badge based on `item.reason`).
    for (item in continueWatching) {
        if (item.status == PlaybackStatus.up_next) {
            println("Up next: ${item.title} S${item.season}E${item.episode} (${item.reason})")
        } else {
            println("Resume: ${item.title} (${item.progress ?: 0.0}%)")
        }
    }

    // Render hero, then Continue Watching row, then recommendation rows
    // docs:end
}
