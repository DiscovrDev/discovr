
# TitlePlayback

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **status** | [**PlaybackStatus**](PlaybackStatus.md) |  |  |
| **updatedAt** | [**kotlin.time.Instant**](kotlin.time.Instant.md) | When this state was last updated. |  |
| **progress** | **kotlin.Double** | How far through the movie or episode the viewer is, as a percentage (0–100). &#x60;0&#x60; for &#x60;up_next&#x60; items. |  [optional] |
| **season** | **kotlin.Int** | Season number of the active or up-next episode (TV shows only). |  [optional] |
| **episode** | **kotlin.Int** | Episode number of the active or up-next episode (TV shows only). |  [optional] |
| **reason** | **kotlin.String** | Present when &#x60;status&#x60; is &#x60;\&quot;up_next\&quot;&#x60; to explain why the episode is queued — for example &#x60;\&quot;next_episode\&quot;&#x60; (next episode in the same season) or &#x60;\&quot;next_season\&quot;&#x60; (first episode of the next season). Treat this as an open string and tolerate unknown future values.  |  [optional] |



