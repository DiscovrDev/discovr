@testable import Discovr
import XCTest
#if canImport(CryptoKit)
import CryptoKit
#endif

/// Tests for `_DiscovrAuth`'s web-auth CSRF `state` handling: nonce
/// generation and the extracted, pure `parseWebAuthCallback` — logic that
/// used to live inline in the `ASWebAuthenticationSession` completion
/// closure, untestable there without a live interactive session. This exact
/// bug (state never sent/validated) had zero coverage before.
final class DiscovrAuthTest: XCTestCase {
    private func auth() -> _DiscovrAuth {
        _DiscovrAuth(clientID: "test-client-id")
    }

    // MARK: - deviceCodePath

    func testDeviceCodePathAsksForTheServerDefaultUnlessASizeIsGiven() {
        XCTAssertEqual(_DiscovrAuth.deviceCodePath(qrSize: nil), "/auth/device-codes")
    }

    func testDeviceCodePathPassesASizeThroughClampedToWhatTheServerAccepts() {
        XCTAssertEqual(_DiscovrAuth.deviceCodePath(qrSize: 700), "/auth/device-codes?size=700")
        XCTAssertEqual(_DiscovrAuth.deviceCodePath(qrSize: 50), "/auth/device-codes?size=100")
        XCTAssertEqual(_DiscovrAuth.deviceCodePath(qrSize: 5000), "/auth/device-codes?size=1000")
    }

    // MARK: - device-code polling: what each answer tells the loop to do

    func testAPollAnswerWithACredentialSignsIn() {
        let step = _DiscovrAuth.devicePollStep(
            body: ["refreshToken": "rt_new", "publicId": "p", "expiresAt": 9], currentInterval: 5)
        XCTAssertEqual(step, .signedIn("rt_new"))
    }

    func testAPendingAnswerAdoptsTheServersLatestInterval() {
        // The server slows a code down as it ages; the loop must follow, not keep its first pace.
        let step = _DiscovrAuth.devicePollStep(body: ["status": "pending", "interval": 10], currentInterval: 5)
        XCTAssertEqual(step, .wait(interval: 10, wait: 10))
    }

    func testAPendingAnswerWithNoIntervalKeepsTheCurrentPace() {
        let step = _DiscovrAuth.devicePollStep(body: ["status": "pending"], currentInterval: 5)
        XCTAssertEqual(step, .wait(interval: 5, wait: 5))
    }

    func testADeclinedExpiredUsedWaitlistedOrLegalBlockedCodeEndsTheFlowWithItsTypedError() {
        for err in [
            AuthError.deviceCodeDenied,
            .deviceCodeExpired,
            .deviceCodeConsumed,
            .accessNotGranted,
            .legalAcceptanceRequired,
        ] {
            XCTAssertEqual(_DiscovrAuth.devicePollStep(error: err, currentInterval: 5), .ended(err))
        }
    }

    func testARateLimitWaitsOutItsWindowOnceWithoutChangingTheNormalPace() {
        let step = _DiscovrAuth.devicePollStep(error: .rateLimited(retryInSeconds: 30), currentInterval: 5)
        XCTAssertEqual(step, .wait(interval: 5, wait: 30))
    }

    func testARateLimitShorterThanTheIntervalDoesNotSpeedUpPolling() {
        let step = _DiscovrAuth.devicePollStep(error: .rateLimited(retryInSeconds: 2), currentInterval: 10)
        XCTAssertEqual(step, .wait(interval: 10, wait: 10))
    }

    func testAnyOtherFailureIsTransientAndKeepsPolling() {
        let step = _DiscovrAuth.devicePollStep(error: .http(status: 500, message: "x"), currentInterval: 5)
        XCTAssertEqual(step, .wait(interval: 5, wait: 5))
    }

    func testTheServersIntervalIsUsedAndAnAbsentOneFallsBackToASafePace() {
        XCTAssertEqual(_DiscovrAuth.devicePollSeconds(5), 5)
        XCTAssertEqual(_DiscovrAuth.devicePollSeconds(10.0), 10)
        XCTAssertEqual(_DiscovrAuth.devicePollSeconds(nil), 5)
        XCTAssertEqual(_DiscovrAuth.devicePollSeconds(0), 5)
        XCTAssertEqual(_DiscovrAuth.devicePollSeconds(-3), 5)
    }

    // MARK: - generateState

    func testGenerateStateReturns64CharacterHex() {
        let state = auth().generateState()
        XCTAssertEqual(state.count, 64) // 32 random bytes, hex-encoded
        XCTAssertTrue(state.allSatisfy { $0.isHexDigit })
    }

    func testGenerateStateIsNotConstant() {
        let a = auth()
        XCTAssertNotEqual(a.generateState(), a.generateState())
    }

    #if canImport(CryptoKit)
    // MARK: - PKCE

    func testBase64UrlUsesTheUrlSafeAlphabetWithoutPadding() {
        XCTAssertEqual(_DiscovrAuth.base64Url([]), "")
        XCTAssertEqual(_DiscovrAuth.base64Url(Array("f".utf8)), "Zg")
        XCTAssertEqual(_DiscovrAuth.base64Url(Array("foob".utf8)), "Zm9vYg")
        // 0xFB 0xFF is "+/" in standard base64 and "-_" in the URL-safe one.
        XCTAssertEqual(_DiscovrAuth.base64Url([0xFB, 0xFF]), "-_8")
    }

    func testTheChallengeMatchesTheRfc7636AppendixBVector() {
        let digest = SHA256.hash(data: Data("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk".utf8))
        XCTAssertEqual(
            _DiscovrAuth.base64Url(Array(digest)),
            "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"
        )
    }

    func testAPairIsAFortyThreeCharacterVerifierAndItsS256Challenge() {
        let pair = _DiscovrAuth.createPkcePair()

        XCTAssertEqual(pair.verifier.count, 43)
        XCTAssertEqual(pair.challenge.count, 43)
        XCTAssertTrue(pair.verifier.allSatisfy { $0.isLetter || $0.isNumber || $0 == "-" || $0 == "_" })
        XCTAssertEqual(
            pair.challenge,
            _DiscovrAuth.base64Url(Array(SHA256.hash(data: Data(pair.verifier.utf8))))
        )
    }

    func testPairsNeverRepeat() {
        XCTAssertNotEqual(_DiscovrAuth.createPkcePair().verifier, _DiscovrAuth.createPkcePair().verifier)
    }
    #endif

    #if canImport(AuthenticationServices) && !os(tvOS)
    // MARK: - parseWebAuthCallback

    func testParseWebAuthCallbackAcceptsMatchingStateAndReturnsTheCode() {
        let url = URL(string: "myapp://callback?code=the-code&state=xyz")!

        let result = auth().parseWebAuthCallback(url, expectedState: "xyz")

        switch result {
        case .success(let code):
            XCTAssertEqual(code, "the-code")
        case .failure(let error):
            XCTFail("expected success, got \(error)")
        }
    }

