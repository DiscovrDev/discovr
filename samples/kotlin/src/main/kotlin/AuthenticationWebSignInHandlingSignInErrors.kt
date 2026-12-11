import api.discovr.*
import api.discovr.auth.*
import api.discovr.models.*
import kotlinx.coroutines.*

// docs:start
suspend fun completeWebSignIn(client: DiscovrClient, uri: String) {
    try {
        if (client.handleRedirectUri(uri)) {
            println("Sign-in successful")
        } else {
            // Either this link wasn't a Discovr callback or the state didn't match — ignore it safely.
            println("That link was not a matching sign-in return.")
        }
    } catch (e: AuthCancelledError) {
        // They closed the browser or pressed Cancel. Usually best answered with silence.
        println("User cancelled sign-in")
    } catch (e: AccessNotGrantedError) {
        // Account is still on the closed-alpha waitlist — let them try another account.
        println("This account isn't in the alpha yet. Try another account.")
    } catch (e: LegalAcceptanceRequiredError) {
        println("Please accept the latest Terms on discovr.media, then try again.")
    } catch (e: DiscovrError) {
        println("Sign-in failed: ${e.message}")
    }
}
// docs:end
