# Geo API Docs

Documentation site for the Geo public GraphQL API at https://testnet-api.geobrowser.io/graphql.

Built with [Docusaurus 3](https://docusaurus.io/) and the [`@graphql-markdown/docusaurus`](https://github.com/graphql-markdown/graphql-markdown) plugin. Three sections:

- **Getting Started** — what the API is, first request, core concepts (3 hand-written pages)
- **Cookbook** — task-oriented recipes with inline interactive runners (17 recipes)
- **Reference** — auto-generated from the introspection schema (285 pages: queries, types, enums, inputs, scalars)

---

## Project status

### Done

**Phase A — scaffold and content baseline**
- Docusaurus 3.10 set up with TypeScript template
- Getting Started: overview, quickstart, concepts (hand-written, beginner-friendly)
- 8 cookbook recipes covering the core read patterns
- 285 reference pages auto-generated from `schema.json`
- Sidebar nav structured: Getting Started → Cookbook → Reference

**Phase B — make the auto-gen reference actually useful**
- `scripts/apply-schema-overrides.mjs` writes `schema.augmented.json` from `schema.json` + `schema-overrides.json`
- 95 explicit description overrides for query fields, types, and important enum values
- 387 templated overrides for OrderBy enums (`NAME_ASC` → "Order results by name ascending")
- `scripts/inject-see-also.mjs` adds "See also" admonitions on 30+ reference pages linking to relevant cookbook entries
- Description coverage: types **97%**, query fields **100%**, all fields **72%**, enum values **95%**

**Phase C — polish and interactivity**
- **Local search** via `@easyops-cn/docusaurus-search-local` (indexes all 285 pages)
- **Branding**: Geo logo + favicon + indigo brand palette (works in light + dark)
- **Cookbook expanded to 17 recipes**:
  - Discovery: Inspect, Find by Name, List by Type, Lookup Property/Type, Bulk Lookup, Scoped Search
  - Performance: Paginate, Multi-Hop Traversal
  - Relationships: Filter by Relation, Traverse Relations
  - Workflow: Dedup Before Ingestion, Get Type Properties
  - Space: Query Metadata, Page + Blocks, DAO Governance
  - GRC-20: All Value Types, Edit History
- **Inline `<RunQuery>` widget** on every cookbook recipe — collapsible "▶ Try it live" pill that expands to a full interactive runner (editable variables JSON, Run / Reset, response panel with status + latency)
- **Footer** trimmed to a single-line copyright; navbar simplified to one entry
- **Mainnet references removed** (testnet only for now)

### Verified

- 28/28 runnable cookbook queries pass against live testnet (see `scripts/validate-queries.mjs`)
- Hand-written prose proofread for typos and factual errors
- 5 issues found and fixed in the validation pass:
  - `proposalVotes` query field names corrected (`voter` → `voterId`, `voteType` → `vote`)
  - Concepts page relation field descriptions aligned with the actual API (`fromEntity`, `toEntity`, `typeEntity`)
  - Placeholder `entity(id: "...")` rewritten as a proper parameterized query
  - Quickstart prose tightened post-rename
  - Filter examples switched from misleading quoted-string placeholders to clean variable references

### Planned (post-launch)

- **CI workflow stubs** in `.github/workflows/` — schema regen on cron + recipe validation on PR (won't fire until repo is on GitHub anyway)
- **Schema regeneration cadence** — periodic auto-pull of latest schema introspection so the reference doesn't go stale
- **More cookbook recipes** — date-range queries, time-travel reads, vote tallies, anything the community asks for
- **Custom domain** (e.g., `docs.geobrowser.io`) once we have one to point

---

## Local development

```bash
# Install dependencies (one-time)
npm install

# Run the dev server with hot reload (search NOT indexed in dev — see below)
npm start

# Full production build (regenerates schema → reference → see-also footers → builds site)
npm run build

# Serve the production build locally (search WORKS here)
npx docusaurus serve

# Validate every cookbook query against live testnet
npm run validate-queries
```

> **Search note**: `@easyops-cn/docusaurus-search-local` only indexes during `docusaurus build`, not `start`. To preview search, use `npm run build && npx docusaurus serve`.

## Build pipeline

The `npm run build` command auto-runs the full pipeline because of `prebuild`:

```
prebuild → gen-reference → gen-schema → graphql-to-doc → inject-see-also
build   → docusaurus build (renders site)
```

What each step does:
- `gen-schema` — reads `schema.json` + `schema-overrides.json`, writes `schema.augmented.json`
- `docusaurus graphql-to-doc` — writes 285 `.mdx` reference pages from the augmented schema into `docs/reference/`
- `inject-see-also.mjs` — appends Cookbook "See also" admonitions to specific reference pages, removes the auto-generated `/reference` index page (we have our own), and fixes one broken self-link
- `docusaurus build` — bundles the static site into `build/`

The intermediate output (`schema.augmented.json`, `docs/reference/**`) is gitignored — every fresh build regenerates them.

## Adding a recipe

1. Create `docs/cookbook/your-recipe.md` (or `.mdx` if it has JSX components)
2. Add it to the sidebar in `sidebars.ts`
3. Add a row to the table in `docs/cookbook/index.md`
4. (Optional) Add a `<RunQuery>` widget for the interactive runner — see existing recipes for the pattern
5. (Optional) Add a see-also entry in `cookbook-mapping.json` so reference pages link back to your recipe
6. Run `npm run validate-queries` to confirm any new queries actually run against testnet

---

## Deploying to Cloudflare Pages

This project is configured for Cloudflare Pages. The default URL after deploy will be `https://geo-api-docs.pages.dev`.

### One-time setup

1. **Create a GitHub repo** if one doesn't exist yet (e.g., `geobrowser/geo-api-docs`).
2. **Push the code** — see "First push" below.
3. **Connect Cloudflare Pages** to the repo:
   - Log in at https://dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git
   - Pick your GitHub account, select the repo
   - Configure build:
     - **Framework preset**: `Docusaurus` (auto-detected) or `None`
     - **Build command**: `npm run build`
     - **Build output directory**: `build`
     - **Environment variables**: `NODE_VERSION=20` (Cloudflare's default may be older)
   - Click **Save and Deploy**. First build takes ~3-5 minutes.

After that first connection, **every push to `main` auto-deploys**. PRs get preview URLs like `<commit-hash>.geo-api-docs.pages.dev`.

### Custom domain (optional)

Once it's live at `*.pages.dev`, you can add a custom domain in CF Pages → Project → Custom domains:
1. Add a domain you own (e.g., `docs.geobrowser.io`)
2. Cloudflare gives you DNS instructions (usually one CNAME)
3. After DNS propagates (~5 min), the site is live on the custom domain with auto-SSL
4. Update `url` in `docusaurus.config.ts` to the new domain and push

### First push (from this folder)

```bash
# 1. Initialize git (if not already)
cd geo-api-docs
git init -b main

# 2. Stage and commit everything
git add .
git status                  # double-check what's being added (no .env, no node_modules)
git commit -m "Initial commit: Geo API docs"

# 3. Add the GitHub remote (after creating the empty repo on GitHub)
git remote add origin git@github.com:geobrowser/geo-api-docs.git

# 4. Push to GitHub
git push -u origin main

# 5. Now go to Cloudflare Pages and connect the repo (see "One-time setup" above)
```

After the Cloudflare Pages connection is set up, future deploys are just:

```bash
# Edit, then push
git add docs/cookbook/new-recipe.md
git commit -m "Add new cookbook recipe"
git push
# → Cloudflare auto-deploys in ~2 minutes
```

---

## Folder layout

```
geo-api-docs/
├── README.md
├── package.json
├── tsconfig.json
├── docusaurus.config.ts
├── sidebars.ts
├── schema.json                 ← live introspection result (committed)
├── schema-overrides.json       ← hand-curated descriptions on top of schema (committed)
├── cookbook-mapping.json       ← reference page → cookbook recipe mappings (committed)
│
├── scripts/
│   ├── apply-schema-overrides.mjs   ← schema.json + overrides → schema.augmented.json
│   ├── inject-see-also.mjs           ← post-process generated reference MDX
│   └── validate-queries.mjs          ← run every cookbook query against testnet
│
├── docs/
│   ├── intro.md                ← landing page
│   ├── getting-started/
│   │   ├── overview.md
│   │   ├── quickstart.md
│   │   └── concepts.md
│   ├── cookbook/
│   │   ├── index.md            ← recipe directory
│   │   ├── inspect-an-entity.md
│   │   ├── ... (17 recipes total)
│   └── reference/              ← AUTO-GENERATED, gitignored
│
├── src/
│   ├── components/
│   │   └── RunQuery/           ← inline interactive query runner
│   └── css/custom.css          ← brand palette + footer styling
│
├── static/
│   └── img/                    ← logo, favicon
│
├── schema.augmented.json       ← AUTO-GENERATED, gitignored
├── node_modules/               ← gitignored
└── build/                      ← AUTO-GENERATED on `npm run build`, gitignored
```

---

## License

© 2025 GEO Browser, PB LLC. All rights reserved.