    func testParseWebAuthCallbackRejectsStateMismatch() {
        let url = URL(string: "myapp://callback?code=the-code&state=wrong")!

        let result = auth().parseWebAuthCallback(url, expectedState: "xyz")

        guard case .failure(let error) = result, case .http(_, let body) = error else {
            return XCTFail("expected a .http failure")
        }
        XCTAssertEqual(body, "State mismatch — possible CSRF attempt")
    }

    func testParseWebAuthCallbackRejectsMissingState() {
        // A code with no state at all, when one was expected, must not be
        // accepted as a match against expectedState.
        let url = URL(string: "myapp://callback?code=the-code")!

        guard case .failure = auth().parseWebAuthCallback(url, expectedState: "xyz") else {
            return XCTFail("expected failure when state is absent but was expected")
        }
    }

    func testParseWebAuthCallbackChecksStateBeforeReportingAnError() {
        // A return this flow did not start must not be able to make it report anything.
        let url = URL(string: "myapp://callback?error=authorization-cancelled&state=wrong")!

        guard case .failure(let error) = auth().parseWebAuthCallback(url, expectedState: "xyz"),
              case .http(_, let body) = error else {
            return XCTFail("expected a state-mismatch failure")
        }
        XCTAssertEqual(body, "State mismatch — possible CSRF attempt")
    }

    func testParseWebAuthCallbackSurfacesACancelAsATypedError() {
        let url = URL(string: "myapp://callback?error=authorization-cancelled&state=xyz")!

        guard case .failure(let error) = auth().parseWebAuthCallback(url, expectedState: "xyz") else {
            return XCTFail("expected failure")
        }
        XCTAssertEqual(error, .cancelled)
    }

    func testParseWebAuthCallbackMapsOtherServerErrors() {
        let url = URL(string: "myapp://callback?error=client-not-found&state=xyz")!

        guard case .failure(let error) = auth().parseWebAuthCallback(url, expectedState: "xyz") else {
            return XCTFail("expected failure")
        }
        XCTAssertEqual(error, .clientNotFound)
    }

    func testParseWebAuthCallbackMapsAccessNotGranted() {
        let url = URL(string: "myapp://callback?error=access-not-granted&state=xyz")!

        guard case .failure(let error) = auth().parseWebAuthCallback(url, expectedState: "xyz") else {
            return XCTFail("expected failure")
        }
        XCTAssertEqual(error, .accessNotGranted)
    }

    func testWebAuthorizeURLEncodesReservedQueryValueCharacters() {
        let redirect = "myapp://auth/callback?foo=1&bar=a+b"
        let url = _DiscovrAuth.webAuthorizeURL(
            basePath: "https://api.discovr.media",
            clientID: "cid&x=1+2?3",
            redirectUri: redirect,
            state: "state123",
            codeChallenge: "challenge123",
            demoMode: false
        )
        XCTAssertNotNil(url)
        let rawQuery = url?.query ?? ""
        XCTAssertTrue(rawQuery.contains("redirectURL=myapp%3A%2F%2Fauth%2Fcallback%3Ffoo%3D1%26bar%3Da%2Bb"), rawQuery)
        XCTAssertTrue(rawQuery.contains("clientID=cid%26x%3D1%2B2%3F3"), rawQuery)
        let items = URLComponents(url: url!, resolvingAgainstBaseURL: false)?.queryItems
        XCTAssertEqual(items?.first(where: { $0.name == "redirectURL" })?.value, redirect)
        XCTAssertEqual(items?.first(where: { $0.name == "clientID" })?.value, "cid&x=1+2?3")
    }

    func testParseWebAuthCallbackDoesNotBelieveACredentialInTheLink() {
        // The old contract delivered the refresh token here. It never will again.
        let url = URL(string: "myapp://callback?refreshToken=rt_smuggled&state=xyz")!

        guard case .failure(let error) = auth().parseWebAuthCallback(url, expectedState: "xyz"),
              case .http(_, let body) = error else {
            return XCTFail("expected a failure")
        }
        XCTAssertEqual(body, "Missing code")
    }

    #endif

    // MARK: - retryAfterSeconds

    private func response(retryAfter: String?) -> HTTPURLResponse {
        var headers: [String: String] = [:]
        if let retryAfter { headers["Retry-After"] = retryAfter }
        return HTTPURLResponse(
            url: URL(string: "https://api.discovr.media/pages")!,
            statusCode: 429,
            httpVersion: nil,
            headerFields: headers
        )!
    }

