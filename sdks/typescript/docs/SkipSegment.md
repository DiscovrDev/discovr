
# SkipSegment

A single timestamped skip marker for a playback session.

## Properties

Name | Type
------------ | -------------
`type` | [SkipSegmentType](SkipSegmentType.md)
`startMs` | number
`endMs` | number

## Example

```typescript
import type { SkipSegment } from 'discovr'

// TODO: Update the object below with actual values
const example = {
  "type": null,
  "startMs": 82000,
  "endMs": 145000,
} satisfies SkipSegment

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as SkipSegment
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


