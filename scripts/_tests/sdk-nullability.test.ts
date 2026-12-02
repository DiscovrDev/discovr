/**
 * The guard that fails SDK generation when a property the spec lets be `null`
 * comes out non-optional. It reads generated code with regexes, so these tests
 * pin each language's shape — both the fixed form and the broken one the
 * generators emitted for `type: [object, "null"]` before the normalisation.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
	allowsNull,
	findNonOptionalNullables,
	findRequiredNullables,
	markTypeArrayNullables,
} from "../sdk-nullability";

const imageMap = { additionalProperties: { type: "string" } };

const spec = {
	components: {
		schemas: {
			Item: {
				type: "object",
				required: ["poster_path", "overview", "title", "rating"],
				properties: {
					poster_path: { type: ["object", "null"], ...imageMap },
					overview: { type: ["string", "null"] },
					title: { type: "string" },
					rating: { anyOf: [{ $ref: "#/components/schemas/Rating" }, { type: "null" }] },
					backdrop_path: { type: ["object", "null"], ...imageMap },
				},
			},
			Extended: {
				allOf: [
					{ $ref: "#/components/schemas/Item" },
					{ required: ["logo"], properties: { logo: { nullable: true, type: "object" } } },
				],
			},
			Row: {
				oneOf: [{ $ref: "#/components/schemas/Item" }, { $ref: "#/components/schemas/Row" }],
				discriminator: { propertyName: "type" },
			},
		},
	},
};

describe("allowsNull", () => {
	it.each([
		[{ type: ["object", "null"] }, true],
		[{ type: "string", nullable: true }, true],
		[{ anyOf: [{ $ref: "#/X" }, { type: "null" }] }, true],
		[{ oneOf: [{ type: "string" }, { type: ["integer", "null"] }] }, true],
		[{ type: "string" }, false],
		[{ type: ["string", "integer"] }, false],
		[{ anyOf: [{ $ref: "#/X" }] }, false],
	])("%j → %s", (schema, expected) => {
		expect(allowsNull(schema)).toBe(expected);
	});
});

describe("findRequiredNullables", () => {
	it("lists required properties that allow null, including allOf members", () => {
		expect(findRequiredNullables(spec)).toEqual([
			{ schema: "Item", property: "poster_path" },
			{ schema: "Item", property: "overview" },
			{ schema: "Item", property: "rating" },
			{ schema: "Extended", property: "logo" },
			{ schema: "Extended", property: "poster_path", viaComposition: true },
			{ schema: "Extended", property: "overview", viaComposition: true },
			{ schema: "Extended", property: "rating", viaComposition: true },
			{ schema: "Row", property: "poster_path", viaComposition: true },
			{ schema: "Row", property: "overview", viaComposition: true },
			{ schema: "Row", property: "rating", viaComposition: true },
		]);
	});

	it("refuses a spec with no components, rather than passing vacuously", () => {
		expect(() => findRequiredNullables({ openapi: "3.1.0" })).toThrow(/components\.schemas/);
	});

	it("catches transitive inline allOf, split required/properties across allOf, and $ref to nullable schemas", () => {
		const composedSpec = {
			components: {
				schemas: {
					ImageUrls: { type: ["object", "null"], ...imageMap },
					Base: {
						type: "object",
						properties: {
							backdrop_path: { type: ["object", "null"], ...imageMap },
						},
					},
					Extended: {
						allOf: [
							{ $ref: "#/components/schemas/Base" },
							{ required: ["logo"], properties: { logo: { nullable: true, type: "object" } } },
						],
					},
					Wrapper: {
						oneOf: [{ $ref: "#/components/schemas/Extended" }],
					},
					StrictChild: {
						allOf: [{ $ref: "#/components/schemas/Base" }, { required: ["backdrop_path"] }],
					},
					SplitInline: {
						required: ["logo"],
						allOf: [{ properties: { logo: { type: ["object", "null"], ...imageMap } } }],
					},
					RefNullable: {
						type: "object",
						required: ["poster_path"],
						properties: {
							poster_path: { $ref: "#/components/schemas/ImageUrls" },
						},
					},
				},
			},
		};

		expect(findRequiredNullables(composedSpec)).toEqual([
			{ schema: "Extended", property: "logo" },
			{ schema: "Wrapper", property: "logo", viaComposition: true },
			{ schema: "StrictChild", property: "backdrop_path", viaComposition: true },
			{ schema: "SplitInline", property: "logo" },
			{ schema: "RefNullable", property: "poster_path" },
		]);
	});
});

describe("markTypeArrayNullables", () => {
	it("adds x-nullable beside every type array that includes null, at any depth", () => {
		const copy = structuredClone(spec);
		markTypeArrayNullables(copy);
		const props = copy.components.schemas.Item.properties as Record<
			string,
			Record<string, unknown>
		>;
		expect(props.poster_path["x-nullable"]).toBe(true);
		expect(props.overview["x-nullable"]).toBe(true);
		expect(props.backdrop_path["x-nullable"]).toBe(true);
		expect(props.title["x-nullable"]).toBeUndefined();
		expect(props.rating["x-nullable"]).toBeUndefined();
	});

	it("recurses through arrays and preserves an explicit x-nullable value", () => {
		const doc = {
			oneOf: [
				{ type: ["object", "null"], ...imageMap },
				{ type: ["string", "null"], "x-nullable": false },
			],
		};
		markTypeArrayNullables(doc);
		expect((doc.oneOf[0] as Record<string, unknown>)["x-nullable"]).toBe(true);
		expect((doc.oneOf[1] as Record<string, unknown>)["x-nullable"]).toBe(false);
	});
});

describe("findNonOptionalNullables", () => {
	const required = [
		{ schema: "Item", property: "poster_path" },
		{ schema: "Item", property: "overview" },
	];
	let dir: string;
	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "sdk-nullability-"));
	});
	afterEach(() => {
		rmSync(dir, { recursive: true, force: true });
	});

	const kotlin = (posterType: string) => `
data class Item (
    @SerialName(value = "poster_path") @Required val posterPath: ${posterType},
    @SerialName(value = "overview") @Required val overview: kotlin.String?,
    @SerialName(value = "title") @Required val title: kotlin.String
)`;

	const swift = (posterType: string) => `
public struct Item: Sendable, Codable {
    public var posterPath: ${posterType}
    public var overview: String?
    public enum CodingKeys: String, CodingKey, CaseIterable {
        case posterPath = "poster_path"
        case overview
    }
}`;

	const typescript = (posterType: string) => `
export interface Item {
    posterPath: ${posterType};
    overview: string | null;
}
export function ItemFromJSONTyped(json: any, ignoreDiscriminator: boolean): Item {
    return {
        'posterPath': json['poster_path'],
        'overview': json['overview'],
    };
}`;

	it.each([
		["kotlin", "Item.kt", kotlin, "kotlin.collections.Map<kotlin.String, kotlin.String>"],
		["swift6", "Item.swift", swift, "[String: String]"],
		["typescript-fetch", "Item.ts", typescript, "{ [key: string]: string; }"],
	] as const)(
		"%s: flags a non-optional map and passes once it is optional",
		(generator, file, model, broken) => {
			writeFileSync(join(dir, file), model(broken));
			expect(findNonOptionalNullables(generator, dir, required)).toEqual([
				{ generator, schema: "Item", property: "poster_path", emitted: broken },
			]);

			const fixed = generator === "typescript-fetch" ? `${broken} | null` : `${broken}?`;
			writeFileSync(join(dir, file), model(fixed));
			expect(findNonOptionalNullables(generator, dir, required)).toEqual([]);
		},
	);

	it("reads a Kotlin optional with a default value", () => {
		writeFileSync(
			join(dir, "Item.kt"),
			`@SerialName(value = "poster_path") val posterPath: kotlin.collections.Map<kotlin.String, kotlin.String>? = null,`,
		);
		expect(
			findNonOptionalNullables("kotlin", dir, [{ schema: "Item", property: "poster_path" }]),
		).toEqual([]);
	});

	it("throws when the model or the field is missing, so the check cannot pass silently", () => {
		expect(() => findNonOptionalNullables("swift6", dir, required)).toThrow(
			/Expected swift6 model/,
		);
		writeFileSync(join(dir, "Item.swift"), "public struct Item {}");
		expect(() => findNonOptionalNullables("swift6", dir, required)).toThrow(
			/Could not find Item\.poster_path/,
		);
	});

	it("checks a field reached through composition where the model declares it, and skips it where not", () => {
		// Kotlin's oneOf sealed class declares the members' fields; this is the
		// `RowItem.overview: String` the generator emitted before the fix.
		const composed = [{ schema: "Row", property: "overview", viaComposition: true as const }];
		writeFileSync(
			join(dir, "Row.kt"),
			`@SerialName(value = "overview") @Required abstract val overview: kotlin.String`,
		);
		expect(findNonOptionalNullables("kotlin", dir, composed)).toEqual([
			{ generator: "kotlin", schema: "Row", property: "overview", emitted: "kotlin.String" },
		]);
		// Swift's oneOf enum declares none of them.
		writeFileSync(join(dir, "Row.swift"), "public enum Row { case typeItem(Item) }");
		expect(findNonOptionalNullables("swift6", dir, composed)).toEqual([]);
	});

	it("throws for a generator it has no reader for", () => {
		expect(() => findNonOptionalNullables("dart", dir, required)).toThrow(/No nullability reader/);
	});

	it("reads Kotlin backtick-escaped identifiers and var properties", () => {
		writeFileSync(
			join(dir, "Payload.kt"),
			`data class Payload (
    @SerialName(value = "value") @Required val \`value\`: kotlin.String,
    @SerialName(value = "note") @Required var note: kotlin.String?
)`,
		);
		expect(
			findNonOptionalNullables("kotlin", dir, [
				{ schema: "Payload", property: "value" },
				{ schema: "Payload", property: "note" },
			]),
		).toEqual([
			{ generator: "kotlin", schema: "Payload", property: "value", emitted: "kotlin.String" },
		]);
	});

	it("scopes Swift CodingKeys lookup so nested enums cannot shadow properties, and handles backticks", () => {
		writeFileSync(
			join(dir, "Sample.swift"),
			`public struct Sample: Sendable, Codable {
    public enum Kind: String, Sendable, Codable {
        case rating = "rating"
    }
    public var someRating: String
    public var \`type\`: String?
    public enum CodingKeys: String, CodingKey, CaseIterable {
        case someRating = "rating"
        case \`type\` = "type"
    }
}`,
		);
		expect(
			findNonOptionalNullables("swift6", dir, [
				{ schema: "Sample", property: "rating" },
				{ schema: "Sample", property: "type" },
			]),
		).toEqual([{ generator: "swift6", schema: "Sample", property: "rating", emitted: "String" }]);
	});

	it("reads TypeScript readonly interface properties", () => {
		writeFileSync(
			join(dir, "ReadOnlyItem.ts"),
			`export interface ReadOnlyItem {
    readonly posterPath: { [key: string]: string; };
    readonly overview: string | null;
}
export function ReadOnlyItemFromJSONTyped(json: any, ignoreDiscriminator: boolean): ReadOnlyItem {
    return {
        'posterPath': json['poster_path'],
        'overview': json['overview'],
    };
}`,
		);
		expect(
			findNonOptionalNullables("typescript-fetch", dir, [
				{ schema: "ReadOnlyItem", property: "poster_path" },
				{ schema: "ReadOnlyItem", property: "overview" },
			]),
		).toEqual([
			{
				generator: "typescript-fetch",
				schema: "ReadOnlyItem",
				property: "poster_path",
				emitted: "{ [key: string]: string; }",
			},
		]);
	});
});
