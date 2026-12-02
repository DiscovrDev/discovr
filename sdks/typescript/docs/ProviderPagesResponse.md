
# ProviderPagesResponse

Ordered list of streaming-service pages for the account\'s saved providers.

## Properties

Name | Type
------------ | -------------
`items` | [Array&lt;ProviderItem&gt;](ProviderItem.md)

## Example

```typescript
import type { ProviderPagesResponse } from 'discovr'

// TODO: Update the object below with actual values
const example = {
  "items": null,
} satisfies ProviderPagesResponse

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as ProviderPagesResponse
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


