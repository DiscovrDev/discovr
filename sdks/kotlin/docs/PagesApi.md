# PagesApi

All URIs are relative to *https://api.discovr.media*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**createPage**](PagesApi.md#createPage) | **POST** /pages | Create a recommendation page |
| [**getPage**](PagesApi.md#getPage) | **GET** /pages/{pageId} | Get a page |
| [**listGenrePages**](PagesApi.md#listGenrePages) | **GET** /pages/genres | List genre pages |
| [**listProviderPages**](PagesApi.md#listProviderPages) | **GET** /pages/providers | List provider pages |


<a id="createPage"></a>
# **createPage**
> CreatePageResponse createPage(createPagePayload)

Create a recommendation page

Resolves a set of filters to the page that represents them.  A page&#39;s ID is determined by its filters alone, so the same filters always return the same ID — for every profile, on every device, indefinitely. Call this once and keep the ID.  Creating pages up front for your top-level tabs is cheap.  **Auth tier:** session — send your session token in &#x60;Authorization: Bearer&#x60;. 

### Example
```kotlin
// Import classes:
//import api.discovr.infrastructure.*
//import api.discovr.models.*
import api.discovr.DiscovrClient

// Initialize DiscovrClient (public entry point)
val discovr = DiscovrClient(clientId = "your-client-id", storage = yourAuthStorageImpl)
// Or manually: val discovr = PagesApi(ApiConfig(basePath = "https://api.discovr.media").apply { accessToken = "YOUR TOKEN" })

val createPagePayload : CreatePagePayload =  // CreatePagePayload | 
try {
    val result : CreatePageResponse = discovr.createPage(createPagePayload)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling PagesApi#createPage")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling PagesApi#createPage")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **createPagePayload** | [**CreatePagePayload**](CreatePagePayload.md)|  | [optional] |

### Return type

[**CreatePageResponse**](CreatePageResponse.md)

### Authorization


Configure BearerAuth:
    ApiClient.accessToken = ""

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

<a id="getPage"></a>
# **getPage**
> Page getPage(pageId)

Get a page

Returns a page and its metadata.  Page IDs are stable and permanent. The same ID keeps working across sessions, profiles and devices, so it&#39;s safe in a URL, a bookmark or a deep link.  What changes is the content: recommendations refresh roughly every 30 minutes, and after they do this returns the same page with re-ranked rows. There&#39;s nothing to handle — no error, no ID to swap.  **Auth tier:** session. 

### Example
```kotlin
// Import classes:
//import api.discovr.infrastructure.*
//import api.discovr.models.*
import api.discovr.DiscovrClient

// Initialize DiscovrClient (public entry point)
val discovr = DiscovrClient(clientId = "your-client-id", storage = yourAuthStorageImpl)
// Or manually: val discovr = PagesApi(ApiConfig(basePath = "https://api.discovr.media").apply { accessToken = "YOUR TOKEN" })

val pageId : kotlin.String = pageId_example // kotlin.String | The page to retrieve. Accepts either a page id or the `ref` from the navigation or provider tile you're opening — both resolve to the same page. 
try {
    val result : Page = discovr.getPage(pageId)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling PagesApi#getPage")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling PagesApi#getPage")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **pageId** | **kotlin.String**| The page to retrieve. Accepts either a page id or the &#x60;ref&#x60; from the navigation or provider tile you&#39;re opening — both resolve to the same page.  | |

### Return type

[**Page**](Page.md)

### Authorization


Configure BearerAuth:
    ApiClient.accessToken = ""

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="listGenrePages"></a>
# **listGenrePages**
> GenrePagesResponse listGenrePages(mediaType)

List genre pages

Returns the catalog of genre pages for a media type in stable order.  Each tile carries a permanent &#x60;page_id&#x60; you can open with &#x60;GET /pages/{pageId}&#x60; (or pass the tile directly to &#x60;getPage(tile)&#x60; in the SDK) without loading Home first — useful for deep links, widgets, shortcuts, or Apple TV Top Shelf modes.  Because a genre page differs by media type (\&quot;Romance\&quot; under Movies is distinct from \&quot;Romance\&quot; under Series), pass &#x60;mediaType&#x60; to choose the catalog. Items carry no profile-bound &#x60;ref&#x60;.  **Auth tier:** identity — send your refresh token in &#x60;Authorization: Bearer&#x60;. Works before a profile is selected. 

### Example
```kotlin
// Import classes:
//import api.discovr.infrastructure.*
//import api.discovr.models.*
import api.discovr.DiscovrClient

// Initialize DiscovrClient (public entry point)
val discovr = DiscovrClient(clientId = "your-client-id", storage = yourAuthStorageImpl)
// Or manually: val discovr = PagesApi(ApiConfig(basePath = "https://api.discovr.media").apply { accessToken = "YOUR TOKEN" })

val mediaType : kotlin.String = mediaType_example // kotlin.String | Media type scope for the returned genre pages (`movie`, `tv`, or `all`). Defaults to `all`.
try {
    val result : GenrePagesResponse = discovr.listGenrePages(mediaType)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling PagesApi#listGenrePages")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling PagesApi#listGenrePages")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **mediaType** | **kotlin.String**| Media type scope for the returned genre pages (&#x60;movie&#x60;, &#x60;tv&#x60;, or &#x60;all&#x60;). Defaults to &#x60;all&#x60;. | [optional] [default to MediaType.all] [enum: movie, tv, all] |

### Return type

[**GenrePagesResponse**](GenrePagesResponse.md)

### Authorization


Configure BearerAuth:
    ApiClient.accessToken = ""

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="listProviderPages"></a>
# **listProviderPages**
> ProviderPagesResponse listProviderPages(mediaType, limit)

List provider pages

Returns streaming-service pages for the signed-in account&#39;s saved providers, in saved order.  Each tile carries a permanent &#x60;page_id&#x60; you can open with &#x60;GET /pages/{pageId}&#x60; (or pass the tile directly to &#x60;getPage(tile)&#x60; in the SDK) and square logo URLs in &#x60;paths&#x60;. Returns an empty &#x60;items&#x60; array when the account has no saved streaming services.  **Auth tier:** identity — send your refresh token in &#x60;Authorization: Bearer&#x60;. Works before a profile is selected. 

### Example
```kotlin
// Import classes:
//import api.discovr.infrastructure.*
//import api.discovr.models.*
import api.discovr.DiscovrClient

// Initialize DiscovrClient (public entry point)
val discovr = DiscovrClient(clientId = "your-client-id", storage = yourAuthStorageImpl)
// Or manually: val discovr = PagesApi(ApiConfig(basePath = "https://api.discovr.media").apply { accessToken = "YOUR TOKEN" })

val mediaType : kotlin.String = mediaType_example // kotlin.String | Media type filter applied to each returned provider page (`movie`, `tv`, or `all`). Defaults to `all`.
val limit : kotlin.Int = 56 // kotlin.Int | Maximum number of provider pages to return (1–50, default 20).
try {
    val result : ProviderPagesResponse = discovr.listProviderPages(mediaType, limit)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling PagesApi#listProviderPages")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling PagesApi#listProviderPages")
    e.printStackTrace()
}
```

### Parameters
| **mediaType** | **kotlin.String**| Media type filter applied to each returned provider page (&#x60;movie&#x60;, &#x60;tv&#x60;, or &#x60;all&#x60;). Defaults to &#x60;all&#x60;. | [optional] [default to MediaType.all] [enum: movie, tv, all] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **limit** | **kotlin.Int**| Maximum number of provider pages to return (1–50, default 20). | [optional] [default to 20] |

### Return type

[**ProviderPagesResponse**](ProviderPagesResponse.md)

### Authorization


Configure BearerAuth:
    ApiClient.accessToken = ""

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

