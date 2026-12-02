import Discovr
import Foundation

private func sample(client: DiscovrClient) async throws {
    // docs:start
    async let homePageData = client.getPage(pageId: homePageId)
    async let playback = client.getPlaybackItems()

    let pageData = try await homePageData
    let continueWatching = try await playback.items

    // Each item is either `.inProgress` (show a progress bar) or `.upNext`
    // (show a "Next Episode" / "Next Season" badge based on `item.reason`).
    for item in continueWatching {
        if item.status == .upNext {
            print("Up next: \(item.title) S\(item.season ?? 0)E\(item.episode ?? 0) (\(item.reason ?? ""))")
        } else {
            print("Resume: \(item.title) (\(item.progress ?? 0)%)")
        }
    }

    // Render hero, Continue Watching, then rows
    print(pageData.hero.count, continueWatching.count)
    // docs:end
}
