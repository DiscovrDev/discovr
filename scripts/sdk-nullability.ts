/**
 * Keeps "the spec says this can be null" and "the SDK can decode null here" the
 * same statement.
 *
 * openapi-generator 7.x reads a 3.1 `type: [string, "null"]` as nullable, but
 * drops the `"null"` from `type: [object, "null"]` — a size-keyed image map or
 * an inline object. A property that is also `required` then comes out as a
 * non-optional `[String: String]` in Swift, `Map<String, String>` in Kotlin and
 * `{ [key: string]: string }` in TypeScript, and a single `null` in a response
 * fails to decode the whole list it sits in. A property that is not `required`
 * hides the bug, because the generators make it optional for being omittable.
 *
 * Two pieces close it:
 *
 * - `markTypeArrayNullables` runs on the generators' copy of the spec (never on
 *   the published one) and adds `x-nullable: true` beside every type array that
 *   includes `"null"`. All three generators honour that extension, so the
 *   published spec stays plain 3.1 and authors write nullability one way.
 * - `findNonOptionalNullables` runs on each SDK's generated models and fails
 *   generation if any `required` property that allows `null` — through a type
 *   array, `nullable: true`, or an `anyOf`/`oneOf` with a null branch — still
 *   came out non-optional. It reads the generated code rather than predicting
 *   generator behaviour, so a shape the normalisation does not cover (for
 *   example `anyOf: [$ref, {type: "null"}]` on a required property, which the
 *   generators also flatten) fails here instead of in an app.
 */

import * as fs from "node:fs";
import * as path from "node:path";

type SchemaNode = Record<string, unknown>;

export interface RequiredNullable {
	readonly schema: string;
	readonly property: string;
	/**
	 * Set when the property reaches this model through a `$ref` in its `allOf`,
	 * `oneOf` or `anyOf`. Whether the generator copies such a field into the
	 * composite model differs by language (Kotlin's `oneOf` sealed class
	 * declares the members' common fields; Swift's enum and TypeScript's union
	 * declare none), so it is checked where it appears and not required to.
	 */
	readonly viaComposition?: true;
}

export interface NullabilityViolation extends RequiredNullable {
	readonly generator: string;
	readonly emitted: string;
}

const isObject = (value: unknown): value is SchemaNode =>
	!!value && typeof value === "object" && !Array.isArray(value);

const typeArrayIncludesNull = (node: SchemaNode): boolean =>
	Array.isArray(node.type) && node.type.includes("null");

type SchemaResolver = (node: unknown) => SchemaNode | null;

/** Whether a property schema accepts `null`, in any of the ways 3.0/3.1 allow. */
export function allowsNull(
	schema: unknown,
	resolve?: SchemaResolver,
	seen: Set<SchemaNode> = new Set(),
): boolean {
	if (!isObject(schema) || seen.has(schema)) return false;
	seen.add(schema);
	if (schema.type === "null" || typeArrayIncludesNull(schema) || schema.nullable === true) {
		return true;
	}
	const target = resolve?.(schema);
	if (target && allowsNull(target, resolve, seen)) return true;
	return (["anyOf", "oneOf"] as const).some(
		(key) =>
			Array.isArray(schema[key]) &&
			(schema[key] as unknown[]).some((branch) => allowsNull(branch, resolve, seen)),
	);
}

/**
 * Adds `x-nullable: true` to every schema whose `type` array includes `"null"`.
 * Mutates `node` in place; meant for the generators' temporary spec copy only.
 */
export function markTypeArrayNullables(node: unknown): void {
	if (Array.isArray(node)) {
		for (const item of node) markTypeArrayNullables(item);
		return;
	}
	if (!isObject(node)) return;
	if (typeArrayIncludesNull(node) && !("x-nullable" in node)) {
		node["x-nullable"] = true;
	}
	for (const value of Object.values(node)) markTypeArrayNullables(value);
}

const REF_PREFIX = "#/components/schemas/";

/**
 * Collects `required` names and `properties` defined on `node` and its `allOf`
 * branches — either inline-only (`includeRefs = false`) or following `$ref`s
 * (`includeRefs = true`), so `allOf` splits of `required` vs `properties`
 * across sibling/root nodes are caught.
 */
