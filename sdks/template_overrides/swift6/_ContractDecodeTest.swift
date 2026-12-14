@testable import Discovr
import XCTest

/// Verifies the Swift SDK decodes the API's contract shapes cleanly —
/// specifically nullable dates (A2 / D11: an unreleased title has `null`
/// instead of `""`), renamed types (`TitleState`, `TitlePlayback`, `Genre`, `EpisodeRef`),
/// typed episode credits (`EpisodeCrewMember`, `EpisodeGuestStar`), and list
/// items whose artwork is `null` (the API sends `null` when it can't fetch the
/// title's record; one non-optional field used to fail the whole list).
final class ContractDecodeTest: XCTestCase {
    private let helper = CodableHelper()

    private func decode<T: Decodable>(_ type: T.Type, json: String) throws -> T {
        let data = Data(json.utf8)
        return try helper.jsonDecoder.decode(type, from: data)
    }

    func testSearchResponseDecodesNullReleaseAndAirDates() throws {
        let json = """
        {
          "page": 1,
          "has_more": true,
          "results": [
            {
              "id": "MV_438631",
              "tmdb_id": 438631,
              "media_type": "movie",
              "title": "Dune: Messiah",
              "original_title": "Dune: Messiah",
              "overview": null,
              "poster_path": null,
              "backdrop_path": null,
              "release_date": null,
              "popularity": 88.2,
              "vote_average": 0,
              "vote_count": 0
            },
            {
              "id": "TV_90228",
              "tmdb_id": 90228,
              "media_type": "tv",
              "name": "Dune: Prophecy",
              "original_name": "Dune: Prophecy",
              "overview": null,
              "poster_path": null,
              "backdrop_path": null,
              "first_air_date": null,
              "popularity": 64.1,
              "vote_average": 7.2,
              "vote_count": 420
            },
            {
              "id": "137427",
              "tmdb_id": 137427,
              "media_type": "person",
              "name": "Denis Villeneuve",
              "popularity": 31.4,
              "profile_path": null,
              "known_for_department": "Directing",
              "known_for": [
                {
                  "id": "MV_123456",
                  "tmdb_id": 123456,
                  "media_type": "movie",
                  "title": "Untitled Sci-Fi Project",
                  "overview": null,
                  "poster_path": null,
                  "backdrop_path": null,
                  "release_date": null,
                  "vote_average": 0
                }
              ]
            }
          ]
        }
        """

        let response = try decode(SearchResponse.self, json: json)
        XCTAssertEqual(response.results.count, 3)
        XCTAssertNil(response.results[0].releaseDate)
        XCTAssertNil(response.results[1].firstAirDate)
        XCTAssertNil(response.results[2].knownFor?.first?.releaseDate)
    }

    func testMediaResponseDecodesSharedGenreAndNullDates() throws {
        let json = """
        {
          "id": "MV_438631",
          "media_type": "movie",
          "movie": {
            "id": "MV_438631",
            "tmdb_id": 438631,
            "title": "Dune: Messiah",
            "original_title": "Dune: Messiah",
            "overview": null,
            "poster_path": null,
            "backdrop_path": null,
            "release_date": null,
            "runtime": null,
            "vote_average": 0,
            "vote_count": 0,
            "popularity": 50.0,
            "genres": [{ "tmdb_id": 878, "name": "Science Fiction" }],
            "tagline": null,
            "status": "Planned",
            "budget": 0,
            "revenue": 0,
            "homepage": null,
            "imdb_id": null
          },
          "watch_providers": []
        }
        """

        let response = try decode(MediaResponse.self, json: json)
        XCTAssertNil(response.movie?.releaseDate)
        let genres: [Genre]? = response.movie?.genres
        XCTAssertEqual(genres?.first?.tmdbId, 878)
        XCTAssertEqual(genres?.first?.name, "Science Fiction")
    }

    func testSeasonDetailsDecodesStringShowIdAndTypedCredits() throws {
        let json = """
        {
          "show_id": "TV_1396",
          "show_tmdb_id": 1396,
          "id": 3572,
          "season_tmdb_id": 3572,
          "name": "Season 1",
          "overview": null,
          "poster_path": null,
          "season_number": 1,
          "air_date": null,
          "episodes": [
            {
              "episode_tmdb_id": 62085,
              "episode_number": 1,
              "name": "Pilot",
              "overview": null,
              "still_path": null,
              "air_date": null,
              "runtime": 58,
              "season_number": 1,
              "show_id": "TV_1396",
              "production_code": null,
              "vote_average": 8.3,
              "vote_count": 350,
              "crew": [
                {
                  "tmdb_id": 66633,
                  "name": "Vince Gilligan",
                  "job": "Director",
                  "department": "Directing",
                  "profile_path": null
                }
              ],
              "guest_stars": [
                {
                  "tmdb_id": 14329,
                  "name": "John Koyama",
                  "character": "Emilio Koyama",
                  "order": 1,
                  "profile_path": null
                }
              ]
            }
          ]
        }
        """

        let season = try decode(SeasonDetailsResponse.self, json: json)
        XCTAssertNil(season.airDate)
        XCTAssertEqual(season.episodes.first?.showId, "TV_1396")
        XCTAssertNil(season.episodes.first?.airDate)
        let crew: [EpisodeCrewMember]? = season.episodes.first?.crew
        let guests: [EpisodeGuestStar]? = season.episodes.first?.guestStars
        XCTAssertEqual(crew?.first?.name, "Vince Gilligan")
        XCTAssertEqual(guests?.first?.character, "Emilio Koyama")
    }

