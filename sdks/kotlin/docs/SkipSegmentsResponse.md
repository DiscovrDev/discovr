
# SkipSegmentsResponse

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **mediaId** | **kotlin.String** | Canonical identifier of the title (&#x60;TV_&lt;id&gt;&#x60; or &#x60;MV_&lt;id&gt;&#x60;). |  |
| **season** | **kotlin.Int** | Season number for TV episodes, or &#x60;null&#x60; for movies. |  |
| **episode** | **kotlin.Int** | Episode number for TV episodes, or &#x60;null&#x60; for movies. |  |
| **segments** | [**kotlin.collections.List&lt;SkipSegment&gt;**](SkipSegment.md) | Chronologically ordered skip markers for this title. Empty when no markers are available. |  |



