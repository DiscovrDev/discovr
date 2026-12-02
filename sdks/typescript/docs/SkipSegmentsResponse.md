
# SkipSegmentsResponse

Skip markers available for a TV episode or movie, ordered chronologically by `start_ms`.

## Properties

Name | Type
------------ | -------------
`mediaId` | string
`season` | number
`episode` | number
`segments` | [Array&lt;SkipSegment&gt;](SkipSegment.md)

## Example

```typescript
import type { SkipSegmentsResponse } from 'discovr'

// TODO: Update the object below with actual values
const example = {
  "mediaId": TV_1396,
  "season": 1,
  "episode": 2,
  "segments": null,
} satisfies SkipSegmentsResponse

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as SkipSegmentsResponse
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


