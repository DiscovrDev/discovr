import api.discovr.*
import api.discovr.auth.*
import api.discovr.models.*
import kotlinx.coroutines.*
// docs:start
import api.discovr.DiscovrClient
import api.discovr.auth.AccessNotGrantedError
import api.discovr.auth.AuthCancelledError
import api.discovr.auth.ClientNotFoundError
import api.discovr.auth.DeviceCodeDeniedError
import api.discovr.auth.DeviceCodeExpiredError
import api.discovr.auth.DiscovrError
import api.discovr.auth.LegalAcceptanceRequiredError
import api.discovr.auth.RateLimitedError
// docs:end

// docs:start
suspend fun handleSignInErrors(client: DiscovrClient) {
    try {
        val result = client.signInWithDeviceCode()
        // Render result.qrCode, result.userCode, and result.verificationUrl, then wait for completion:
        result.completion.await()
        // Signed in — continue to getProfiles() and selectProfile()
    } catch (e: ClientNotFoundError) {
        // clientID is not registered — check your configuration
        println("Invalid client ID. Check your app configuration.")
    } catch (e: AccessNotGrantedError) {
        // Account is on the closed-alpha waitlist — don't retry the same code
        println("This account isn't active yet. Try another account.")
    } catch (e: LegalAcceptanceRequiredError) {
        println("Please accept the latest Terms on discovr.media, then try again.")
    } catch (e: DeviceCodeDeniedError) {
        println("Sign-in was declined on the other device.")
    } catch (e: DeviceCodeExpiredError) {
        println("The code expired — request a new one.")
    } catch (e: RateLimitedError) {
        println("Too many attempts. Try again in ${e.retryInSeconds}s.")
    } catch (_: AuthCancelledError) {
        // Stopped by the user or cancel() — stay quiet
    } catch (e: DiscovrError) {
        println("Sign-in failed: ${e.message}")
    }
}
// docs:end
