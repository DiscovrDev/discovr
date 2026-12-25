package api.discovr

import api.discovr.infrastructure.ApiClient
import api.discovr.models.GetRowItemsResponse
import api.discovr.models.MediaItem
import api.discovr.models.NavigationItem
import api.discovr.models.PlaybackListResponse
import api.discovr.models.PlaybackStatus
import api.discovr.models.ProviderItem
import api.discovr.models.RowItem
import api.discovr.models.SkipSegmentType
import api.discovr.models.SkipSegmentsResponse
import api.discovr.models.TitleListResponse
import kotlinx.serialization.encodeToString
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * Verifies list items decode when their artwork is `null`. The API sends `null`
 * for `poster_path` and `backdrop_path` when it can't fetch the title's record,
 * and the fields are required, so a non-optional `Map` used to fail the whole
 * playback, history or watchlist list. Decodes with the client's own
 * `ApiClient.JSON_DEFAULT`, so the test sees what an app sees.
 */
class ContractDecodeTest {
    private val json = ApiClient.JSON_DEFAULT

    @Test
    fun titleListResponseDecodesNullArtwork() {
        val payload = """
            {
              "items": [
                {
                  "id": "MV_550",
                  "ref": "MV_550@Pc1tD7vKj3NxU6eO",
                  "mediaType": "movie",
                  "title": "Fight Club",
                  "poster_path": null,
                  "backdrop_path": null,
                  "rating": null,
                  "watchlist": true,
                  "updatedAt": "2026-01-15T20:00:00.000Z"
                },
                {
                  "id": "TV_1396",
                  "mediaType": "tv",
                  "title": "Breaking Bad",
                  "poster_path": { "w185": "https://cdn.example.com/w185/bb.jpg" },
                  "backdrop_path": null,
                  "watchlist": false,
                  "updatedAt": "2026-01-14T20:00:00.000Z"
                }
              ],
              "hasMore": false
            }
        """.trimIndent()

        val response = json.decodeFromString<TitleListResponse>(payload)
        assertEquals(2, response.items.size)
        assertNull(response.items[0].posterPath)
        assertNull(response.items[0].backdropPath)
        assertEquals("https://cdn.example.com/w185/bb.jpg", response.items[1].posterPath?.get("w185"))
        assertNull(response.items[1].backdropPath)
    }

    @Test
    fun playbackListResponseDecodesNullArtwork() {
        val payload = """
            {
              "items": [
                {
                  "id": "MV_550",
                  "mediaType": "movie",
                  "status": "in_progress",
                  "title": "Fight Club",
                  "poster_path": null,
                  "backdrop_path": null,
                  "runtime": 139,
                  "progress": 42.5,
                  "createdAt": "2026-01-15T20:00:00.000Z"
                },
                {
                  "id": "TV_1396",
                  "mediaType": "tv",
                  "status": "up_next",
                  "title": "Breaking Bad",
                  "poster_path": null,
                  "backdrop_path": null,
                  "runtime": null,
                  "progress": 0,
                  "season": 2,
                  "episode": 1,
                  "createdAt": "2026-01-15T20:00:00.000Z",
                  "reason": "next_season"
                }
              ],
              "hasMore": false
            }
        """.trimIndent()

        val response = json.decodeFromString<PlaybackListResponse>(payload)
        assertEquals(2, response.items.size)
        assertEquals(PlaybackStatus.in_progress, response.items[0].status)
        assertNull(response.items[0].posterPath)
        assertNull(response.items[0].backdropPath)
        assertEquals(139, response.items[0].runtime)
        assertEquals(PlaybackStatus.up_next, response.items[1].status)
        assertNull(response.items[1].posterPath)
        assertNull(response.items[1].backdropPath)
        assertNull(response.items[1].runtime)
        assertEquals(2, response.items[1].season)
        assertEquals("next_season", response.items[1].reason)
    }

    @Test
    fun skipSegmentsResponseDecodesNullEndMsAndMovieNullSeasonEpisode() {
        val tvPayload = """
            {
              "media_id": "TV_1396",
              "season": 1,
              "episode": 2,
              "segments": [
                { "type": "intro", "start_ms": 82000, "end_ms": 145000 },
                { "type": "outro", "start_ms": 2740000, "end_ms": null }
              ]
            }
        """.trimIndent()
        val tv = json.decodeFromString<SkipSegmentsResponse>(tvPayload)
        assertEquals("TV_1396", tv.mediaId)
        assertEquals(1, tv.season)
        assertEquals(2, tv.episode)
        assertEquals(2, tv.segments.size)
        assertEquals(SkipSegmentType.intro, tv.segments[0].type)
        assertEquals(145000, tv.segments[0].endMs)
        assertEquals(SkipSegmentType.outro, tv.segments[1].type)
        assertNull(tv.segments[1].endMs)

        val moviePayload = """
            {
              "media_id": "MV_533535",
              "season": null,
              "episode": null,
              "segments": [
                { "type": "post_credits", "start_ms": 7200000, "end_ms": null }
              ]
            }
        """.trimIndent()
        val movie = json.decodeFromString<SkipSegmentsResponse>(moviePayload)
        assertEquals("MV_533535", movie.mediaId)
        assertNull(movie.season)
        assertNull(movie.episode)
        assertEquals(SkipSegmentType.post_credits, movie.segments[0].type)
        assertNull(movie.segments[0].endMs)
    }

