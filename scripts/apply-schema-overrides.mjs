#!/usr/bin/env node
/**
 * Reads `schema.json` (the live API introspection) and `schema-overrides.json`
 * (our hand-curated descriptions and templated rules), and writes
 * `schema.augmented.json` — the file Docusaurus actually reads.
 *
 * The original schema.json is left untouched. Re-run this script after either
 * file changes:
 *
 *   npm run gen-schema
 *
 * Then re-run the docs generator:
 *
 *   npx docusaurus graphql-to-doc
 */

import { readFileSync, writeFileSync } from "node:fs";

const SCHEMA_IN = "./schema.json";
const OVERRIDES = "./schema-overrides.json";
const SCHEMA_OUT = "./schema.augmented.json";

const schema = JSON.parse(readFileSync(SCHEMA_IN, "utf-8"));
const overrides = JSON.parse(readFileSync(OVERRIDES, "utf-8"));

const types = schema.data?.__schema?.types ?? schema.__schema?.types ?? schema.types;
if (!types) {
  console.error("Could not locate types[] in schema.json. Aborting.");
  process.exit(1);
}
const typesByName = Object.fromEntries(types.map((t) => [t.name, t]));

// ─── 1. Apply explicit descriptions ──────────────────────────────────────────
//
// Keys in overrides.descriptions look like:
//   "Query.entity"          → field on a type
//   "Entity"                → the type itself
//   "SpaceType.PERSONAL"    → enum value
//   "EntityFilter.name"     → input object field

let explicit = 0;
const skipped = [];

for (const [path, desc] of Object.entries(overrides.descriptions ?? {})) {
  const [typeName, memberName] = path.split(".");
  const t = typesByName[typeName];
  if (!t) {
    skipped.push(`${path} → type not found`);
    continue;
  }

  if (memberName === undefined) {
    if (t.description) {
      skipped.push(`${path} → already has a description (skipped)`);
      continue;
    }
    t.description = desc;
    explicit++;
    continue;
  }

  // field on object/interface type, or input field, or enum value
  const member =
    t.fields?.find((f) => f.name === memberName) ??
    t.inputFields?.find((f) => f.name === memberName) ??
    t.enumValues?.find((v) => v.name === memberName);

  if (!member) {
    skipped.push(`${path} → member not found on ${typeName}`);
    continue;
  }
  if (member.description) {
    skipped.push(`${path} → already has a description (skipped)`);
    continue;
  }
  member.description = desc;
  explicit++;
}

// ─── 2. Apply templated rules ────────────────────────────────────────────────
//
// Each rule: { typePattern, valuePattern, description }
// Wildcards: '*' matches any chars. {field} in description is replaced with
// the wildcard match from valuePattern, lower-cased and underscore-spaced.

let templated = 0;

const wildcardToRegex = (p) =>
  new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "(.*)") + "$");

for (const rule of overrides.templates ?? []) {
  const typeRe = wildcardToRegex(rule.typePattern);
  const valRe = wildcardToRegex(rule.valuePattern);

  for (const t of types) {
    if (!typeRe.test(t.name)) continue;
    if (!t.enumValues) continue;
    for (const v of t.enumValues) {
      if (v.description) continue;
      const m = v.name.match(valRe);
      if (!m) continue;

      const captured = (m[1] ?? "").toLowerCase().replace(/_/g, " ");
      v.description = rule.description.replace(/\{field\}/g, captured.trim() || "primary key");
      templated++;
    }
  }
}

// ─── 3. Write the augmented schema ───────────────────────────────────────────

writeFileSync(SCHEMA_OUT, JSON.stringify(schema, null, 2), "utf-8");

console.log(`Augmented schema written: ${SCHEMA_OUT}`);
console.log(`  Explicit descriptions added: ${explicit}`);
console.log(`  Templated descriptions added: ${templated}`);
if (skipped.length > 0) {
  console.log(`  Skipped (${skipped.length}):`);
  for (const s of skipped.slice(0, 10)) console.log(`    ${s}`);
  if (skipped.length > 10) console.log(`    ... and ${skipped.length - 10} more`);
}
