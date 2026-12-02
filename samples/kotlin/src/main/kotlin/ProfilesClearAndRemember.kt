import api.discovr.DiscovrClient

private suspend fun sample(client: DiscovrClient, skipPicker: Boolean) {
    // docs:start
    // Update "remember profile" from a Settings toggle without recreating the client
    client.setRememberProfile(skipPicker)

    // Returning to "Who's watching?" after hours in the background (without signing out)
    if (!client.rememberProfile) {
        client.clearProfile()
    }
    // docs:end
}
