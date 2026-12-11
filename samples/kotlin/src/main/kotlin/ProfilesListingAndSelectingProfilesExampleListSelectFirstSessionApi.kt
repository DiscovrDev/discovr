import api.discovr.*
import api.discovr.auth.*
import api.discovr.models.*
import kotlinx.coroutines.*
import api.discovr.DiscovrClient

private suspend fun sample(client: DiscovrClient) {
    // docs:start
    val profiles = client.getProfiles().profiles
    val chosen = profiles.firstOrNull() ?: run {
        // Send the user to your "Create profile" flow first
        navigate("/profiles/new")
        return
    } // replace with user's selection

    client.selectProfile(chosen.id)

    if (!client.hasActiveProfile) error("No profile selected yet")
    val page = client.createPage()
    println(page.id)
    // docs:end
}
