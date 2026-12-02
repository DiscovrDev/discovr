import Discovr

private func sample(client: DiscovrClient) async throws {
    // docs:start
    // Call when scenePhase becomes .active.
    // No-op while the session is still live; renews only after expiry.
    if try await client.refreshSession() {
        markRecommendationsStale()
    }
    // docs:end
}
