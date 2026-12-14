
# PlaybackItem

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** | The DiscovrID (&#x60;TV_&lt;number&gt;&#x60; or &#x60;MV_&lt;number&gt;&#x60;). |  |
| **mediaType** | [**inline**](#MediaType) | The type of media. |  |
| **status** | [**PlaybackStatus**](PlaybackStatus.md) |  |  |
| **title** | **kotlin.String** | The title of the media. |  |
| **posterPath** | **kotlin.collections.Map&lt;kotlin.String, kotlin.String&gt;** | Poster image URLs keyed by width bucket (&#x60;w45&#x60;, &#x60;w92&#x60;, &#x60;w154&#x60;, &#x60;w185&#x60;, &#x60;w300&#x60;, &#x60;w342&#x60;, &#x60;w500&#x60;, &#x60;w780&#x60;, &#x60;w1280&#x60;, &#x60;original&#x60;). |  |
| **backdropPath** | **kotlin.collections.Map&lt;kotlin.String, kotlin.String&gt;** | Backdrop image URLs keyed by width bucket (&#x60;w45&#x60;, &#x60;w92&#x60;, &#x60;w154&#x60;, &#x60;w185&#x60;, &#x60;w300&#x60;, &#x60;w342&#x60;, &#x60;w500&#x60;, &#x60;w780&#x60;, &#x60;w1280&#x60;, &#x60;original&#x60;). |  |
| **createdAt** | [**kotlin.time.Instant**](kotlin.time.Instant.md) | ISO 8601 timestamp indicating when the item was first added to Continue Watching. |  |
| **ref** | **kotlin.String** | This item&#39;s &#x60;id&#x60; with the list it came from attached.  Prefer it wherever you&#39;d pass this item&#39;s &#x60;id&#x60; onward — opening its detail screen, scrobbling it, or removing it from Continue Watching. A bare &#x60;id&#x60; always works; &#x60;ref&#x60; is never required.  |  [optional] |
| **logoPath** | **kotlin.collections.Map&lt;kotlin.String, kotlin.String&gt;** | Title logo image URLs (English preferred) keyed by width bucket (&#x60;w45&#x60;, &#x60;w92&#x60;, &#x60;w154&#x60;, &#x60;w185&#x60;, &#x60;w300&#x60;, &#x60;w342&#x60;, &#x60;w500&#x60;, &#x60;w780&#x60;, &#x60;w1280&#x60;, &#x60;original&#x60;). &#x60;null&#x60; when the title has no logo, or the catalogue couldn&#39;t be reached. |  [optional] |
| **episodeImage** | **kotlin.collections.Map&lt;kotlin.String, kotlin.String&gt;** | Episode still image URLs keyed by width bucket. Only present for episode-level playback items. |  [optional] |
| **episodeTitle** | **kotlin.String** | The title of the episode (only present for episode-level playback items). |  [optional] |
| **runtime** | **kotlin.Int** | Running time in whole minutes (the movie&#39;s runtime for movies, or the episode&#39;s runtime for episode-level TV items), or &#x60;null&#x60; when unknown. |  [optional] |
| **progress** | **kotlin.Double** | Playback progress percentage (0–100). |  [optional] |
| **updatedAt** | [**kotlin.time.Instant**](kotlin.time.Instant.md) | ISO 8601 timestamp indicating when playback was last updated. |  [optional] |
| **season** | **kotlin.Int** | Season number (only for TV shows). |  [optional] |
| **episode** | **kotlin.Int** | Episode number (only for TV shows). |  [optional] |
| **reason** | **kotlin.String** | Present on &#x60;up_next&#x60; items to explain why the episode is queued — for example &#x60;\&quot;next_episode\&quot;&#x60; (next episode in the same season) or &#x60;\&quot;next_season\&quot;&#x60; (first episode of the next season). Treat this as an open string and tolerate unknown future values.  |  [optional] |


<a id="MediaType"></a>
## Enum: mediaType
| Name | Value |
| ---- | ----- |
| mediaType | movie, tv |



