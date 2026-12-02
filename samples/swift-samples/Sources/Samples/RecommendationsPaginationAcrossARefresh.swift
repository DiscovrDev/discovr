import Discovr
import Foundation

private func sample(client: DiscovrClient, pageId: String) async throws {
    // docs:start
    do {
        _ = try await client.getRows(pageId: pageId, nextPageToken: token)
    } catch AuthError.cursorExpired {
        // The recommendations turned over, so this token is done. Flag the
        // page stale and offer a refresh control rather than swapping rows
        // mid-scroll; when the user triggers it, reload with getPage + getRows.
        markRecommendationsStale()
    }
    // docs:end
}
