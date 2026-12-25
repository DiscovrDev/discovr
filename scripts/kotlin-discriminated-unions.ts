/**
 * Fixes Kotlin multiplatform discriminated `oneOf` unions emitted by
 * openapi-generator 7.x.
 *
 * When an OpenAPI schema declares `oneOf` with a `discriminator` (for example
 * `RowItem` → `MediaItem | NavigationItem | ProviderItem` on `"type"`),
 * openapi-generator emits:
 *   - `@JsonClassDiscriminator("type") sealed class RowItem` with every branch's
 *     properties merged as `abstract val`s, and
 *   - `@SerialName("media") data class MediaItem(...)` (and siblings) with NO
 *     supertype link to `RowItem`.
 *
 * That leaves `RowItem` with zero sealed subclasses, so `kotlinx.serialization`
 * throws `SerializationException` on every non-empty payload and callers cannot
 * pattern-match `RowItem`.
 *
 * This post-processor reads discriminated `oneOf` unions from the bundled spec
 * and rewires the generated Kotlin models into a valid `kotlinx.serialization`
 * polymorphic hierarchy:
 *   1. Rewrites `<Union>.kt` as `@Serializable @JsonClassDiscriminator("<prop>")
 *      sealed interface <Union>` declaring only the properties common (by name,
 *      mutability, and Kotlin type) to every variant.
 *   2. Updates each variant `<Variant>.kt` to implement `<Union>`, ensure its
 *      `@SerialName(value = "<discriminatorValue>")` matches the discriminator
 *      mapping, and mark the shared properties `override`.
 */

import * as fs from "node:fs";
import * as path from "node:path";

type SchemaNode = Record<string, unknown>;

export interface DiscriminatedUnionVariant {
	readonly schemaName: string;
	readonly discriminatorValue: string;
}

export interface DiscriminatedUnion {
	readonly schemaName: string;
	readonly discriminatorProperty: string;
	readonly description?: string;
	readonly variants: readonly DiscriminatedUnionVariant[];
}

export interface KotlinProperty {
	readonly jsonName: string;
	readonly mutability: "val" | "var";
	readonly name: string;
	readonly type: string;
}

const REF_PREFIX = "#/components/schemas/";
const BACKTICK_OR_WORD = "(?:\\w+|`[^`\\n]+`)";

const isObject = (value: unknown): value is SchemaNode =>
	!!value && typeof value === "object" && !Array.isArray(value);

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Discovers every `components.schemas` entry that is a discriminated `oneOf`
 * union whose branches are all `$ref`s to sibling component schemas.
 */
export function findDiscriminatedOneOfUnions(spec: unknown): DiscriminatedUnion[] {
	const schemas = isObject(spec) && isObject(spec.components) ? spec.components.schemas : null;
	if (!isObject(schemas)) {
		throw new Error("Spec has no components.schemas; cannot resolve Kotlin discriminated unions.");
	}

	const unions: DiscriminatedUnion[] = [];
	for (const [schemaName, rawSchema] of Object.entries(schemas)) {
		if (!isObject(rawSchema)) continue;
		if (!Array.isArray(rawSchema.oneOf) || rawSchema.oneOf.length === 0) continue;
		if (
			!isObject(rawSchema.discriminator) ||
			typeof rawSchema.discriminator.propertyName !== "string" ||
			rawSchema.discriminator.propertyName.length === 0
		) {
			continue;
		}

		const branchNames: string[] = [];
		let allLocalRefs = true;
		for (const branch of rawSchema.oneOf) {
			if (
				!isObject(branch) ||
				typeof branch.$ref !== "string" ||
				!branch.$ref.startsWith(REF_PREFIX)
			) {
				allLocalRefs = false;
				break;
			}
			branchNames.push(branch.$ref.slice(REF_PREFIX.length));
		}
		if (!allLocalRefs) continue;

		// Reverse mapping: target schema name -> discriminator wire value.
		const valueBySchema = new Map<string, string>();
		const mapping = rawSchema.discriminator.mapping;
		if (isObject(mapping)) {
			for (const [discValue, refTarget] of Object.entries(mapping)) {
				if (typeof refTarget !== "string") continue;
				const targetName = refTarget.startsWith(REF_PREFIX)
					? refTarget.slice(REF_PREFIX.length)
					: refTarget;
				valueBySchema.set(targetName, discValue);
			}
		}

		const variants: DiscriminatedUnionVariant[] = branchNames.map((variantSchema) => ({
			schemaName: variantSchema,
			discriminatorValue: valueBySchema.get(variantSchema) ?? variantSchema,
		}));

		unions.push({
			schemaName,
			discriminatorProperty: rawSchema.discriminator.propertyName,
			description: typeof rawSchema.description === "string" ? rawSchema.description : undefined,
			variants,
		});
	}

	return unions;
}

