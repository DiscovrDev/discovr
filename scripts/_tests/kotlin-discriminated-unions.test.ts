/**
 * Tests for the Kotlin discriminated `oneOf` post-processor.
 *
 * openapi-generator 7.17 emits a `sealed class` with `@JsonClassDiscriminator`
 * for discriminated `oneOf` schemas (e.g. `RowItem`) while leaving the variant
 * `data class`es disconnected with no supertype. These tests verify discovery,
 * common-property promotion, supertype wiring, idempotency, and loud failure on
 * unexpected shapes.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
	extractKotlinConstructorProperties,
	findDiscriminatedOneOfUnions,
	fixKotlinDiscriminatedUnions,
} from "../kotlin-discriminated-unions";

const sampleSpec = {
	components: {
		schemas: {
			MediaItem: { type: "object" },
			NavigationItem: { type: "object" },
			ProviderItem: { type: "object" },
			RowItem: {
				description: "A row item can be a MediaItem, NavigationItem, or ProviderItem.",
				oneOf: [
					{ $ref: "#/components/schemas/MediaItem" },
					{ $ref: "#/components/schemas/NavigationItem" },
					{ $ref: "#/components/schemas/ProviderItem" },
				],
				discriminator: {
					propertyName: "type",
					mapping: {
						media: "#/components/schemas/MediaItem",
						navigation: "#/components/schemas/NavigationItem",
						provider: "#/components/schemas/ProviderItem",
					},
				},
			},
			// Undiscriminated oneOf should be left alone.
			DeviceCodePollResponse: {
				oneOf: [
					{ $ref: "#/components/schemas/MediaItem" },
					{ $ref: "#/components/schemas/NavigationItem" },
				],
			},
		},
	},
};

const brokenRowItemKt = `package api.discovr.models

import kotlinx.serialization.*
import kotlinx.serialization.json.JsonClassDiscriminator

@Serializable
@OptIn(ExperimentalSerializationApi::class)
@JsonClassDiscriminator(discriminator = "type")
sealed class RowItem {
    @SerialName(value = "id") @Required abstract val id: kotlin.String
    @SerialName(value = "paths") @Required abstract val paths: kotlin.collections.Map<kotlin.String, kotlin.String>
}
`;

const mediaItemKt = `package api.discovr.models

import kotlinx.serialization.*

@Serializable

@SerialName(value = "media")
data class MediaItem (

    /* Unique id */
    @SerialName(value = "id") @Required val id: kotlin.String,

    /* Title (with parens in comment) */
    @SerialName(value = "title") @Required val title: kotlin.String,

    /* Synopsis */
    @SerialName(value = "overview") @Required val overview: kotlin.String?,

    /* Optional ref */
    @SerialName(value = "ref") val ref: kotlin.String? = null

) {

    @Serializable
    enum class MediaType(val value: kotlin.String) {
        @SerialName(value = "movie") movie("movie");
    }

}
`;

const navigationItemKt = `package api.discovr.models

import kotlinx.serialization.*

@Serializable

@SerialName(value = "navigation")
data class NavigationItem (

    /* Unique id */
    @SerialName(value = "id") @Required val id: kotlin.String,

    /* Title */
    @SerialName(value = "title") @Required val title: kotlin.String,

    /* Target page */
    @SerialName(value = "page_id") @Required val pageId: kotlin.String,

    /* Optional ref */
    @SerialName(value = "ref") val ref: kotlin.String? = null

) {


}
`;

const providerItemKt = `package api.discovr.models

import kotlinx.serialization.*

@Serializable

