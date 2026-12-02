# SkipSegmentsResponse

## Properties
Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**mediaId** | **String** | Canonical identifier of the title (&#x60;TV_&lt;id&gt;&#x60; or &#x60;MV_&lt;id&gt;&#x60;). | 
**season** | **Int** | Season number for TV episodes, or &#x60;null&#x60; for movies. | 
**episode** | **Int** | Episode number for TV episodes, or &#x60;null&#x60; for movies. | 
**segments** | [SkipSegment] | Chronologically ordered skip markers for this title. Empty when no markers are available. | 

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


