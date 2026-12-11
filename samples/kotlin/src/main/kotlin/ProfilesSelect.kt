import api.discovr.DiscovrClient

private suspend fun sample(client: DiscovrClient) {
    // docs:start
    val result = client.getProfiles()
    // e.g. profiles named "Alice" and "Bob"
    val active = result.profiles.firstOrNull() ?: return // New accounts can have zero profiles

    client.selectProfile(active.id)
    // Profile active — you can start fetching
    // docs:end
}
