import api.discovr.DiscovrClient

private suspend fun sample(client: DiscovrClient) {
    // docs:start
    // Call when your Activity or TV app returns to the foreground.
    // No-op while the session is still live; renews only after expiry.
    if (client.refreshSession()) {
        markRecommendationsStale()
    }
    // docs:end
}
