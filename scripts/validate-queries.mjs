#!/usr/bin/env node
/**
 * Extracts every GraphQL query from docs/ (both ```graphql code blocks AND
 * <RunQuery query={...}> JSX components), runs each against the testnet,
 * and reports pass/fail per file.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ENDPOINT = "https://testnet-api.geobrowser.io/graphql";
const DOCS_DIR = "./docs";

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (p.includes("/reference")) continue; // skip auto-gen
      walk(p, out);
    } else if (p.endsWith(".md") || p.endsWith(".mdx")) {
      out.push(p);
    }
  }
  return out;
}

function extractCodeBlocks(content) {
  // ```graphql ... ```
  const re = /```graphql\s*\n([\s\S]*?)\n```/g;
  const out = [];
  let m;
  while ((m = re.exec(content)) !== null) out.push(m[1]);
  return out;
}

function extractRunQueryProps(content) {
  // <RunQuery ... query={`...`} ... variables={...} ... />
  // Handles multi-line, escaped braces, template literals.
  const out = [];
  // Find <RunQuery ... /> blocks
  const blockRe = /<RunQuery\s+([\s\S]*?)\/>/g;
  let bm;
  while ((bm = blockRe.exec(content)) !== null) {
    const attrs = bm[1];
    // Extract query={`...`}
    const qMatch = attrs.match(/query=\{`([\s\S]*?)`\}/);
    if (!qMatch) continue;
    const query = qMatch[1];

    // Extract variables — JSX object literal {{ k: v, ... }}
    let variables = {};
    const vMatch = attrs.match(/variables=\{(\{[\s\S]*?\})\}/);
    if (vMatch) {
      const varStr = vMatch[1];
      try {
        // JSX object literal: keys may be unquoted, strings use single quotes
        // Convert to JSON: quote keys, swap quotes
        const jsonish = varStr
          .replace(/(\b\w+):/g, '"$1":')        // key: → "key":
          .replace(/'/g, '"');                    // 'val' → "val"
        variables = JSON.parse(jsonish);
      } catch (e) {
        variables = { __parseError: e.message, __raw: varStr };
      }
    }
    out.push({ query, variables });
  }
  return out;
}

async function runQuery(query, variables) {
  const t0 = performance.now();
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
    });
    const json = await res.json();
    const elapsed = Math.round(performance.now() - t0);
    if (!res.ok) {
      return { ok: false, status: res.status, elapsed, error: `HTTP ${res.status}` };
    }
    if (json.errors) {
      return { ok: false, status: 200, elapsed, error: json.errors.map(e => e.message).join("; ") };
    }
    return { ok: true, status: 200, elapsed, hasData: json.data != null };
  } catch (e) {
    return { ok: false, status: 0, elapsed: Math.round(performance.now() - t0), error: e.message };
  }
}

const files = walk(DOCS_DIR).sort();
let totalQueries = 0;
let totalPassed = 0;
const failures = [];

for (const file of files) {
  const rel = relative(".", file);
  const content = readFileSync(file, "utf-8");
  const queries = [];

  // Pair code blocks with neighboring ```json (variables) blocks
  const codeBlocks = extractCodeBlocks(content);
  for (const q of codeBlocks) {
    if (!q.match(/^\s*(query|mutation|subscription|\{)/)) continue; // skip non-operation blocks
    queries.push({ kind: "block", query: q, variables: {} });
  }
  // Add RunQuery extractions
  const rqs = extractRunQueryProps(content);
  for (const rq of rqs) {
    queries.push({ kind: "runquery", query: rq.query, variables: rq.variables });
  }

  if (queries.length === 0) continue;

  process.stdout.write(`\n${rel}\n`);
  for (let i = 0; i < queries.length; i++) {
    const q = queries[i];
    totalQueries++;
    // For static code blocks without variables, we'll skip if the query has unresolved variables
    if (q.kind === "block" && /\$\w+/.test(q.query) && Object.keys(q.variables).length === 0) {
      // It's a parameterized query but we have no variables to fill in. Skip.
      console.log(`  [${i + 1}] (parameterized block — skipped, no inline variables)`);
      totalQueries--; // don't count it
      continue;
    }
    const result = await runQuery(q.query, q.variables);
    if (result.ok) {
      totalPassed++;
      console.log(`  [${i + 1}] ${q.kind}: PASS  ${result.elapsed}ms`);
    } else {
      console.log(`  [${i + 1}] ${q.kind}: FAIL  ${result.elapsed}ms  → ${result.error}`);
      failures.push({ file: rel, idx: i + 1, kind: q.kind, error: result.error, query: q.query.slice(0, 200) });
    }
  }
}

console.log(`\n${"=".repeat(60)}`);
console.log(`Total queries run: ${totalQueries}`);
console.log(`Passed: ${totalPassed}`);
console.log(`Failed: ${failures.length}`);
if (failures.length > 0) {
  console.log(`\n--- Failures ---`);
  for (const f of failures) {
    console.log(`\n${f.file} #${f.idx} (${f.kind})`);
    console.log(`  Error: ${f.error}`);
    console.log(`  Query: ${f.query.replace(/\s+/g, " ").slice(0, 120)}...`);
  }
}
process.exit(failures.length > 0 ? 1 : 0);