    /// `Retry-After` is network-controlled and apps schedule back-offs on it, so
    /// all three SDKs have to agree on what they accept. They previously didn't:
    /// TypeScript took `1e9` as a finite positive value and produced a ~31-year
    /// wait, where Swift and Kotlin fell back to the default.
    func testRetryAfterSecondsUsesAPlainPositiveInteger() {
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: "14")), 14)
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: "  14  ")), 14)
    }

    func testRetryAfterSecondsFallsBackOnAnythingUnusable() {
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: nil)), 60)
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: "")), 60)
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: "soon")), 60)
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: "0")), 60)
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: "-5")), 60)
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: "1e9")), 60)
    }

    func testRetryAfterSecondsClampsAnAbsurdWait() {
        // A limit window is a minute. Anything past a few of them must not become
        // a 63-year timer.
        XCTAssertEqual(
            _DiscovrAuth.retryAfterSeconds(response(retryAfter: "2000000000")),
            _DiscovrAuth.maxRetryAfterSeconds
        )
    }

    func testRetryAfterSecondsReadsTheBodyWhenThereIsNoHeader() {
        let body = Data(#"{"error":"rate-limited","retryAfterSeconds":14}"#.utf8)
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: nil), body: body), 14)
    }

    func testRetryAfterSecondsPrefersTheHeaderOverTheBody() {
        let body = Data(#"{"retryAfterSeconds":99}"#.utf8)
        XCTAssertEqual(_DiscovrAuth.retryAfterSeconds(response(retryAfter: "7"), body: body), 7)
    }

    // MARK: - authError(status:data:)

    private func mapped(_ error: String, status: Int = 400) -> AuthError {
        _DiscovrAuth.authError(status: status, data: Data(#"{"error":"\#(error)"}"#.utf8))
    }

    func testAuthErrorMapsServerCodesToTypedCases() {
        XCTAssertEqual(mapped("client-not-found"), .clientNotFound)
        XCTAssertEqual(mapped("device-code-expired", status: 401), .deviceCodeExpired)
        XCTAssertEqual(mapped("device-code-not-found", status: 404), .deviceCodeExpired)
        XCTAssertEqual(mapped("device-code-already-consumed", status: 401), .deviceCodeConsumed)
        XCTAssertEqual(mapped("device-code-denied", status: 401), .deviceCodeDenied)
        XCTAssertEqual(mapped("authorization-cancelled", status: 400), .cancelled)
        XCTAssertEqual(mapped("session-expired", status: 401), .sessionExpired)
        XCTAssertEqual(mapped("session-already-consumed", status: 401), .sessionConsumed)
        XCTAssertEqual(mapped("token-invalid", status: 401), .tokenInvalid)
        XCTAssertEqual(mapped("token-expired", status: 401), .tokenInvalid)
        XCTAssertEqual(mapped("wrong-token-kind", status: 403), .tokenInvalid)
        XCTAssertEqual(mapped("client-mismatch", status: 403), .tokenInvalid)
        XCTAssertEqual(mapped("access-not-granted", status: 403), .accessNotGranted)
        XCTAssertEqual(mapped("legal-acceptance-required", status: 403), .legalAcceptanceRequired)
        XCTAssertEqual(mapped("profile-not-found", status: 403), .profileNotFound)
        XCTAssertEqual(mapped("cursor-expired", status: 409), .cursorExpired)
        XCTAssertEqual(
            _DiscovrAuth.authError(
                status: 429,
                data: Data(#"{"error":"rate-limited","retryAfterSeconds":12}"#.utf8)
            ),
            .rateLimited(retryInSeconds: 12)
        )
    }

    func testTypedApiErrorMapsDataCallRateLimitsAndTypedErrors() {
        let rateLimited = _DiscovrAuth.typedApiError(
            status: 429,
            data: Data(#"{"error":"rate-limited","retryAfterSeconds":19}"#.utf8),
            response: response(retryAfter: "19")
        )
        XCTAssertEqual(rateLimited, .rateLimited(retryInSeconds: 19))

        let waitlisted = _DiscovrAuth.typedApiError(
            status: 403,
            data: Data(#"{"error":"access-not-granted"}"#.utf8),
            response: nil
        )
        XCTAssertEqual(waitlisted, .accessNotGranted)

        let expiredCursor = _DiscovrAuth.typedApiError(
            status: 409,
            data: Data(#"{"error":"cursor-expired"}"#.utf8),
            response: nil
        )
        XCTAssertEqual(expiredCursor, .cursorExpired)

        let notFound = _DiscovrAuth.typedApiError(
            status: 404,
            data: Data(#"{"error":"not-found"}"#.utf8),
            response: nil
        )
        XCTAssertNil(notFound)

        let tokenInvalid = _DiscovrAuth.typedApiError(
            status: 401,
            data: Data(#"{"error":"token-invalid"}"#.utf8),
            response: nil
        )
        XCTAssertEqual(tokenInvalid, .tokenInvalid)

        let refreshExpired = _DiscovrAuth.typedApiError(
            status: 401,
            data: Data(#"{"error":"token-expired","tokenKind":"refresh"}"#.utf8),
            response: nil
        )
        XCTAssertEqual(refreshExpired, .tokenInvalid)

        let html401 = _DiscovrAuth.typedApiError(
            status: 401,
            data: Data("<html>blocked</html>".utf8),
            response: nil
        )
        XCTAssertEqual(html401, .tokenInvalid)

        let wrongTokenKind = _DiscovrAuth.typedApiError(
            status: 401,
            data: Data(#"{"error":"wrong-token-kind"}"#.utf8),
            response: nil
        )
        XCTAssertNil(wrongTokenKind)
    }

    func testAuthErrorDoesNotEchoUnknownMachineCodes() {
        // A code we don't know is the server's business, not the app's.
        XCTAssertEqual(
            mapped("some-new-server-code", status: 409),
            .http(status: 409, message: "Request failed (HTTP 409)")
        )
    }

    func testAuthErrorPassesThroughProseMessages() {
        XCTAssertEqual(
            mapped("Resource not found", status: 404),
            .http(status: 404, message: "Resource not found")
        )
    }

    func testAuthErrorSurvivesAnUnparseableBody() {
        XCTAssertEqual(
            _DiscovrAuth.authError(status: 502, data: Data("<html>bad gateway</html>".utf8)),
            .http(status: 502, message: "Request failed (HTTP 502)")
        )
    }

    // MARK: - A lapsed credential, and what the client says about it
    //
    // Only the SDK's own requests used to recover from a refresh-token 401. A call
    // made through the generated identity client (getProfiles, the session list)
    // surfaced as a bare 401 while the client went on reporting itself signed in,
    // so a demo sandbox that lapsed looked like a random failure on whichever call
    // came first. Each test uses its own Keychain prefix and signs out at the end,
    // and the server revocation that follows is pointed at a closed port: it fails
    // fast and the SDK swallows it, as it does offline.

    private func signedInAuth(
        prefix: String = "test_\(UUID().uuidString)_",
        demoMode: Bool = false,
        demoSession: Bool = false
    ) async -> _DiscovrAuth {
        let a = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(
                basePath: "http://127.0.0.1:1",
                storagePrefix: prefix,
                demoMode: demoMode
            )
        )
        await a.acceptRefreshToken("rt_existing", demo: demoSession)
        return a
    }

    private func currentState(_ a: _DiscovrAuth) async -> AuthState? {
        var iterator = await a.authStateStream().makeAsyncIterator()
        return await iterator.next()
    }

    private let refreshExpired = Data(#"{"error":"token-expired","tokenKind":"refresh"}"#.utf8)

    func testARefreshTokenThatExpiredOnAnIdentityCallSignsTheClientOut() async {
        let a = await signedInAuth()

        let signedOut = await a.handleIdentityErrorBody(refreshExpired)

        XCTAssertTrue(signedOut)
        let state = await currentState(a)
        XCTAssertEqual(state?.signedIn, false)
        XCTAssertEqual(state?.signOutReason, .sessionExpired)
    }

    func testADemoSandboxThatLapsedIsReportedAsDemoEnded() async {
        let a = await signedInAuth(demoSession: true)

        _ = await a.handleIdentityErrorBody(refreshExpired)

        let state = await currentState(a)
        XCTAssertEqual(state?.signOutReason, .demoEnded)
    }

    func testADemoModeClientReportsALapseAsDemoEnded() async {
        let a = await signedInAuth(demoMode: true)

        _ = await a.handleIdentityErrorBody(refreshExpired)

        let state = await currentState(a)
        XCTAssertEqual(state?.signOutReason, .demoEnded)
    }

    func testAnUnreadableIdentityBodyIsTreatedAsALapseToo() async {
        let a = await signedInAuth()

        let signedOut = await a.handleIdentityErrorBody(Data("<html>blocked</html>".utf8))

        XCTAssertTrue(signedOut)
        let isSignedIn = await a.isSignedIn
        XCTAssertFalse(isSignedIn)
    }

    func testATokenInvalid401SignsTheClientOutOnIdentityAndSessionPaths() async throws {
        let tokenInvalid = Data(#"{"error":"token-invalid"}"#.utf8)

        let idAuth = await signedInAuth()
        let idSignedOut = await idAuth.handleIdentityErrorBody(tokenInvalid)
        XCTAssertTrue(idSignedOut)
        let idState = await currentState(idAuth)
        XCTAssertEqual(idState?.signedIn, false)
        XCTAssertEqual(idState?.signOutReason, .sessionExpired)

        let sessAuth = await signedInAuth()
        let action = try await sessAuth.handleSessionErrorBody(tokenInvalid)
        if case .signedOut = action {} else {
            XCTFail("expected .signedOut, got \(action)")
        }
        let sessState = await currentState(sessAuth)
        XCTAssertEqual(sessState?.signedIn, false)
        XCTAssertEqual(sessState?.signOutReason, .sessionExpired)
    }

    func testAUnauthorizedThatIsNotAboutTheRefreshTokenLeavesTheClientSignedIn() async {
        let a = await signedInAuth()

        let signedOut = await a.handleIdentityErrorBody(Data(#"{"error":"wrong-token-kind"}"#.utf8))

        XCTAssertFalse(signedOut)
        let state = await currentState(a)
        XCTAssertEqual(state?.signedIn, true)
        XCTAssertNil(state?.signOutReason)
        await a.signOut() // leave no Keychain items behind
    }

    func testAnExplicitSignOutIsReportedAsUser() async {
        let a = await signedInAuth()

        await a.signOut()

        let state = await currentState(a)
        XCTAssertEqual(state?.signOutReason, .user)
    }

    func testAFreshClientHasNoSignOutReason() async {
        let a = auth()

        let state = await currentState(a)

        XCTAssertEqual(state?.signedIn, false)
        XCTAssertNil(state?.signOutReason)
    }

    func testTheDemoFlagSurvivesARelaunch() async {
        let prefix = "test_\(UUID().uuidString)_"
        _ = await signedInAuth(prefix: prefix, demoSession: true)

        // A new client over the same Keychain, as after an app relaunch. It is not
        // a demo-mode client, so only the stored flag can tell it.
        let relaunched = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "http://127.0.0.1:1", storagePrefix: prefix)
        )
        await relaunched.restore()
        _ = await relaunched.handleIdentityErrorBody(refreshExpired)

        let state = await currentState(relaunched)
        XCTAssertEqual(state?.signOutReason, .demoEnded)
    }

    func testADemoModeClientDoesNotQuietlyStartAnotherSandboxAfterALapse() async {
        let a = await signedInAuth(demoMode: true)
        _ = await a.handleIdentityErrorBody(refreshExpired)

        // The next use reports the lapse instead of spending another of the
        // caller's five hourly sandboxes without telling the app. (A fresh sandbox
        // would have been requested from the unreachable base path and failed with
        // something other than notSignedIn.)
        do {
            _ = try await a.identityBearer()
            XCTFail("expected notSignedIn")
        } catch let error as AuthError {
            XCTAssertEqual(error, .notSignedIn)
        } catch {
            XCTFail("expected AuthError.notSignedIn, got \(error)")
        }
    }

    // MARK: - Whether the selected profile survives a relaunch
    //
    // It does not by default, like a streaming app: the user stays signed in and
    // picks who's watching again. `rememberProfile: true` resumes instead.

    private func seededKeychain(prefix: String) async {
        let seed = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(storagePrefix: prefix)
        )
        await seed.keychainSet("\(prefix)refresh_token", "rt_existing")
        await seed.keychainSet("\(prefix)active_profile_id", "profile-1")
        await seed.keychainSet("\(prefix)session_token", "eyJabc")
        await seed.keychainSet("\(prefix)session_expires_at", "9999999999")
        await seed.keychainSet("\(prefix)snapshot_id", "snap1")
    }

    private func relaunched(prefix: String, rememberProfile: Bool? = nil) async -> _DiscovrAuth {
        let a = _DiscovrAuth(
            clientID: "test-client-id",
            config: rememberProfile.map { AuthConfig(storagePrefix: prefix, rememberProfile: $0) }
                ?? AuthConfig(storagePrefix: prefix)
        )
        await a.restore()
        return a
    }

    private func cleanUp(_ a: _DiscovrAuth, prefix: String) async {
        for name in ["refresh_token", "active_profile_id", "session_token", "session_expires_at", "snapshot_id"] {
            await a.keychainSet("\(prefix)\(name)", nil)
        }
    }

    func testTheProfileIsNotResumedByDefault() async {
        let prefix = "test_\(UUID().uuidString)_"
        await seededKeychain(prefix: prefix)

        let a = await relaunched(prefix: prefix)

        let signedIn = await a.isSignedIn
        let profileId = await a.getActiveProfileId()
        let hasProfile = await a.hasActiveProfile
        XCTAssertTrue(signedIn)
        XCTAssertNil(profileId)
        XCTAssertFalse(hasProfile)
        await cleanUp(a, prefix: prefix)
    }

    func testTheProfileIsResumedWhenRememberProfileIsTrue() async {
        let prefix = "test_\(UUID().uuidString)_"
        await seededKeychain(prefix: prefix)

        let a = await relaunched(prefix: prefix, rememberProfile: true)

        let profileId = await a.getActiveProfileId()
        XCTAssertEqual(profileId, "profile-1")
        await cleanUp(a, prefix: prefix)
    }

    func testAProfileAnEarlierRunStoredIsClearedOnTheNextWrite() async {
        let prefix = "test_\(UUID().uuidString)_"
        await seededKeychain(prefix: prefix)
        let a = await relaunched(prefix: prefix) // default: does not remember

        // Any write to the stored session: here a new sign-in over the same Keychain.
        await a.acceptRefreshToken("rt_other")

        let refresh = await a.keychainGet("\(prefix)refresh_token")
        let profile = await a.keychainGet("\(prefix)active_profile_id")
        let session = await a.keychainGet("\(prefix)session_token")
        XCTAssertEqual(refresh, "rt_other")
        XCTAssertNil(profile)
        XCTAssertNil(session)
        await cleanUp(a, prefix: prefix)
    }

    // MARK: - The device id
    //
    // It identifies the install so that signing in again replaces the previous credential. It must
    // outlive a sign-out, and must be exactly what the server accepts (32 lowercase hex characters).

    private func freshAuth(prefix: String) -> _DiscovrAuth {
        _DiscovrAuth(clientID: "test-client-id", config: AuthConfig(storagePrefix: prefix))
    }

    func testTheDeviceIdIsWellFormedAndStable() async {
        let prefix = "test_\(UUID().uuidString)_"
        let a = freshAuth(prefix: prefix)

        let first = await a.deviceId()
        let second = await a.deviceId()

        XCTAssertTrue(_DiscovrAuth.isDeviceId(first), first)
        XCTAssertEqual(first, second)
        await a.keychainSet("\(prefix)device_id", nil)
    }

    func testTheDeviceIdSurvivesARelaunchAndASignOut() async {
        let prefix = "test_\(UUID().uuidString)_"
        let a = freshAuth(prefix: prefix)
        let first = await a.deviceId()

        await a.acceptRefreshToken("rt_one")
        await a.signOut()
        let afterSignOut = await a.deviceId()
        let relaunched = await freshAuth(prefix: prefix).deviceId()

        XCTAssertEqual(afterSignOut, first)
        XCTAssertEqual(relaunched, first)
        await a.keychainSet("\(prefix)device_id", nil)
    }

    func testTheStoragePrefixSeparatesDeviceIds() async {
        let one = "test_\(UUID().uuidString)_"
        let other = "test_\(UUID().uuidString)_"
        let a = freshAuth(prefix: one)
        let b = freshAuth(prefix: other)

        let idOne = await a.deviceId()
        let idOther = await b.deviceId()

        XCTAssertNotEqual(idOne, idOther)
        await a.keychainSet("\(one)device_id", nil)
        await b.keychainSet("\(other)device_id", nil)
    }

    func testAStoredValueThatIsNotAValidIdIsReplacedRatherThanSent() async {
        let prefix = "test_\(UUID().uuidString)_"
        let a = freshAuth(prefix: prefix)
        await a.keychainSet("\(prefix)device_id", "not-an-id")

        let id = await a.deviceId()

        XCTAssertTrue(_DiscovrAuth.isDeviceId(id), id)
        let stored = await a.keychainGet("\(prefix)device_id")
        XCTAssertEqual(stored, id)
        await a.keychainSet("\(prefix)device_id", nil)
    }

    func testOnlyLowercaseHexOfTheRightLengthIsADeviceId() {
        XCTAssertTrue(_DiscovrAuth.isDeviceId(String(repeating: "a", count: 32)))
        XCTAssertTrue(_DiscovrAuth.isDeviceId("0123456789abcdef0123456789abcdef"))
        XCTAssertFalse(_DiscovrAuth.isDeviceId(String(repeating: "A", count: 32)))
        XCTAssertFalse(_DiscovrAuth.isDeviceId(String(repeating: "a", count: 31)))
        XCTAssertFalse(_DiscovrAuth.isDeviceId(String(repeating: "a", count: 33)))
        XCTAssertFalse(_DiscovrAuth.isDeviceId(String(repeating: "g", count: 32)))
        XCTAssertFalse(_DiscovrAuth.isDeviceId(""))
    }

    func testTheCodeIsRedeemedAndEachPollSentWithTheSameDeviceId() async {
        let prefix = "test_\(UUID().uuidString)_"
        let a = freshAuth(prefix: prefix)

        let redeem = await a.redeemBody(code: "the-code", verifier: "the-verifier")
        let poll = await a.pollBody()
        let stored = await a.deviceId()

        XCTAssertEqual(redeem["deviceId"], stored)
        XCTAssertEqual(poll["deviceId"], stored)
        XCTAssertEqual(redeem["clientID"], "test-client-id")
        XCTAssertEqual(redeem["code"], "the-code")
        XCTAssertEqual(redeem["codeVerifier"], "the-verifier")
        await a.keychainSet("\(prefix)device_id", nil)
    }

    // MARK: - clearProfile, refreshSession, and setRememberProfile

    func testClearProfileDropsActiveProfileWithoutSigningOut() async {
        let prefix = "test_\(UUID().uuidString)_"
        await seededKeychain(prefix: prefix)
        let a = await relaunched(prefix: prefix, rememberProfile: true)

        let beforeProfile = await a.getActiveProfileId()
        XCTAssertEqual(beforeProfile, "profile-1")

        await a.clearProfile()

        let signedIn = await a.isSignedIn
        let afterProfile = await a.getActiveProfileId()
        let hasActive = await a.hasActiveProfile
        let storedRefresh = await a.keychainGet("\(prefix)refresh_token")
        let storedProfile = await a.keychainGet("\(prefix)active_profile_id")
        let storedSession = await a.keychainGet("\(prefix)session_token")
        XCTAssertTrue(signedIn)
        XCTAssertNil(afterProfile)
        XCTAssertFalse(hasActive)
        XCTAssertEqual(storedRefresh, "rt_existing")
        XCTAssertNil(storedProfile)
        XCTAssertNil(storedSession)
        await cleanUp(a, prefix: prefix)
    }

    func testRefreshSessionReturnsFalseWhenNoProfileOrFresh() async throws {
        let prefix = "test_\(UUID().uuidString)_"
        let noProfile = freshAuth(prefix: prefix)
        await noProfile.acceptRefreshToken("rt_existing")
        let noProfileResult = try await noProfile.refreshSession()
        XCTAssertFalse(noProfileResult)

        await seededKeychain(prefix: prefix)
        let fresh = await relaunched(prefix: prefix, rememberProfile: true)
        let freshResult = try await fresh.refreshSession()
        XCTAssertFalse(freshResult)
        await cleanUp(fresh, prefix: prefix)
    }

    func testSetRememberProfilePersistsAndClearsProfileImmediately() async {
        let prefix = "test_\(UUID().uuidString)_"
        await seededKeychain(prefix: prefix)
        let a = await relaunched(prefix: prefix, rememberProfile: true)
        let initialRemember = await a.rememberProfile
        XCTAssertTrue(initialRemember)

        await a.setRememberProfile(false)
        let afterDisable = await a.rememberProfile
        let clearedProfile = await a.keychainGet("\(prefix)active_profile_id")
        let keptRefresh = await a.keychainGet("\(prefix)refresh_token")
        XCTAssertFalse(afterDisable)
        XCTAssertNil(clearedProfile)
        XCTAssertEqual(keptRefresh, "rt_existing")

        await a.setRememberProfile(true)
        let afterEnable = await a.rememberProfile
        let restoredProfile = await a.keychainGet("\(prefix)active_profile_id")
        let restoredSnapshot = await a.keychainGet("\(prefix)snapshot_id")
        XCTAssertTrue(afterEnable)
        XCTAssertEqual(restoredProfile, "profile-1")
        XCTAssertEqual(restoredSnapshot, "snap1")
        await cleanUp(a, prefix: prefix)
    }

    func testClearProfileIsIdempotentAndSignOutClearsPersistedSnapshotId() async {
        let prefix = "test_\(UUID().uuidString)_"
        await seededKeychain(prefix: prefix)
        let a = await relaunched(prefix: prefix, rememberProfile: true)

        await a.clearProfile()
        let snapAfterClear = await a.keychainGet("\(prefix)snapshot_id")
        XCTAssertNil(snapAfterClear)

        // Calling clearProfile again is a no-op and preserves signed-in state.
        await a.clearProfile()
        let stillSignedIn = await a.isSignedIn
        XCTAssertTrue(stillSignedIn)

        // Re-seed and sign out with rememberProfile = true: snapshot_id must be cleared.
        await cleanUp(a, prefix: prefix)
        await seededKeychain(prefix: prefix)
        let b = await relaunched(prefix: prefix, rememberProfile: true)
        await b.signOut()
        let snapAfterSignOut = await b.keychainGet("\(prefix)snapshot_id")
        let signedInAfterSignOut = await b.isSignedIn
        XCTAssertFalse(signedInAfterSignOut)
        XCTAssertNil(snapAfterSignOut)
        await cleanUp(b, prefix: prefix)
    }

    func testRefreshSessionRenewsExpiredTokenAndDetectsSnapshotRotation() async throws {
        let prefix = "test_\(UUID().uuidString)_"
        let now = Int(Date().timeIntervalSince1970)

        let session = StubURLProtocol.makeSession { request in
            let bodyData = request.httpBody ?? Data()
            let json = (try? JSONSerialization.jsonObject(with: bodyData) as? [String: Any]) ?? [:]
            let reqSnap = json["snapshotId"] as? String
            // First renewal keeps snap1; when seeded with snap_rotate, rotate to snap2.
            let nextSnap = reqSnap == "snap_rotate" ? "snap2" : "snap1"
            let payload: [String: Any] = [
                "sessionToken": "st_renewed_\(nextSnap)",
                "snapshotId": nextSnap,
                "expiresAt": now + 1800,
            ]
            let data = try JSONSerialization.data(withJSONObject: payload)
            let response = HTTPURLResponse(
                url: request.url!,
                statusCode: 200,
                httpVersion: nil,
                headerFields: ["Content-Type": "application/json"]
            )!
            return (response, data)
        }

        // Case 1: expired session carrying the same snapshot forward -> returns false.
        let sameAuth = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: prefix, rememberProfile: true),
            urlSession: session
        )
        await sameAuth.keychainSet("\(prefix)refresh_token", "rt_existing")
        await sameAuth.keychainSet("\(prefix)active_profile_id", "profile-1")
        await sameAuth.keychainSet("\(prefix)session_token", "st_expired")
        await sameAuth.keychainSet("\(prefix)session_expires_at", String(now + 10))
        await sameAuth.keychainSet("\(prefix)snapshot_id", "snap1")
        await sameAuth.restore()

        let sameRotated = try await sameAuth.refreshSession()
        XCTAssertFalse(sameRotated)
        let hasActiveAfterSame = await sameAuth.hasActiveProfile
        XCTAssertTrue(hasActiveAfterSame)
        await cleanUp(sameAuth, prefix: prefix)

        // Case 2: expired session with rotated snapshot -> returns true and yields on snapshotChangeStream.
        let rotatePrefix = "test_\(UUID().uuidString)_"
        let rotAuth = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: rotatePrefix, rememberProfile: true),
            urlSession: session
        )
        await rotAuth.keychainSet("\(rotatePrefix)refresh_token", "rt_existing")
        await rotAuth.keychainSet("\(rotatePrefix)active_profile_id", "profile-1")
        await rotAuth.keychainSet("\(rotatePrefix)session_token", "st_expired")
        await rotAuth.keychainSet("\(rotatePrefix)session_expires_at", String(now + 10))
        await rotAuth.keychainSet("\(rotatePrefix)snapshot_id", "snap_rotate")
        await rotAuth.restore()

        let stream = await rotAuth.snapshotChangeStream()
        let listener = Task<Bool, Never> {
            for await _ in stream { return true }
            return false
        }
        let rotated = try await rotAuth.refreshSession()
        XCTAssertTrue(rotated)
        let currentSnap = await rotAuth.currentSnapshotId
        XCTAssertEqual(currentSnap, "snap2")
        let didYield = await listener.value
        XCTAssertTrue(didYield)
        await cleanUp(rotAuth, prefix: rotatePrefix)
    }

    func testInFlightRefreshDoesNotResurrectAfterClearProfile() async throws {
        let prefix = "test_\(UUID().uuidString)_"
        let now = Int(Date().timeIntervalSince1970)
        let requestStarted = DispatchSemaphore(value: 0)
        let releaseResponse = DispatchSemaphore(value: 0)

        let session = StubURLProtocol.makeSession { request in
            requestStarted.signal()
            releaseResponse.wait()
            let payload: [String: Any] = [
                "sessionToken": "st_stale",
                "snapshotId": "snap_stale",
                "expiresAt": now + 1800,
            ]
            let data = try JSONSerialization.data(withJSONObject: payload)
            let response = HTTPURLResponse(
                url: request.url!,
                statusCode: 200,
                httpVersion: nil,
                headerFields: ["Content-Type": "application/json"]
            )!
            return (response, data)
        }

        let auth = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: prefix, rememberProfile: true),
            urlSession: session
        )
        await auth.keychainSet("\(prefix)refresh_token", "rt_existing")
        await auth.keychainSet("\(prefix)active_profile_id", "profile-1")
        await auth.keychainSet("\(prefix)session_token", "st_expired")
        await auth.keychainSet("\(prefix)session_expires_at", String(now + 10))
        await auth.keychainSet("\(prefix)snapshot_id", "snap1")
        await auth.restore()

        let pendingRefresh = Task { try await auth.refreshSession() }
        // Wait for mint HTTP request to be in flight, then clearProfile().
        XCTAssertEqual(requestStarted.wait(timeout: .now() + 5), .success)
        await auth.clearProfile()
        releaseResponse.signal()

        let rotated = try await pendingRefresh.value
        XCTAssertFalse(rotated)
        let profileAfter = await auth.getActiveProfileId()
        let hasActiveAfter = await auth.hasActiveProfile
        let snapAfter = await auth.currentSnapshotId
        XCTAssertNil(profileAfter)
        XCTAssertFalse(hasActiveAfter)
        XCTAssertNil(snapAfter)
        await cleanUp(auth, prefix: prefix)
    }

    func testHandleSessionErrorBodyPropagatesEnsureSessionTokenErrors() async throws {
        let prefix = "test_\(UUID().uuidString)_"
        let session = StubURLProtocol.makeSession { request in
            let data = Data(#"{"error":"rate-limited","retryAfterSeconds":25}"#.utf8)
            let response = HTTPURLResponse(
                url: request.url!,
                statusCode: 429,
                httpVersion: nil,
                headerFields: ["Content-Type": "application/json", "Retry-After": "25"]
            )!
            return (response, data)
        }

        let auth = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: prefix, rememberProfile: true),
            urlSession: session
        )
        await auth.keychainSet("\(prefix)refresh_token", "rt_existing")
        await auth.keychainSet("\(prefix)active_profile_id", "profile-1")
        await auth.keychainSet("\(prefix)session_token", "st_old")
        await auth.keychainSet("\(prefix)session_expires_at", "9999999999")
        await auth.restore()

        do {
            _ = try await auth.handleSessionErrorBody(
                Data(#"{"error":"token-expired","tokenKind":"session"}"#.utf8)
            )
            XCTFail("expected rateLimited error to propagate")
        } catch let err as AuthError {
            XCTAssertEqual(err, .rateLimited(retryInSeconds: 25))
        }
        await cleanUp(auth, prefix: prefix)
    }

    func testDeviceCodePollEncodesDeviceCodeAndStopsOn404NotFound() async throws {
        let prefix = "test_\(UUID().uuidString)_"
        final class Counter: @unchecked Sendable {
            private let lock = NSLock()
            var pollPaths: [String] = []
            func append(_ path: String) {
                lock.lock(); pollPaths.append(path); lock.unlock()
            }
        }
        let counter = Counter()
        let session = StubURLProtocol.makeSession { request in
            let rawPath = request.url?.absoluteString ?? ""
            if rawPath.hasSuffix("/poll") {
                counter.append(rawPath)
                let data = Data(#"{"error":"device-code-not-found"}"#.utf8)
                let response = HTTPURLResponse(
                    url: request.url!,
                    statusCode: 404,
                    httpVersion: nil,
                    headerFields: ["Content-Type": "application/json"]
                )!
                return (response, data)
            }
            let payload: [String: Any] = [
                "deviceCode": "dvc/1?a=b+c",
                "userCode": "1234",
                "authQRCode": "",
                "verificationUrl": "https://discovr.media/tv-auth",
                "expiresIn": 600_000,
                "interval": 0.01,
            ]
            let data = try JSONSerialization.data(withJSONObject: payload)
            let response = HTTPURLResponse(
                url: request.url!,
                statusCode: 200,
                httpVersion: nil,
                headerFields: ["Content-Type": "application/json"]
            )!
            return (response, data)
        }

        let auth = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: prefix),
            urlSession: session
        )
        let flow = try await auth.signInWithDeviceCode()
        do {
            try await flow.completion()
            XCTFail("expected deviceCodeExpired")
        } catch let err as AuthError {
            XCTAssertEqual(err, .deviceCodeExpired)
        }
        XCTAssertEqual(counter.pollPaths, ["https://stub.discovr.test/auth/device-codes/dvc%2F1%3Fa%3Db%2Bc/poll"])
        await auth.keychainSet("\(prefix)device_id", nil)
    }

    func testDeviceCodePollDoesNotRetainAuthActorStrongly() async throws {
        let prefix = "test_\(UUID().uuidString)_"
        let session = StubURLProtocol.makeSession { request in
            let payload: [String: Any] = [
                "deviceCode": "dvc_retain",
                "userCode": "1234",
                "authQRCode": "",
                "verificationUrl": "https://discovr.media/tv-auth",
                "expiresIn": 600_000,
                "interval": 60,
            ]
            let data = try JSONSerialization.data(withJSONObject: payload)
            let response = HTTPURLResponse(
                url: request.url!,
                statusCode: 200,
                httpVersion: nil,
                headerFields: ["Content-Type": "application/json"]
            )!
            return (response, data)
        }

        weak var weakAuth: _DiscovrAuth?
        var flow: DeviceCodeResult?
        do {
            let auth = _DiscovrAuth(
                clientID: "test-client-id",
                config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: prefix),
                urlSession: session
            )
            weakAuth = auth
            flow = try await auth.signInWithDeviceCode()
        }
        // `auth` left scope while `pollTask` is sleeping on a 60s interval.
        // Because `pollTask` captures `[weak self]`, `auth` must deallocate
        // immediately (and its `deinit` cancels `pollTask`).
        XCTAssertNil(weakAuth)
        do {
            try await flow?.completion()
            XCTFail("expected cancellation on deinit")
        } catch let err as AuthError {
            XCTAssertEqual(err, .cancelled)
        }
    }

    #if canImport(Security)
    func testLegacyUnscopedKeychainItemMigratesAndDeletesOnSignOut() async {
        let prefix = "test_\(UUID().uuidString)_"
        let key = "\(prefix)refresh_token"
        let legacyAdd: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
            kSecValueData as String: Data("rt_legacy_unscoped".utf8),
        ]
        SecItemDelete([
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
        ] as CFDictionary)
        let status = SecItemAdd(legacyAdd as CFDictionary, nil)
        XCTAssertEqual(status, errSecSuccess)

        let auth = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: prefix)
        )
        await auth.restore()
        let signedIn = await auth.isSignedIn
        XCTAssertTrue(signedIn)

        // Confirm migrated to scoped service and no legacy unscoped copy remains.
        let scopedRead: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: _DiscovrAuth.keychainService,
            kSecAttrAccount as String: key,
            kSecReturnData as String: true,
        ]
        var scopedResult: AnyObject?
        XCTAssertEqual(SecItemCopyMatching(scopedRead as CFDictionary, &scopedResult), errSecSuccess)
        XCTAssertEqual(scopedResult as? Data, Data("rt_legacy_unscoped".utf8))
        let legacyRemaining = await auth.legacyKeychainCopy(key)
        XCTAssertNil(legacyRemaining, "legacy unscoped copy must be removed after successful migration")

        // Sign out deletes both scoped and legacy entries.
        await auth.signOut()
        let after = await auth.keychainGet(key)
        XCTAssertNil(after)
        await cleanUp(auth, prefix: prefix)
    }
    #endif

    func testSessionInterceptorCapturesReMintAuthErrorIntoRecoveryBox() async {
        let prefix = "test_\(UUID().uuidString)_"
        let session = StubURLProtocol.makeSession { request in
            let data = Data(#"{"error":"legal-acceptance-required"}"#.utf8)
            let response = HTTPURLResponse(
                url: request.url!,
                statusCode: 403,
                httpVersion: nil,
                headerFields: ["Content-Type": "application/json"]
            )!
            return (response, data)
        }
        let auth = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: prefix, rememberProfile: true),
            urlSession: session
        )
        await auth.keychainSet("\(prefix)refresh_token", "rt_existing")
        await auth.keychainSet("\(prefix)active_profile_id", "profile-1")
        await auth.keychainSet("\(prefix)session_token", "st_old")
        await auth.keychainSet("\(prefix)session_expires_at", "9999999999")
        await auth.restore()

        let box = _DiscovrRecoveryErrorBox()
        let interceptor = DiscovrSessionInterceptor(auth: auth, recoveryErrorBox: box)
        let req = URLRequest(url: URL(string: "https://stub.discovr.test/pages/home")!)
        let resp = HTTPURLResponse(
            url: req.url!,
            statusCode: 401,
            httpVersion: nil,
            headerFields: ["Content-Type": "application/json"]
        )!
        let body = Data(#"{"error":"token-expired","tokenKind":"session"}"#.utf8)
        let dummyBuilder = URLSessionRequestBuilder<Void>(method: "GET", URLString: req.url!.absoluteString, parameters: nil, headers: [:], requiresAuthentication: true)

        let didDeclineRetry: Bool = await withCheckedContinuation { cont in
            interceptor.retry(
                urlRequest: req,
                urlSession: URLSession.shared,
                requestBuilder: dummyBuilder,
                data: body,
                response: resp,
                error: ErrorResponse.error(401, body, resp, NSError(domain: "test", code: 401))
            ) { retryDecision in
                if case .dontRetry = retryDecision {
                    cont.resume(returning: true)
                } else {
                    cont.resume(returning: false)
                }
            }
        }
        XCTAssertTrue(didDeclineRetry, "expected .dontRetry when re-mint throws")
        XCTAssertEqual(box.take() as? AuthError, .legalAcceptanceRequired)
        await cleanUp(auth, prefix: prefix)
    }

    func testProactiveInterceptFailureUnwrapsTypedAuthErrorInClientCall() async throws {
        let prefix = "test_\(UUID().uuidString)_"
        let session = StubURLProtocol.makeSession { request in
            let data = Data(#"{"error":"legal-acceptance-required"}"#.utf8)
            let response = HTTPURLResponse(
                url: request.url!,
                statusCode: 403,
                httpVersion: nil,
                headerFields: ["Content-Type": "application/json"]
            )!
            return (response, data)
        }
        let auth = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: prefix, rememberProfile: true),
            urlSession: session
        )
        await auth.keychainSet("\(prefix)refresh_token", "rt_existing")
        await auth.keychainSet("\(prefix)active_profile_id", "profile-1")
        // Expiring session triggers proactive mint inside DiscovrSessionInterceptor.intercept.
        await auth.keychainSet("\(prefix)session_token", "st_expiring")
        await auth.keychainSet("\(prefix)session_expires_at", "1")
        await auth.restore()

        let interceptor = DiscovrSessionInterceptor(auth: auth)
        let req = URLRequest(url: URL(string: "https://stub.discovr.test/pages/home")!)
        let dummyBuilder = URLSessionRequestBuilder<Void>(method: "GET", URLString: req.url!.absoluteString, parameters: nil, headers: [:], requiresAuthentication: true)

        let interceptedError: Error? = await withCheckedContinuation { cont in
            interceptor.intercept(urlRequest: req, urlSession: URLSession.shared, requestBuilder: dummyBuilder) { result in
                if case .failure(let err) = result {
                    cont.resume(returning: err)
                } else {
                    cont.resume(returning: nil)
                }
            }
        }
        let underlying = try XCTUnwrap(interceptedError)
        XCTAssertEqual(underlying as? AuthError, .legalAcceptanceRequired)

        // Verify `_DiscovrClientBase._call` unwraps `ErrorResponse.error(415, nil, nil, underlying)`
        // produced by URLSessionRequestBuilder.execute when `intercept` fails.
        let base = _DiscovrClientBase()
        do {
            let _: Void = try await base._call {
                throw ErrorResponse.error(415, nil, nil, underlying)
            }
            XCTFail("expected unwrapped AuthError.legalAcceptanceRequired")
        } catch let err as AuthError {
            XCTAssertEqual(err, .legalAcceptanceRequired)
        }
        await cleanUp(auth, prefix: prefix)
    }

    func testStructuredCancellationOfDeviceCodeCompletionCancelsPollTask() async throws {
        let prefix = "test_\(UUID().uuidString)_"
        final class PollCounter: @unchecked Sendable {
            private let lock = NSLock()
            var polls = 0
            func inc() { lock.lock(); polls += 1; lock.unlock() }
            func value() -> Int { lock.lock(); defer { lock.unlock() }; return polls }
        }
        let counter = PollCounter()
        let session = StubURLProtocol.makeSession { request in
            if request.url?.path.hasSuffix("/poll") == true {
                counter.inc()
                let data = Data(#"{"status":"pending","interval":60}"#.utf8)
                let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: ["Content-Type": "application/json"])!
                return (response, data)
            }
            let payload: [String: Any] = [
                "deviceCode": "dvc_cancel_structured",
                "userCode": "9999",
                "authQRCode": "",
                "verificationUrl": "https://discovr.media/tv-auth",
                "expiresIn": 600_000,
                "interval": 60,
            ]
            let data = try JSONSerialization.data(withJSONObject: payload)
            let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: ["Content-Type": "application/json"])!
            return (response, data)
        }
        let auth = _DiscovrAuth(
            clientID: "test-client-id",
            config: AuthConfig(basePath: "https://stub.discovr.test", storagePrefix: prefix),
            urlSession: session
        )
        let result = try await auth.signInWithDeviceCode()
        let waiter = Task {
            try await result.completion()
        }
        waiter.cancel()
        do {
            try await waiter.value
            XCTFail("expected AuthError.cancelled on parent task cancellation")
        } catch let err as AuthError {
            XCTAssertEqual(err, .cancelled)
        }
        XCTAssertEqual(counter.value(), 0)
        await cleanUp(auth, prefix: prefix)
    }
}

