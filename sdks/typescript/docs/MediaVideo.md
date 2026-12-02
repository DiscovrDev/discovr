
# MediaVideo

One of a title\'s videos (a trailer, teaser, clip, featurette and so on), as the catalogue lists it. It\'s a link to the video on its site, not a video file. 

## Properties

Name | Type
------------ | -------------
`id` | string
`key` | string
`name` | string
`site` | string
`type` | string
`url` | string
`official` | boolean
`size` | number
`iso6391` | string
`iso31661` | string
`publishedAt` | Date

## Example

```typescript
import type { MediaVideo } from 'discovr'

// TODO: Update the object below with actual values
const example = {
  "id": 5c9294240e0a267cd516835f,
  "key": qtRKdVHc-cE,
  "name": Official Trailer,
  "site": YouTube,
  "type": Trailer,
  "url": https://www.youtube.com/watch?v=qtRKdVHc-cE,
  "official": true,
  "size": 1080,
  "iso6391": en,
  "iso31661": US,
  "publishedAt": 2014-10-02T19:20:22.000Z,
} satisfies MediaVideo

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as MediaVideo
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


