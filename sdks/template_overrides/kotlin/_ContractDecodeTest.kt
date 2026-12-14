package api.discovr

import api.discovr.infrastructure.ApiClient
import api.discovr.models.PlaybackListResponse
import api.discovr.models.PlaybackStatus
import api.discovr.models.SkipSegmentType
import api.discovr.models.SkipSegmentsResponse
import api.discovr.models.TitleListResponse
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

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
}