private final class StubURLProtocol: URLProtocol, @unchecked Sendable {
    typealias Handler = @Sendable (URLRequest) throws -> (HTTPURLResponse, Data)

    private final class Registry: @unchecked Sendable {
        private let lock = NSLock()
        private var handlers: [String: Handler] = [:]
        func set(_ token: String, _ handler: @escaping Handler) {
            lock.lock()
            handlers[token] = handler
            lock.unlock()
        }
        func get(_ token: String) -> Handler? {
            lock.lock()
            defer { lock.unlock() }
            return handlers[token]
        }
    }

    private static let registry = Registry()

    static func makeSession(handler: @escaping Handler) -> URLSession {
        let token = UUID().uuidString
        registry.set(token, handler)
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [StubURLProtocol.self]
        config.httpAdditionalHeaders = ["X-Stub-Token": token]
        return URLSession(configuration: config)
    }

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        let token = request.value(forHTTPHeaderField: "X-Stub-Token") ?? ""
        guard let handler = Self.registry.get(token) else {
            client?.urlProtocol(self, didFailWithError: URLError(.unknown))
            return
        }
        // URLSession converts httpBody to httpBodyStream inside URLProtocol.
        var req = request
        if req.httpBody == nil, let stream = req.httpBodyStream {
            stream.open()
            var data = Data()
            var buf = [UInt8](repeating: 0, count: 4096)
            while stream.hasBytesAvailable {
                let n = stream.read(&buf, maxLength: buf.count)
                if n <= 0 { break }
                data.append(buf, count: n)
            }
            stream.close()
            req.httpBody = data
        }
        do {
            let (response, data) = try handler(req)
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: data)
            client?.urlProtocolDidFinishLoading(self)
        } catch {
            client?.urlProtocol(self, didFailWithError: error)
        }
    }

    override func stopLoading() {}
}
