#!/usr/bin/env node
/**
 * Post-processes generated reference pages to append a "See also" admonition
 * linking back to relevant Cookbook recipes. Reads cookbook-mapping.json for
 * the query/type → recipe mapping.
 *
 * Run automatically as the last step of `npm run gen-reference`.
 */

import { readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const MAPPING = JSON.parse(readFileSync("./cookbook-mapping.json", "utf-8"));
const SEE_ALSO_MARKER = "{/* see-also-injected */}";

function buildBlock(entries) {
  const lines = entries.map((e) => `- [${e.title}](${e.path})${e.note ? ` — ${e.note}` : ""}`);
  return [
    "",
    SEE_ALSO_MARKER,
    ":::tip See also",
    "",
    "Cookbook recipes that use this:",
    "",
    ...lines,
    "",
    ":::",
    "",
  ].join("\n");
}

function inject(filePath, entries) {
  const content = readFileSync(filePath, "utf-8");
  if (content.includes(SEE_ALSO_MARKER)) return false; // idempotent — already added
  writeFileSync(filePath, content + buildBlock(entries), "utf-8");
  return true;
}

let injected = 0;
let skipped = 0;
for (const [relPath, entries] of Object.entries(MAPPING)) {
  if (relPath.startsWith("_")) continue; // skip `_comment` and similar metadata keys
  const fullPath = resolve("./docs/reference", relPath);
  try {
    if (inject(fullPath, entries)) injected++;
    else skipped++;
  } catch (e) {
    console.warn(`  ! ${relPath}: ${e.message}`);
  }
}

console.log(`See-also footers: ${injected} injected, ${skipped} already present`);

// ─── Cleanup: drop the auto-generated /reference homepage ────────────────────
//
// The plugin always emits docs/reference/generated.md with `slug: /reference`,
// which collides with our hand-written reference-overview.md (also slug:
// /reference). Delete the generated one so our overview is the canonical
// landing page.

const GENERATED = resolve("./docs/reference/generated.md");
if (existsSync(GENERATED)) {
  rmSync(GENERATED);
  console.log("Removed auto-generated /reference index (kept reference-overview.md)");
}

// ─── Fix: broken link in queries/query.mdx ───────────────────────────────────
//
// The plugin renders a "### Type" pointer to /reference/types/objects/query.mdx
// for the root Query operation, but no Query object-type page is generated
// (the queries are documented as operations, not as a type). Strip the link
// markup and leave just the text — there's nothing meaningful to point at.

const QUERY_MDX = resolve("./docs/reference/operations/queries/query.mdx");
if (existsSync(QUERY_MDX)) {
  const content = readFileSync(QUERY_MDX, "utf-8");
  // Match: [<code...>...Query...</code>](/reference/types/objects/query.mdx)
  // Replace with: <code...>...Query...</code>
  const fixed = content.replace(
    /\[(\<code[\s\S]*?\<\/code>)\]\(\/reference\/types\/objects\/query\.mdx\)/g,
    "$1"
  );
  if (fixed !== content) {
    writeFileSync(QUERY_MDX, fixed, "utf-8");
    console.log("Fixed broken link in queries/query.mdx → unwrapped to plain text");
  }
}