    @Test
    fun getRowItemsResponseDecodesAllRowItemVariants() {
        val payload = """
            {
              "items": [
                {
                  "id": "MV_550",
                  "title": "Fight Club",
                  "overview": null,
                  "media_type": "movie",
                  "poster_path": { "w500": "https://cdn.example.com/w500/fc.jpg" },
                  "backdrop_path": { "w1280": "https://cdn.example.com/w1280/fc.jpg" },
                  "logo_path": null,
                  "year": 1999,
                  "rating": 8.4,
                  "genres": ["Drama", "Thriller"],
                  "runtime": 139,
                  "ref": "MV_550@Lw2rC9sYh5TaB8kF",
                  "type": "media"
                },
                {
                  "type": "media",
                  "id": "TV_1396",
                  "title": "Breaking Bad",
                  "overview": "A chemistry teacher turns to crime.",
                  "media_type": "tv",
                  "number_of_seasons": 5
                },
                {
                  "type": "navigation",
                  "id": "nav_romance",
                  "title": "Romance",
                  "page_id": "genre_10749",
                  "vertical_path": {
                    "original": "https://cdn.example.com/rows/romance-v.jpg",
                    "thumbnail": "https://cdn.example.com/rows/romance-v-thumb.jpg"
                  },
                  "horizontal_path": null,
                  "ref": "genre_10749@Ju4nE1oZd6XcV3gP"
                },
                {
                  "id": "prov_8",
                  "title": "StreamBox",
                  "page_id": "provider_8",
                  "paths": {
                    "100": "https://cdn.example.com/providers/streambox-100.jpg",
                    "512": "https://cdn.example.com/providers/streambox-512.jpg"
                  },
                  "ref": "provider_8@Km9pQ2wR4vT6xZ1n",
                  "type": "provider"
                }
              ],
              "hasMore": true,
              "nextPageToken": "tok_page_2"
            }
        """.trimIndent()

        val response = json.decodeFromString<GetRowItemsResponse>(payload)
        assertEquals(4, response.items.size)
        assertTrue(response.hasMore)
        assertEquals("tok_page_2", response.nextPageToken)

        // Common RowItem properties are directly accessible without casting.
        assertEquals(
            listOf("MV_550", "TV_1396", "nav_romance", "prov_8"),
            response.items.map { it.id },
        )
        assertEquals(
            listOf("Fight Club", "Breaking Bad", "Romance", "StreamBox"),
            response.items.map { it.title },
        )

        // Exhaustive sealed pattern matching across all three variants.
        val kinds = response.items.map { item: RowItem ->
            when (item) {
                is MediaItem -> "media:${item.mediaType.value}"
                is NavigationItem -> "navigation:${item.pageId}"
                is ProviderItem -> "provider:${item.pageId}"
            }
        }
        assertEquals(
            listOf("media:movie", "media:tv", "navigation:genre_10749", "provider:provider_8"),
            kinds,
        )

        // filterIsInstance works at runtime (matches published Kotlin guide samples).
        assertEquals(2, response.items.filterIsInstance<MediaItem>().size)
        assertEquals(1, response.items.filterIsInstance<NavigationItem>().size)
        assertEquals(1, response.items.filterIsInstance<ProviderItem>().size)

        val movie = assertIs<MediaItem>(response.items[0])
        assertNull(movie.overview)
        assertNull(movie.logoPath)
        assertEquals(139, movie.runtime)
        assertEquals("MV_550@Lw2rC9sYh5TaB8kF", movie.ref)
        assertEquals("MV_550@Lw2rC9sYh5TaB8kF", movie.refOrId())

        val show = assertIs<MediaItem>(response.items[1])
        assertEquals(MediaItem.MediaType.tv, show.mediaType)
        assertEquals(5, show.numberOfSeasons)
        assertNull(show.ref)
        assertEquals("TV_1396", show.refOrId())

        val nav = assertIs<NavigationItem>(response.items[2])
        assertEquals("genre_10749", nav.pageId)
        assertEquals("https://cdn.example.com/rows/romance-v.jpg", nav.verticalPath?.get("original"))
        assertNull(nav.horizontalPath)
        assertEquals("genre_10749@Ju4nE1oZd6XcV3gP", nav.refOrId())

        val provider = assertIs<ProviderItem>(response.items[3])
        assertEquals("provider_8", provider.pageId)
        assertEquals("https://cdn.example.com/providers/streambox-512.jpg", provider.paths["512"])
        assertEquals("provider_8@Km9pQ2wR4vT6xZ1n", provider.refOrId())

        // Polymorphic round-trip preserves the `type` discriminator and concrete subtypes.
        val reencoded = json.encodeToString(response)
        val roundTripped = json.decodeFromString<GetRowItemsResponse>(reencoded)
        assertEquals(response, roundTripped)

        // Direct MediaItem decode (e.g. Page.hero) still ignores the extra `"type": "media"` key.
        val directHeroJson = """
            {
              "type": "media",
              "id": "MV_550",
              "title": "Fight Club",
              "overview": "An insomniac office worker...",
              "media_type": "movie"
            }
        """.trimIndent()
        val directHero = json.decodeFromString<MediaItem>(directHeroJson)
        assertEquals("MV_550", directHero.id)
        assertEquals(MediaItem.MediaType.movie, directHero.mediaType)
    }
}
