
# TitlePlayback

The active profile\'s Continue Watching state for a title — either a live resume position (`in_progress`) or the next aired episode of a TV series (`up_next`).

## Properties

Name | Type
------------ | -------------
`status` | [PlaybackStatus](PlaybackStatus.md)
`progress` | number
`season` | number
`episode` | number
`reason` | string
`updatedAt` | Date

## Example

```typescript
import type { TitlePlayback } from 'discovr'

// TODO: Update the object below with actual values
const example = {
  "status": null,
  "progress": 45.5,
  "season": 2,
  "episode": 5,
  "reason": next_episode,
  "updatedAt": 2026-01-15T20:00:00.000Z,
} satisfies TitlePlayback

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as TitlePlayback
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


