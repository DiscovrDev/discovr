package api.discovr

import api.discovr.models.MediaItem
import api.discovr.models.MediaResponse
import kotlinx.serialization.json.Json
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

/**
 * Verifies decoding `MediaResponse` and `MediaItem` payloads with null
 * nullable fields (`tvdb_id: null`, `character: null`, `profile_path: null`,
 * `logo_path: null`, video `size: null`), which movies routinely return.
 */
class MediaResponseDecodeTest {
    private val json = Json { ignoreUnknownKeys = true }

    @Test
    fun decodesMovieMediaResponseWithNullExternalIdsAndCreditsFields() {
        val payload = """
            {
                "id": "MV_603",
                "media_type": "movie",
                "credits": {
                    "cast": [
                        {
                            "id": 6384,
                            "name": "Keanu Reeves",
                            "character": "Neo",
                            "profile_path": { "w185": "https://cdn.example.com/w185/keanu.jpg" }
                        },
                        {
                            "id": 9999,
                            "name": "Uncredited Extra",
                            "character": null,
                            "profile_path": null
                        }
                    ],
                    "crew": [
                        {
                            "id": 9340,
                            "name": "Lana Wachowski",
                            "job": "Director",
                            "profile_path": null
                        }
                    ]
                },
                "external_ids": {
                    "imdb_id": "tt0133093",
                    "tvdb_id": null
                }
            }
        """.trimIndent()

        val decoded = json.decodeFromString<MediaResponse>(payload)
        assertEquals("MV_603", decoded.id)
        assertEquals(MediaResponse.MediaType.movie, decoded.mediaType)
        assertEquals("tt0133093", decoded.externalIds?.imdbId)
        assertNull(decoded.externalIds?.tvdbId)
        val credits = assertNotNull(decoded.credits)
        assertEquals(2, credits.cast.size)
        assertNull(credits.cast[1].character)
        assertNull(credits.cast[1].profilePath)
        assertEquals(1, credits.crew.size)
        assertNull(credits.crew[0].profilePath)
    }

    @Test
    fun decodesMediaResponseWhenBothExternalIdsAreNull() {
        val payload = """
            {
                "id": "MV_999",
                "media_type": "movie",
                "external_ids": {
                    "imdb_id": null,
                    "tvdb_id": null
                }
            }
        """.trimIndent()

        val decoded = json.decodeFromString<MediaResponse>(payload)
        assertNull(decoded.externalIds?.imdbId)
        assertNull(decoded.externalIds?.tvdbId)
    }

    @Test
    fun decodesMediaItemWithNullLogoAndNoVideos() {
        val payload = """
            {
                "id": "MV_603",
                "title": "The Matrix",
                "overview": "A hacker learns the truth.",
                "media_type": "movie",
                "logo_path": null,
                "videos": [],
                "runtime": 136
            }
        """.trimIndent()

        val decoded = json.decodeFromString<MediaItem>(payload)
        assertEquals("MV_603", decoded.id)
        assertNull(decoded.logoPath)
        assertEquals(emptyList(), decoded.videos)
        assertEquals(136, decoded.runtime)
    }

    @Test
    fun decodesMediaItemVideosWithNullFieldsAndUnknownSite() {
        val payload = """
            {
                "id": "MV_603",
                "title": "The Matrix",
                "overview": null,
                "media_type": "movie",
                "videos": [
                    {
                        "id": "5c9294240e0a267cd516835f",
                        "key": "qtRKdVHc-cE",
                        "name": "Official Trailer",
                        "site": "YouTube",
                        "type": "Trailer",
                        "url": "https://www.youtube.com/watch?v=qtRKdVHc-cE",
                        "official": true,
                        "size": 2160,
                        "iso_639_1": "en",
                        "iso_3166_1": "US",
                        "published_at": "2014-10-02T19:20:22.000Z"
                    },
                    {
                        "id": "abc",
                        "key": "xyz",
                        "name": "",
                        "site": "SomeNewSite",
                        "type": "Opening Credits",
                        "url": null,
                        "official": false,
                        "size": null,
                        "iso_639_1": null,
                        "iso_3166_1": null,
                        "published_at": null
                    }
                ]
            }
        """.trimIndent()

        val videos = assertNotNull(json.decodeFromString<MediaItem>(payload).videos)
        assertEquals(2, videos.size)
        assertEquals("Trailer", videos[0].type)
        assertEquals(2160, videos[0].propertySize)
        assertEquals("SomeNewSite", videos[1].site)
        assertNull(videos[1].url)
        assertNull(videos[1].propertySize)
        assertNull(videos[1].publishedAt)
    }
}
