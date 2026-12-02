
# SkipSegmentType

The kind of skippable playback section: - `intro` — opening title sequence or theme song - `recap` — \"previously on...\" summary before the episode starts - `outro` — end credits sequence - `preview` — \"next time on...\" teaser - `post_credits` — mid- or post-credits scene 

## Properties

Name | Type
------------ | -------------

## Example

```typescript
import type { SkipSegmentType } from 'discovr'

// TODO: Update the object below with actual values
const example = {
} satisfies SkipSegmentType

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as SkipSegmentType
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


