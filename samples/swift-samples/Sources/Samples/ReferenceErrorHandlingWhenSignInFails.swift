// docs:start
import Discovr
// docs:end
import Foundation

// docs:start
func handleSignInErrors(client: DiscovrClient) async {
    do {
        let result = try await client.signInWithDeviceCode()
        // Render result.qrCode, result.userCode, and result.verificationUrl, then wait for completion:
        try await result.completion()
        // Signed in — continue to getProfiles() and selectProfile()
    } catch AuthError.clientNotFound {
        print("Invalid client ID. Check your app configuration.")
    } catch AuthError.accessNotGranted {
        print("This account isn't active yet. Try another account.")
    } catch AuthError.legalAcceptanceRequired {
        print("Please accept the latest Terms on discovr.media, then try again.")
    } catch AuthError.deviceCodeDenied {
        print("Sign-in was declined on the other device.")
    } catch AuthError.deviceCodeExpired {
        print("The code expired — request a new one.")
    } catch AuthError.rateLimited(let retryInSeconds) {
        print("Too many attempts. Try again in \(retryInSeconds)s.")
    } catch AuthError.cancelled {
        // Stopped by the user or cancel() — stay quiet
    } catch let error as AuthError {
        print("Sign-in failed: \(error)")
    } catch {
        print("Network error: \(error)")
    }
}
// docs:end
