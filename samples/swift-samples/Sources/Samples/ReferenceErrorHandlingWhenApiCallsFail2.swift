// docs:start
import Discovr
// docs:end
import Foundation

// docs:start
@MainActor
func handleAPICallErrors() async {
    let client = await DiscovrClient(clientId: "your-client-id")

    do {
        let page = try await client.createPage()
        // Use page normally
        print(page.id)
    } catch AuthError.cursorExpired {
        // A pagination token is no longer usable, typically because the
        // recommendations turned over. The page id is still good: reload the
        // page (getPage + getRows, no token) and replace what you're showing.
        restartPagination()
    } catch AuthError.rateLimited(let retryInSeconds) {
        print("Too many requests. Try again in \(retryInSeconds)s.")
    } catch let error as RequestLoopError {
        // Blocked locally by the SDK loop guard — fix the caller loop; don't auto-retry.
        print("Request loop detected. Pausing for \(error.retryInSeconds)s.")
    } catch AuthError.profileNotFound, AuthError.noProfileSelected {
        // Active profile was deleted or none is selected — send the user to the profile picker.
        navigate("/profiles")
    } catch AuthError.notSignedIn, AuthError.tokenInvalid {
        // The user is signed out (or their credential was revoked).
        showSignInUI()
    } catch let error as AuthError {
        // Any other typed SDK error
        print("Request failed: \(error)")
    } catch ErrorResponse.error(401, _, _, _) {
        // The user is signed out.
        showSignInUI()
    } catch ErrorResponse.error(403, _, _, _) {
        print("Internal error. Please report this if it keeps happening.")
    } catch {
        print("Network error. Check your connection and retry.")
    }
}
// docs:end
