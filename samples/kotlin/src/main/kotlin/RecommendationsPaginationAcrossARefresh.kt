import api.discovr.*
import api.discovr.auth.*
import api.discovr.models.*
import kotlinx.coroutines.*
import api.discovr.DiscovrClient

private suspend fun sample(client: DiscovrClient, pageId: String) {
    // docs:start
    try {
        client.getRows(pageId, nextPageToken = token)
    } catch (_: CursorExpiredError) {
        // The recommendations turned over, so this token is done. Flag the
        // page stale and offer a refresh control rather than swapping rows
        // mid-scroll; when the user triggers it, reload with getPage + getRows.
        markRecommendationsStale()
    }
    // docs:end
}
