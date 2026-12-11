import api.discovr.*
import api.discovr.auth.*
import api.discovr.models.*
import kotlinx.coroutines.*
import api.discovr.DiscovrClient

private suspend fun sample() {
    // docs:start
    // Good: reverse-DNS custom scheme for Android/iOS apps
    val nativeRedirectUri = "com.example.app://auth/callback"

    // Good: HTTPS App Link / Universal Link
    val redirectUri = "https://myapp.com/auth/callback"

    // Good: local loopback development (use `adb reverse tcp:8000 tcp:8000` on Android emulator —
    // 10.0.2.2 is not a loopback address and is rejected by Discovr)
    val devRedirectUri = "http://127.0.0.1:8000/auth/callback"

    // Bad: HTTP production
    // val badRedirectUri = "http://myapp.com/auth/callback" // ❌ Don't do this
    // docs:end
}
