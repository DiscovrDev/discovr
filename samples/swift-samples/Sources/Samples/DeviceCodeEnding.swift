import Discovr

private func sample(client: DiscovrClient) async throws {
    // docs:start
    let result = try await client.signInWithDeviceCode()

    do {
        // Returns once the person approves on their phone.
        try await result.completion()
        print("Signed in.")
    } catch AuthError.deviceCodeDenied {
        print("They declined on their phone. Say so, and offer a new code.")
    } catch AuthError.deviceCodeExpired {
        print("The code ran out. Show a fresh one.")
    } catch AuthError.accessNotGranted {
        // Account scanned on the phone isn't admitted to the alpha yet — offer "Try another account / Get a new code".
        print("This account is on the waitlist. Offer a new code to try another account.")
    } catch AuthError.legalAcceptanceRequired {
        print("Ask them to accept the latest Terms on discovr.media, then get a new code.")
    } catch AuthError.cancelled {
        print("You stopped the flow with cancel(). Nothing to show.")
    }
    // docs:end
}
