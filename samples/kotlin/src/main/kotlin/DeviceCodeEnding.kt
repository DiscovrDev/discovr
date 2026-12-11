import api.discovr.DiscovrClient
import api.discovr.auth.AccessNotGrantedError
import api.discovr.auth.AuthCancelledError
import api.discovr.auth.DeviceCodeDeniedError
import api.discovr.auth.DeviceCodeExpiredError
import api.discovr.auth.LegalAcceptanceRequiredError

private suspend fun sample(client: DiscovrClient) {
    // docs:start
    val result = client.signInWithDeviceCode()

    try {
        // Completes when the flow ends. Returns once the person approves on their phone.
        result.completion.await()
        println("Signed in.")
    } catch (e: DeviceCodeDeniedError) {
        println("They declined on their phone. Say so, and offer a new code.")
    } catch (e: DeviceCodeExpiredError) {
        println("The code ran out. Show a fresh one.")
    } catch (e: AccessNotGrantedError) {
        // Account scanned on the phone isn't admitted to the alpha yet — offer "Try another account / Get a new code".
        println("This account is on the waitlist. Offer a new code to try another account.")
    } catch (e: LegalAcceptanceRequiredError) {
        println("Ask them to accept the latest Terms on discovr.media, then get a new code.")
    } catch (e: AuthCancelledError) {
        println("You stopped the flow with cancel(). Nothing to show.")
    }
    // docs:end
}