    func testTitleStateDecodesTitlePlaybackAndEpisodeRefEncodes() throws {
        let json = """
        {
          "mediaId": "TV_1396",
          "mediaType": "tv",
          "rating": "liked",
          "watchlist": false,
          "watched": true,
          "completed": false,
          "completedSeasons": [1],
          "episodes": { "1": [1, 2] },
          "plays": 2,
          "playback": {
            "status": "in_progress",
            "updatedAt": "2026-01-02T00:00:00.000Z",
            "progress": 42.5,
            "season": 1,
            "episode": 3
          }
        }
        """

        let state = try decode(TitleState.self, json: json)
        XCTAssertEqual(state.rating, .liked)
        let progress: TitlePlayback? = state.playback
        XCTAssertEqual(progress?.status, .inProgress)
        XCTAssertEqual(progress?.progress, 42.5)
        XCTAssertEqual(progress?.season, 1)

        let ref = EpisodeRef(season: 2, episode: 5)
        XCTAssertEqual(ref.season, 2)
        XCTAssertEqual(ref.episode, 5)
    }

    func testTitleListResponseDecodesNullArtwork() throws {
        let json = """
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
        """

        let response = try decode(TitleListResponse.self, json: json)
        XCTAssertEqual(response.items.count, 2)
        XCTAssertNil(response.items[0].posterPath)
        XCTAssertNil(response.items[0].backdropPath)
        XCTAssertEqual(response.items[1].posterPath?["w185"], "https://cdn.example.com/w185/bb.jpg")
        XCTAssertNil(response.items[1].backdropPath)
    }

    func testPlaybackListResponseDecodesNullArtwork() throws {
        let json = """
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
        """

        let response = try decode(PlaybackListResponse.self, json: json)
        XCTAssertEqual(response.items.count, 2)
        XCTAssertEqual(response.items[0].status, .inProgress)
        XCTAssertNil(response.items[0].posterPath)
        XCTAssertNil(response.items[0].backdropPath)
        XCTAssertEqual(response.items[0].runtime, 139)
        XCTAssertEqual(response.items[1].status, .upNext)
        XCTAssertNil(response.items[1].posterPath)
        XCTAssertNil(response.items[1].backdropPath)
        XCTAssertNil(response.items[1].runtime)
        XCTAssertEqual(response.items[1].season, 2)
        XCTAssertEqual(response.items[1].reason, "next_season")
    }

    func testSkipSegmentsResponseDecodesNullEndMsAndMovieNullSeasonEpisode() throws {
        let tvJson = """
        {
          "media_id": "TV_1396",
          "season": 1,
          "episode": 2,
          "segments": [
            { "type": "intro", "start_ms": 82000, "end_ms": 145000 },
            { "type": "outro", "start_ms": 2740000, "end_ms": null }
          ]
        }
        """
        let tv = try decode(SkipSegmentsResponse.self, json: tvJson)
        XCTAssertEqual(tv.mediaId, "TV_1396")
        XCTAssertEqual(tv.season, 1)
        XCTAssertEqual(tv.episode, 2)
        XCTAssertEqual(tv.segments.count, 2)
        XCTAssertEqual(tv.segments[0].type, .intro)
        XCTAssertEqual(tv.segments[0].endMs, 145000)
        XCTAssertEqual(tv.segments[1].type, .outro)
        XCTAssertNil(tv.segments[1].endMs)

        let movieJson = """
        {
          "media_id": "MV_533535",
          "season": null,
          "episode": null,
          "segments": [
            { "type": "post_credits", "start_ms": 7200000, "end_ms": null }
          ]
        }
        """
        let movie = try decode(SkipSegmentsResponse.self, json: movieJson)
        XCTAssertEqual(movie.mediaId, "MV_533535")
        XCTAssertNil(movie.season)
        XCTAssertNil(movie.episode)
        XCTAssertEqual(movie.segments[0].type, .postCredits)
        XCTAssertNil(movie.segments[0].endMs)
    }
}
