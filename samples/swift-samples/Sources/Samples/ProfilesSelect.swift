import Discovr

private func sample(client: DiscovrClient) async throws {
    // docs:start
    let result = try await client.getProfiles()
    // e.g. profiles named "Alice" and "Bob"
    guard let active = result.profiles.first else {
        // New accounts can have zero profiles — show your create-profile UI first.
        return
    }

    try await client.selectProfile(profileId: active.id)
    // Profile active — you can start fetching
    // docs:end
}