/**
 * Finds the matching closing `)` for the `(` at `openParenIndex`, skipping
 * Kotlin block comments, line comments, and double-quoted strings so parens
 * inside KDoc/comments (e.g. `(800×1200)`) cannot confuse nesting.
 */
function findMatchingParen(source: string, openParenIndex: number): number {
	let depth = 0;
	for (let i = openParenIndex; i < source.length; i++) {
		const ch = source[i];
		const next = source[i + 1];
		if (ch === "/" && next === "*") {
			const end = source.indexOf("*/", i + 2);
			if (end === -1) return -1;
			i = end + 1;
			continue;
		}
		if (ch === "/" && next === "/") {
			const end = source.indexOf("\n", i + 2);
			if (end === -1) return -1;
			i = end;
			continue;
		}
		if (ch === '"') {
			i++;
			while (i < source.length && source[i] !== '"') {
				if (source[i] === "\\") i++;
				i++;
			}
			continue;
		}
		if (ch === "(") {
			depth++;
		} else if (ch === ")") {
			depth--;
			if (depth === 0) return i;
		}
	}
	return -1;
}

interface ClassDeclarationSpan {
	/** Start of the `data class` / `class` declaration line. */
	readonly classDeclStart: number;
	/** Index of the opening `(` of the primary constructor. */
	readonly openParen: number;
	/** Index of the closing `)` of the primary constructor. */
	readonly closeParen: number;
}

function locatePrimaryConstructor(source: string, className: string): ClassDeclarationSpan {
	const classRegex = new RegExp(
		`(^|\\n)([ \\t]*(?:(?:internal|public)\\s+)?(?:data\\s+)?class\\s+${escapeRegExp(className)}\\b[^\\n(]*\\()`,
	);
	const match = classRegex.exec(source);
	if (!match) {
		throw new Error(`Could not locate Kotlin class declaration for ${className}.`);
	}
	const prefixLen = match[1].length;
	const classDeclStart = match.index + prefixLen;
	const openParen = match.index + match[0].length - 1;
	const closeParen = findMatchingParen(source, openParen);
	if (closeParen === -1) {
		throw new Error(`Unbalanced primary constructor parentheses in ${className}.kt.`);
	}
	return { classDeclStart, openParen, closeParen };
}

/**
 * Strips any trailing comma and default value (`= null`, `= ...`) from a
 * generated Kotlin property type expression.
 */
function cleanKotlinType(rawType: string): string {
	let depthAngle = 0;
	let depthParen = 0;
	let inString = false;
	let eqIndex = -1;
	for (let i = 0; i < rawType.length; i++) {
		const ch = rawType[i];
		if (inString) {
			if (ch === "\\") i++;
			else if (ch === '"') inString = false;
			continue;
		}
		if (ch === '"') {
			inString = true;
		} else if (ch === "<") {
			depthAngle++;
		} else if (ch === ">") {
			depthAngle--;
		} else if (ch === "(") {
			depthParen++;
		} else if (ch === ")") {
			depthParen--;
		} else if (ch === "=" && depthAngle === 0 && depthParen === 0) {
			eqIndex = i;
			break;
		}
	}
	const withoutDefault = eqIndex === -1 ? rawType : rawType.slice(0, eqIndex);
	return withoutDefault.replace(/,\s*$/, "").trim();
}

/**
 * Extracts primary constructor properties from a generated Kotlin data class.
 */
export function extractKotlinConstructorProperties(
	source: string,
	className: string,
): KotlinProperty[] {
	const { openParen, closeParen } = locatePrimaryConstructor(source, className);
	const body = source.slice(openParen + 1, closeParen);
	const propRegex = new RegExp(
		`@SerialName\\(value\\s*=\\s*"([^"]+)"\\)[^\\n]*?\\b(?:override\\s+)?(val|var)\\s+(${BACKTICK_OR_WORD})\\s*:\\s*([^\\n]+)`,
		"g",
	);
	const properties: KotlinProperty[] = [];
	let match: RegExpExecArray | null;
	while ((match = propRegex.exec(body)) !== null) {
		properties.push({
			jsonName: match[1],
			mutability: match[2] as "val" | "var",
			name: match[3],
			type: cleanKotlinType(match[4]),
		});
	}
	return properties;
}

/**
 * Computes properties shared across every variant with identical name,
 * mutability, and Kotlin type, preserving declaration order from the first
 * variant.
 */
