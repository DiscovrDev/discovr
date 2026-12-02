import Discovr

private func sample(client: DiscovrClient, skipPicker: Bool) async {
    // docs:start
    // Update "remember profile" from a Settings toggle without recreating the client
    await client.setRememberProfile(skipPicker)

    // Returning to "Who's watching?" after hours in the background (without signing out)
    if await !client.rememberProfile {
        await client.clearProfile()
    }
    // docs:end
}
