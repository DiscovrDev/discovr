import api.discovr.*
import api.discovr.auth.*
import api.discovr.auth.RateLimitedError
import api.discovr.models.*
import kotlinx.coroutines.*
// docs:start
import api.discovr.DiscovrException
// docs:end

private suspend fun sample(client: DiscovrClient) {
    // docs:start
    try {
        val page = client.createPage()
        println(page.id)
    } catch (_: CursorExpiredError) {
        restartPagination()
    } catch (e: RateLimitedError) {
        println("Too many requests. Try again in ${e.retryInSeconds}s.")
    } catch (e: RequestLoopError) {
        // Blocked locally by the SDK loop guard — fix the caller loop; don't auto-retry.
        println("Request loop detected. Pausing for ${e.retryInSeconds}s.")
    } catch (_: ProfileNotFoundError) {
        navigate("/profiles")
    } catch (_: NoProfileSelectedError) {
        navigate("/profiles")
    } catch (_: NotSignedInError) {
        showSignInUI()
    } catch (_: TokenInvalidError) {
        showSignInUI()
    } catch (e: DiscovrError) {
        // Any other typed SDK error
        println("Request failed: ${e.message}")
    } catch (e: DiscovrException) {
        when (e.statusCode) {
            401 -> showSignInUI()
            403 -> println("Internal error. Please report this if it keeps happening.")
            else -> println("Something went wrong. Try again.")
        }
    } catch (e: Exception) {
        println("Network error. Check your connection and retry.")
    }
    // docs:end
}