@SerialName(value = "provider")
data class ProviderItem (

    /* Unique id */
    @SerialName(value = "id") @Required val id: kotlin.String,

    /* Title */
    @SerialName(value = "title") @Required val title: kotlin.String,

    /* Target page */
    @SerialName(value = "page_id") @Required val pageId: kotlin.String,

    /* Logo paths */
    @SerialName(value = "paths") @Required val paths: kotlin.collections.Map<kotlin.String, kotlin.String>,

    /* Optional ref */
    @SerialName(value = "ref") val ref: kotlin.String? = null

) {


}
`;

describe("findDiscriminatedOneOfUnions", () => {
	it("discovers discriminated oneOf unions and ignores undiscriminated ones", () => {
		expect(findDiscriminatedOneOfUnions(sampleSpec)).toEqual([
			{
				schemaName: "RowItem",
				discriminatorProperty: "type",
				description: "A row item can be a MediaItem, NavigationItem, or ProviderItem.",
				variants: [
					{ schemaName: "MediaItem", discriminatorValue: "media" },
					{ schemaName: "NavigationItem", discriminatorValue: "navigation" },
					{ schemaName: "ProviderItem", discriminatorValue: "provider" },
				],
			},
		]);
	});

	it("throws when the spec has no components.schemas", () => {
		expect(() => findDiscriminatedOneOfUnions({ openapi: "3.1.0" })).toThrow(/components\.schemas/);
	});
});

describe("extractKotlinConstructorProperties", () => {
	it("extracts constructor properties and strips trailing commas and default values", () => {
		expect(extractKotlinConstructorProperties(mediaItemKt, "MediaItem")).toEqual([
			{ jsonName: "id", mutability: "val", name: "id", type: "kotlin.String" },
			{ jsonName: "title", mutability: "val", name: "title", type: "kotlin.String" },
			{ jsonName: "overview", mutability: "val", name: "overview", type: "kotlin.String?" },
			{ jsonName: "ref", mutability: "val", name: "ref", type: "kotlin.String?" },
		]);
	});
});

describe("fixKotlinDiscriminatedUnions", () => {
	let dir: string;

	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "kotlin-unions-"));
	});

	afterEach(() => {
		rmSync(dir, { recursive: true, force: true });
	});

	it("rewrites RowItem as a sealed interface and wires variants cleanly (idempotently)", () => {
		writeFileSync(join(dir, "RowItem.kt"), brokenRowItemKt);
		writeFileSync(join(dir, "MediaItem.kt"), mediaItemKt);
		writeFileSync(join(dir, "NavigationItem.kt"), navigationItemKt);
		writeFileSync(join(dir, "ProviderItem.kt"), providerItemKt);

		const unions = fixKotlinDiscriminatedUnions(sampleSpec, dir);
		expect(unions.map((u) => u.schemaName)).toEqual(["RowItem"]);

		const rowItem = readFileSync(join(dir, "RowItem.kt"), "utf8");
		expect(rowItem).toContain('@JsonClassDiscriminator(discriminator = "type")');
		expect(rowItem).toContain("sealed interface RowItem {");
		expect(rowItem).toContain("    val id: kotlin.String");
		expect(rowItem).toContain("    val title: kotlin.String");
		expect(rowItem).toContain("    val ref: kotlin.String?");
		// Variant-specific properties must not leak onto the sealed interface.
		expect(rowItem).not.toContain("overview");
		expect(rowItem).not.toContain("pageId");
		expect(rowItem).not.toContain("paths");

		const media = readFileSync(join(dir, "MediaItem.kt"), "utf8");
		expect(media).toContain(") : RowItem {");
		expect(media).toContain('@SerialName(value = "id") @Required override val id: kotlin.String,');
		expect(media).toContain(
			'@SerialName(value = "title") @Required override val title: kotlin.String,',
		);
		expect(media).toContain(
			'@SerialName(value = "overview") @Required val overview: kotlin.String?,',
		);
		expect(media).toContain('@SerialName(value = "ref") override val ref: kotlin.String? = null');

		const nav = readFileSync(join(dir, "NavigationItem.kt"), "utf8");
		expect(nav).toContain(") : RowItem {");
		expect(nav).toContain('@SerialName(value = "page_id") @Required val pageId: kotlin.String,');

		const prov = readFileSync(join(dir, "ProviderItem.kt"), "utf8");
		expect(prov).toContain(") : RowItem {");
		expect(prov).toContain('@SerialName(value = "paths") @Required val paths:');

		// Running a second time produces byte-identical output.
		fixKotlinDiscriminatedUnions(sampleSpec, dir);
		expect(readFileSync(join(dir, "RowItem.kt"), "utf8")).toBe(rowItem);
		expect(readFileSync(join(dir, "MediaItem.kt"), "utf8")).toBe(media);
		expect(readFileSync(join(dir, "NavigationItem.kt"), "utf8")).toBe(nav);
		expect(readFileSync(join(dir, "ProviderItem.kt"), "utf8")).toBe(prov);
	});

	it("inserts @SerialName when a variant omitted it, and fails on conflicting @SerialName", () => {
		writeFileSync(join(dir, "RowItem.kt"), brokenRowItemKt);
		writeFileSync(
			join(dir, "MediaItem.kt"),
			mediaItemKt.replace('@SerialName(value = "media")\n', ""),
		);
		writeFileSync(join(dir, "NavigationItem.kt"), navigationItemKt);
		writeFileSync(join(dir, "ProviderItem.kt"), providerItemKt);

		fixKotlinDiscriminatedUnions(sampleSpec, dir);
		expect(readFileSync(join(dir, "MediaItem.kt"), "utf8")).toContain(
			'@SerialName(value = "media")\ndata class MediaItem',
		);

		writeFileSync(
			join(dir, "MediaItem.kt"),
			mediaItemKt.replace('@SerialName(value = "media")', '@SerialName(value = "other")'),
		);
		expect(() => fixKotlinDiscriminatedUnions(sampleSpec, dir)).toThrow(/conflicts with RowItem/);
	});

	it("fails loudly if an expected generated model file is missing", () => {
		writeFileSync(join(dir, "RowItem.kt"), brokenRowItemKt);
		expect(() => fixKotlinDiscriminatedUnions(sampleSpec, dir)).toThrow(
			/Expected generated Kotlin variant model/,
		);
	});
});
