
# MediaVideo

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** | The video&#39;s catalogue id. |  |
| **key** | **kotlin.String** | The video&#39;s id on its site. For YouTube, the part after &#x60;watch?v&#x3D;&#x60;. |  |
| **name** | **kotlin.String** | The video&#39;s title. |  |
| **site** | **kotlin.String** | Where the video is hosted, such as &#x60;YouTube&#x60; or &#x60;Vimeo&#x60;. Other values may appear. |  |
| **type** | **kotlin.String** | What kind of video it is, such as &#x60;Trailer&#x60;, &#x60;Teaser&#x60;, &#x60;Clip&#x60;, &#x60;Featurette&#x60;, &#x60;Behind the Scenes&#x60; or &#x60;Bloopers&#x60;. Other values may appear, so treat unknown ones as extras. |  |
| **url** | **kotlin.String** | The video&#39;s watch page. &#x60;null&#x60; for a site other than YouTube or Vimeo. |  |
| **official** | **kotlin.Boolean** | Whether the video was published by the title&#39;s studio or network. |  |
| **propertySize** | **kotlin.Int** | The video&#39;s highest resolution, in lines, such as &#x60;1080&#x60; or &#x60;2160&#x60;. |  |
| **iso6391** | **kotlin.String** | The video&#39;s language (ISO 639-1). |  |
| **iso31661** | **kotlin.String** | The country the video was released for (ISO 3166-1). |  |
| **publishedAt** | [**kotlin.time.Instant**](kotlin.time.Instant.md) | When the video was published. |  |



