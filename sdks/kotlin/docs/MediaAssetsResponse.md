
# MediaAssetsResponse

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **poster** | **kotlin.collections.Map&lt;kotlin.String, kotlin.String&gt;** | Best poster image URLs keyed by width bucket (&#x60;w45&#x60;, &#x60;w92&#x60;, &#x60;w154&#x60;, &#x60;w185&#x60;, &#x60;w300&#x60;, &#x60;w342&#x60;, &#x60;w500&#x60;, &#x60;w780&#x60;, &#x60;w1280&#x60;, &#x60;original&#x60;), or null if no poster is available. |  [optional] |
| **backdrop** | **kotlin.collections.Map&lt;kotlin.String, kotlin.String&gt;** | Best backdrop image URLs keyed by width bucket (&#x60;w45&#x60;, &#x60;w92&#x60;, &#x60;w154&#x60;, &#x60;w185&#x60;, &#x60;w300&#x60;, &#x60;w342&#x60;, &#x60;w500&#x60;, &#x60;w780&#x60;, &#x60;w1280&#x60;, &#x60;original&#x60;), or null if no backdrop is available. |  [optional] |
| **logo** | **kotlin.collections.Map&lt;kotlin.String, kotlin.String&gt;** | Best title logo (English preferred) URLs keyed by width bucket (&#x60;w45&#x60;, &#x60;w92&#x60;, &#x60;w154&#x60;, &#x60;w185&#x60;, &#x60;w300&#x60;, &#x60;w342&#x60;, &#x60;w500&#x60;, &#x60;w780&#x60;, &#x60;w1280&#x60;, &#x60;original&#x60;), or null if no logo is available. |  [optional] |
| **videos** | [**kotlin.collections.List&lt;MediaVideo&gt;**](MediaVideo.md) | The title&#39;s videos, in the catalogue&#39;s order (at most 20). Empty when it has none. The order isn&#39;t a ranking: pick the one you want by &#x60;type&#x60;, &#x60;official&#x60;, &#x60;iso_639_1&#x60; or &#x60;published_at&#x60;.  |  [optional] |