function intersectCommonProperties(
	variantProps: readonly (readonly KotlinProperty[])[],
): KotlinProperty[] {
	if (variantProps.length === 0) return [];
	const [first, ...rest] = variantProps;
	return first.filter((prop) =>
		rest.every((others) =>
			others.some(
				(other) =>
					other.name === prop.name &&
					other.mutability === prop.mutability &&
					other.type === prop.type,
			),
		),
	);
}

/**
 * Collects non-`kotlinx.serialization` imports from a variant file that are
 * referenced by any of the promoted common property types (for example
 * `kotlinx.datetime.Instant` or `kotlinx.serialization.json.JsonElement`).
 */
function collectRequiredTypeImports(
	variantSource: string,
	commonProps: readonly KotlinProperty[],
): string[] {
	if (commonProps.length === 0) return [];
	const combinedTypes = commonProps.map((p) => p.type).join(" ");
	const imports: string[] = [];
	const importRegex = /^import\s+([A-Za-z0-9_.]+)\s*$/gm;
	let match: RegExpExecArray | null;
	while ((match = importRegex.exec(variantSource)) !== null) {
		const fqn = match[1];
		if (fqn.startsWith("kotlinx.serialization.")) {
			if (fqn !== "kotlinx.serialization.json.JsonElement") continue;
		}
		const simpleName = fqn.split(".").pop();
		if (!simpleName) continue;
		if (new RegExp(`\\b${escapeRegExp(simpleName)}\\b`).test(combinedTypes)) {
			imports.push(fqn);
		}
	}
	return [...new Set(imports)].sort();
}

