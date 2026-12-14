/**
 * List items whose artwork is `null`. The API sends `null` for `poster_path`
 * and `backdrop_path` when it can't fetch the title's record, and the fields are
 * required, so the model's type has to admit `null` — the Swift and Kotlin
 * SDKs, generated from the same schema, failed to decode the whole list when it
 * didn't. The type-level checks fail compilation (ts-jest type-checks) if the
 * generated field ever loses `| null` again; the Kotlin and Swift
 * `_ContractDecodeTest` decode the same payloads.
 */
import {
	PlaybackListResponseFromJSON,
	SkipSegmentsResponseFromJSON,
	TitleListResponseFromJSON,
	type PlaybackItem,
	type SkipSegment,
	type SkipSegmentsResponse,
	type TitleListItem,
} from "../models/index";

type AdmitsNull<T> = null extends T ? true : false;
const titleArtworkAdmitsNull: [
	AdmitsNull<TitleListItem["posterPath"]>,
	AdmitsNull<TitleListItem["backdropPath"]>,
] = [true, true];
const playbackArtworkAdmitsNull: [
	AdmitsNull<PlaybackItem["posterPath"]>,
	AdmitsNull<PlaybackItem["backdropPath"]>,
	AdmitsNull<PlaybackItem["runtime"]>,
] = [true, true, true];
const skipSegmentNullablesAdmitNull: [
	AdmitsNull<SkipSegment["endMs"]>,
	AdmitsNull<SkipSegmentsResponse["season"]>,
	AdmitsNull<SkipSegmentsResponse["episode"]>,
] = [true, true, true];
// Negative control: fails compilation if `strictNullChecks` is ever turned off
// in Jest's ts-jest config, which would otherwise make `AdmitsNull` vacuously true.
const nonNullableRejectsNull: [
	AdmitsNull<TitleListItem["title"]>,
	AdmitsNull<PlaybackItem["title"]>,
	AdmitsNull<SkipSegment["startMs"]>,
] = [false, false, false];

describe("list items with null artwork", () => {
	it("types poster_path and backdrop_path as nullable", () => {
		expect(titleArtworkAdmitsNull).toEqual([true, true]);
		expect(playbackArtworkAdmitsNull).toEqual([true, true, true]);
		expect(skipSegmentNullablesAdmitNull).toEqual([true, true, true]);
		expect(nonNullableRejectsNull).toEqual([false, false, false]);
	});

	it("decodes a TitleListResponse", () => {
		const response = TitleListResponseFromJSON({
			items: [
				{
					id: "MV_550",
					ref: "MV_550@Pc1tD7vKj3NxU6eO",
					mediaType: "movie",
					title: "Fight Club",
					poster_path: null,
					backdrop_path: null,
					rating: null,
					watchlist: true,
					updatedAt: "2026-01-15T20:00:00.000Z",
				},
				{
					id: "TV_1396",
					mediaType: "tv",
					title: "Breaking Bad",
					poster_path: { w185: "https://cdn.example.com/w185/bb.jpg" },
					backdrop_path: null,
					watchlist: false,
					updatedAt: "2026-01-14T20:00:00.000Z",
				},
			],
			hasMore: false,
		});

		expect(response.items).toHaveLength(2);
		expect(response.items[0].posterPath).toBeNull();
		expect(response.items[0].backdropPath).toBeNull();
		expect(response.items[1].posterPath?.w185).toBe("https://cdn.example.com/w185/bb.jpg");
		expect(response.items[1].backdropPath).toBeNull();
	});

	it("decodes a PlaybackListResponse", () => {
		const response = PlaybackListResponseFromJSON({
			items: [
				{
					id: "MV_550",
					mediaType: "movie",
					status: "in_progress",
					title: "Fight Club",
					poster_path: null,
					backdrop_path: null,
					runtime: 139,
					progress: 42.5,
					createdAt: "2026-01-15T20:00:00.000Z",
				},
				{
					id: "TV_1396",
					mediaType: "tv",
					status: "up_next",
					title: "Breaking Bad",
					poster_path: null,
					backdrop_path: null,
					runtime: null,
					progress: 0,
					season: 2,
					episode: 1,
					createdAt: "2026-01-15T20:00:00.000Z",
					reason: "next_season",
				},
			],
			hasMore: false,
		});

		expect(response.items).toHaveLength(2);
		expect(response.items[0].status).toBe("in_progress");
		expect(response.items[0].posterPath).toBeNull();
		expect(response.items[0].backdropPath).toBeNull();
		expect(response.items[0].runtime).toBe(139);
		expect(response.items[1].status).toBe("up_next");
		expect(response.items[1].posterPath).toBeNull();
		expect(response.items[1].backdropPath).toBeNull();
		expect(response.items[1].runtime).toBeUndefined();
		expect(response.items[1].season).toBe(2);
		expect(response.items[1].reason).toBe("next_season");
	});

	it("decodes a SkipSegmentsResponse with null end_ms and movie null season/episode", () => {
		const tv = SkipSegmentsResponseFromJSON({
			media_id: "TV_1396",
			season: 1,
			episode: 2,
			segments: [
				{ type: "intro", start_ms: 82000, end_ms: 145000 },
				{ type: "outro", start_ms: 2740000, end_ms: null },
			],
		});
		expect(tv.mediaId).toBe("TV_1396");
		expect(tv.season).toBe(1);
		expect(tv.episode).toBe(2);
		expect(tv.segments).toHaveLength(2);
		expect(tv.segments[0].endMs).toBe(145000);
		expect(tv.segments[1].type).toBe("outro");
		expect(tv.segments[1].endMs).toBeNull();

		const movie = SkipSegmentsResponseFromJSON({
			media_id: "MV_533535",
			season: null,
			episode: null,
			segments: [{ type: "post_credits", start_ms: 7200000, end_ms: null }],
		});
		expect(movie.season).toBeNull();
		expect(movie.episode).toBeNull();
		expect(movie.segments[0].type).toBe("post_credits");
		expect(movie.segments[0].endMs).toBeNull();
	});
});