function collectAllOfSurface(
	node: SchemaNode,
	resolve: SchemaResolver,
	includeRefs: boolean,
	seen: Set<SchemaNode> = new Set(),
	required: Set<string> = new Set(),
	properties: Map<string, unknown> = new Map(),
): { required: Set<string>; properties: Map<string, unknown> } {
	if (seen.has(node)) return { required, properties };
	seen.add(node);
	if (Array.isArray(node.required)) {
		for (const name of node.required) {
			if (typeof name === "string") required.add(name);
		}
	}
	if (isObject(node.properties)) {
		for (const [name, propSchema] of Object.entries(node.properties)) {
			if (!properties.has(name)) properties.set(name, propSchema);
		}
	}
	for (const member of Array.isArray(node.allOf) ? node.allOf : []) {
		if (!isObject(member)) continue;
		if ("$ref" in member) {
			if (!includeRefs) continue;
			const target = resolve(member);
			if (target) collectAllOfSurface(target, resolve, true, seen, required, properties);
		} else {
			collectAllOfSurface(member, resolve, includeRefs, seen, required, properties);
		}
	}
	return { required, properties };
}

function requiredNullablesInSurface(
	surface: { required: Set<string>; properties: Map<string, unknown> },
	resolve: SchemaResolver,
): string[] {
	const result: string[] = [];
	for (const [property, propSchema] of surface.properties.entries()) {
		if (surface.required.has(property) && allowsNull(propSchema, resolve)) {
			result.push(property);
		}
	}
	return result;
}

/**
 * Every `required` property that allows `null`, per generated model: a
 * component's own `properties`, those of inline `allOf` members, and (marked
 * `viaComposition`) those of the components it pulls in by `$ref` through
 * `allOf`, `oneOf` or `anyOf`, followed to any depth.
 */