function formatKDocLines(
	description: string | undefined,
	variants: readonly DiscriminatedUnionVariant[],
): string {
	const lines: string[] = ["/**"];
	if (description) {
		const cleaned = description.trim().replace(/\*\//g, "*\\/");
		for (const rawLine of cleaned.split("\n")) {
			const trimmed = rawLine.trimEnd();
			lines.push(trimmed.length > 0 ? ` * ${trimmed}` : " *");
		}
		lines.push(" *");
	}
	const variantLinks = variants.map((v) => `[${v.schemaName}]`).join(", ");
	lines.push(` * Sealed variants: ${variantLinks}.`);
	lines.push(" */");
	return lines.join("\n");
}

function renderSealedInterface(
	existingUnionSource: string,
	union: DiscriminatedUnion,
	commonProps: readonly KotlinProperty[],
	extraImports: readonly string[],
): string {
	const pkgMatch = /^package\s+([A-Za-z0-9_.]+)\s*$/m.exec(existingUnionSource);
	if (!pkgMatch) {
		throw new Error(`Could not determine Kotlin package in ${union.schemaName}.kt.`);
	}
	const packageName = pkgMatch[1];

	const imports = [
		...extraImports,
		"kotlinx.serialization.ExperimentalSerializationApi",
		"kotlinx.serialization.Serializable",
		"kotlinx.serialization.json.JsonClassDiscriminator",
	];
	const uniqueImports = [...new Set(imports)].sort();
	const kdoc = formatKDocLines(union.description, union.variants);
	const body =
		commonProps.length === 0
			? `sealed interface ${union.schemaName}`
			: [
					`sealed interface ${union.schemaName} {`,
					...commonProps.map((prop) => `    ${prop.mutability} ${prop.name}: ${prop.type}`),
					"}",
				].join("\n");

	return [
		"/**",
		" *",
		" * Please note:",
		" * This class is auto generated by OpenAPI Generator (https://openapi-generator.tech).",
		" * Do not edit this file manually.",
		" *",
		" */",
		"",
		"@file:Suppress(",
		'    "ArrayInDataClass",',
		'    "EnumEntryName",',
		'    "RemoveRedundantQualifierName",',
		'    "UnusedImport"',
		")",
		"",
		`package ${packageName}`,
		"",
		...uniqueImports.map((imp) => `import ${imp}`),
		"",
		kdoc,
		"@Serializable",
		"@OptIn(ExperimentalSerializationApi::class)",
		`@JsonClassDiscriminator(discriminator = "${union.discriminatorProperty}")`,
		body,
		"",
	].join("\n");
}

function patchVariantSource(
	source: string,
	variant: DiscriminatedUnionVariant,
	unionName: string,
	commonPropNames: ReadonlySet<string>,
): string {
	const { classDeclStart, openParen, closeParen } = locatePrimaryConstructor(
		source,
		variant.schemaName,
	);

	// 1. Mark shared properties `override` inside the primary constructor.
	const ctorHeader = source.slice(0, openParen + 1);
	let ctorBody = source.slice(openParen + 1, closeParen);
	const afterCloseParen = source.slice(closeParen + 1);

	for (const propName of commonPropNames) {
		const propPattern = new RegExp(
			`(@SerialName\\(value\\s*=\\s*"[^"]+"\\)[^\\n]*?\\b)(override\\s+)?(val|var)(\\s+${escapeRegExp(propName)}\\s*:)`,
		);
		ctorBody = ctorBody.replace(
			propPattern,
			(full, prefix: string, existingOverride: string | undefined, mut: string, rest: string) =>
				existingOverride ? full : `${prefix}override ${mut}${rest}`,
		);
	}

	// 2. Append `: <UnionName>` (or `, <UnionName>`) to the supertype list.
	const tailMatch = /^([^\n{]*?)(\s*\{|\s*$)/.exec(afterCloseParen);
	if (!tailMatch) {
		throw new Error(`Unexpected class tail after primary constructor in ${variant.schemaName}.kt.`);
	}
	const existingSupertypes = tailMatch[1];
	const openBraceOrEnd = tailMatch[2];
	const restAfterTail = afterCloseParen.slice(tailMatch[0].length);

	const unionWordRegex = new RegExp(`\\b${escapeRegExp(unionName)}\\b`);
	let patchedSupertypes = existingSupertypes;
	if (!unionWordRegex.test(existingSupertypes)) {
		const trimmed = existingSupertypes.trim();
		if (trimmed.startsWith(":")) {
			patchedSupertypes = `${existingSupertypes.trimEnd()}, ${unionName}`;
		} else if (trimmed.length === 0) {
			patchedSupertypes = ` : ${unionName}`;
		} else {
			throw new Error(
				`Unexpected tokens "${trimmed}" after primary constructor in ${variant.schemaName}.kt.`,
			);
		}
	}

	let updated = `${ctorHeader}${ctorBody})${patchedSupertypes}${openBraceOrEnd}${restAfterTail}`;

	// 3. Ensure `@SerialName(value = "<discriminatorValue>")` sits above the class declaration.
	const beforeClassDecl = updated.slice(0, classDeclStart);
	const serialNameRegex = /@SerialName\(\s*(?:value\s*=\s*)?"([^"]+)"\s*\)\s*$/;
	const serialMatch = serialNameRegex.exec(beforeClassDecl);
	if (serialMatch) {
		if (serialMatch[1] !== variant.discriminatorValue) {
			throw new Error(
				`${variant.schemaName}.kt already has @SerialName("${serialMatch[1]}"), ` +
					`which conflicts with ${unionName} discriminator value "${variant.discriminatorValue}".`,
			);
		}
	} else {
		const insert = `@SerialName(value = "${variant.discriminatorValue}")\n`;
		updated = `${updated.slice(0, classDeclStart)}${insert}${updated.slice(classDeclStart)}`;
	}

	return updated;
}

/**
 * Rewrites every discriminated `oneOf` union in `modelsDir` into a working
 * `kotlinx.serialization` `sealed interface` hierarchy.
 *
 * Returns the list of unions processed.
 */
export function fixKotlinDiscriminatedUnions(
	spec: unknown,
	modelsDir: string,
): DiscriminatedUnion[] {
	const unions = findDiscriminatedOneOfUnions(spec);

	for (const union of unions) {
		const unionFile = path.join(modelsDir, `${union.schemaName}.kt`);
		if (!fs.existsSync(unionFile)) {
			throw new Error(`Expected generated Kotlin union model at ${unionFile}.`);
		}
		const existingUnionSource = fs.readFileSync(unionFile, "utf8");

		const variantEntries = union.variants.map((variant) => {
			const variantFile = path.join(modelsDir, `${variant.schemaName}.kt`);
			if (!fs.existsSync(variantFile)) {
				throw new Error(
					`Expected generated Kotlin variant model for ${union.schemaName} at ${variantFile}.`,
				);
			}
			const source = fs.readFileSync(variantFile, "utf8");
			const props = extractKotlinConstructorProperties(source, variant.schemaName);
			return { variant, variantFile, source, props };
		});

		const commonProps = intersectCommonProperties(variantEntries.map((e) => e.props));
		const commonPropNames = new Set(commonProps.map((p) => p.name));
		const extraImports = collectRequiredTypeImports(variantEntries[0].source, commonProps);

		const newUnionSource = renderSealedInterface(
			existingUnionSource,
			union,
			commonProps,
			extraImports,
		);
		fs.writeFileSync(unionFile, newUnionSource, "utf8");

		for (const entry of variantEntries) {
			const patched = patchVariantSource(
				entry.source,
				entry.variant,
				union.schemaName,
				commonPropNames,
			);
			fs.writeFileSync(entry.variantFile, patched, "utf8");
		}
	}

	return unions;
}