export function findRequiredNullables(spec: unknown): RequiredNullable[] {
	const schemas = isObject(spec) && isObject(spec.components) ? spec.components.schemas : null;
	if (!isObject(schemas)) {
		throw new Error("Spec has no components.schemas; cannot check SDK nullability.");
	}

	const resolve: SchemaResolver = (node) => {
		if (!isObject(node) || typeof node.$ref !== "string") return null;
		if (!node.$ref.startsWith(REF_PREFIX)) return null;
		const target = schemas[node.$ref.slice(REF_PREFIX.length)];
		return isObject(target) ? target : null;
	};

	/** Properties reachable through composition (`allOf`/`oneOf`/`anyOf`), guarding against cycles. */
	const composed = (node: SchemaNode, seen: Set<SchemaNode>): string[] => {
		const found: string[] = [];
		for (const key of ["allOf", "oneOf", "anyOf"] as const) {
			const members = Array.isArray(node[key]) ? (node[key] as unknown[]) : [];
			for (const member of members) {
				const target = resolve(member) ?? (isObject(member) ? member : null);
				if (!target || seen.has(target)) continue;
				seen.add(target);
				const surface = collectAllOfSurface(target, resolve, true);
				found.push(...requiredNullablesInSurface(surface, resolve), ...composed(target, seen));
			}
		}
		return found;
	};

	const found: RequiredNullable[] = [];
	for (const [schemaName, schema] of Object.entries(schemas)) {
		if (!isObject(schema)) continue;
		const direct = new Set(
			requiredNullablesInSurface(collectAllOfSurface(schema, resolve, false), resolve),
		);
		for (const property of direct) found.push({ schema: schemaName, property });
		const viaComposition = new Set([
			...requiredNullablesInSurface(collectAllOfSurface(schema, resolve, true), resolve),
			...composed(schema, new Set([schema])),
		]);
		for (const property of viaComposition) {
			if (!direct.has(property)) {
				found.push({ schema: schemaName, property, viaComposition: true });
			}
		}
	}
	return found;
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

interface ModelReader {
	readonly file: (modelsDir: string, schema: string) => string;
	/** The emitted type of the field serialised under `jsonName`, or null if not found. */
	readonly emittedType: (source: string, jsonName: string) => string | null;
	readonly isOptional: (emittedType: string) => boolean;
}

const BACKTICK_OR_WORD = "(?:\\w+|`[^`\\n]+`)";

/**
 * Kotlin names the JSON key on the field itself:
 * `@SerialName(value = "poster_path") @Required val posterPath: Map<String, String>?,`
 */
const kotlinReader: ModelReader = {
	file: (dir, schema) => path.join(dir, `${schema}.kt`),
	emittedType: (source, jsonName) => {
		const match = new RegExp(
			`@SerialName\\(value = "${escapeRegExp(jsonName)}"\\)[^\\n]*?\\b(?:val|var) ${BACKTICK_OR_WORD}: ([^\\n]+)`,
		).exec(source);
		if (!match) return null;
		return match[1]
			.replace(/,\s*$/, "")
			.replace(/\s*=\s*null$/, "")
			.trim();
	},
	isOptional: (type) => type.endsWith("?"),
};

/**
 * Swift maps the JSON key in `CodingKeys` (`case posterPath = "poster_path"`, or
 * a bare `case overview` when the names match), then declares
 * `public var posterPath: [String: String]?`. Scoped to the `CodingKeys` enum
 * block so nested enums above it cannot shadow a property name.
 */
const swiftReader: ModelReader = {
	file: (dir, schema) => path.join(dir, `${schema}.swift`),
	emittedType: (source, jsonName) => {
		const codingKeysBlock = /\benum CodingKeys\b[^{]*\{([\s\S]*?)\}/.exec(source)?.[1];
		if (!codingKeysBlock) return null;
		const key = escapeRegExp(jsonName);
		const mapped = new RegExp(`^\\s*case (${BACKTICK_OR_WORD}) = "${key}"\\s*$`, "m").exec(
			codingKeysBlock,
		);
		const bareBackticked = new RegExp(`^\\s*case (\`${key}\`)\\s*$`, "m").exec(codingKeysBlock);
		const swiftName = mapped
			? mapped[1]
			: bareBackticked
				? bareBackticked[1]
				: new RegExp(`^\\s*case ${key}\\s*$`, "m").test(codingKeysBlock)
					? jsonName
					: null;
		if (!swiftName) return null;
		const match = new RegExp(`^\\s*public var ${escapeRegExp(swiftName)}: (.+)$`, "m").exec(source);
		return match ? match[1].trim() : null;
	},
	isOptional: (type) => type.endsWith("?"),
};

/**
 * TypeScript maps the JSON key in `FromJSONTyped`
 * (`'posterPath': json['poster_path']`), then declares
 * `posterPath: { [key: string]: string; } | null;` on the interface.
 */
const typescriptReader: ModelReader = {
	file: (dir, schema) => path.join(dir, `${schema}.ts`),
	emittedType: (source, jsonName) => {
		const mapped = new RegExp(`'(\\w+)': [^\\n]*?json\\['${escapeRegExp(jsonName)}'\\]`).exec(
			source,
		);
		if (!mapped) return null;
		const match = new RegExp(
			`^\\s*(?:readonly\\s+)?${escapeRegExp(mapped[1])}\\??: (.+);$`,
			"m",
		).exec(source);
		return match ? match[1].trim() : null;
	},
	isOptional: (type) => /\|\s*null\s*$/.test(type),
};

const READERS: Record<string, ModelReader> = {
	kotlin: kotlinReader,
	swift6: swiftReader,
	"typescript-fetch": typescriptReader,
};

/**
 * The generated SDK fields that the spec lets be `null` but whose type cannot
 * hold it. Throws if a model or field the spec names is missing from the
 * output, so a renamed generator or moved models folder cannot turn this check
 * into a silent pass.
 */
export function findNonOptionalNullables(
	generatorName: string,
	modelsDir: string,
	requiredNullables: readonly RequiredNullable[],
): NullabilityViolation[] {
	const reader = READERS[generatorName];
	if (!reader) {
		throw new Error(
			`No nullability reader for generator "${generatorName}"; register one in sdk-nullability.ts so the check cannot be skipped.`,
		);
	}
	const violations: NullabilityViolation[] = [];
	const sources = new Map<string, string>();
	for (const { schema, property, viaComposition } of requiredNullables) {
		const file = reader.file(modelsDir, schema);
		let source = sources.get(file);
		if (source === undefined) {
			if (!fs.existsSync(file)) {
				throw new Error(`Expected ${generatorName} model for ${schema} at ${file}.`);
			}
			source = fs.readFileSync(file, "utf8");
			sources.set(file, source);
		}
		const emitted = reader.emittedType(source, property);
		if (emitted === null && viaComposition) continue;
		if (emitted === null) {
			throw new Error(
				`Could not find ${schema}.${property} in ${file}; update the ${generatorName} reader in sdk-nullability.ts.`,
			);
		}
		if (!reader.isOptional(emitted)) {
			violations.push({ generator: generatorName, schema, property, emitted });
		}
	}
	return violations;
}
