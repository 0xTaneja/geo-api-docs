---
sidebar_position: 1
---

# Cookbook

Task-oriented recipes. Each one is a self-contained query — copy, change the variables, run.

| Recipe | Use it when… |
|---|---|
| [Inspect an Entity](./inspect-an-entity) | You have an ID and want to see everything attached |
| [Find Entities by Name](./find-by-name) | You know roughly what it's called, but not its ID |
| [List Entities of a Type in a Space](./list-entities-of-type) | "Show me all the Projects in the AI space" |
| [Look Up a Property or Type Entity](./lookup-property-or-type) | You need a Property/Type ID by name and don't want a wrong-typed match |
| [Paginate Large Result Sets](./paginate) | The result is bigger than one page |
| [Filter Entities by Relation](./filter-by-relation) | "Show me everything backed by Stability AI" |
| [Traverse Relations (Outbound + Backlinks)](./traverse-relations) | You're walking the graph one hop at a time |
| [Query a Space's Metadata](./query-space-metadata) | Before publishing, or to understand a space's governance |
| [Deduplicate Before Ingestion](./dedup-before-ingest) | You're bulk-publishing and don't want to create duplicates on every re-run |
| [Bulk Lookup by Name List](./bulk-name-lookup) | You have N names → want N IDs in one round-trip |
| [Multi-Hop Traversal](./multi-hop-traversal) | Walk the graph 2+ edges in a single query (e.g. "projects sharing this license") |
| [Search Scoped to a Single Space](./scoped-search) | Substring search, but only within your target space |
| [Get All Properties of a Type](./type-properties) | "What fields can I publish on a Project?" |
| [DAO Governance: Members, Editors, Proposals](./dao-governance) | You're publishing to a DAO space and need to know who can vote, what's open, what passed |
| [Page + Blocks of a Space](./page-and-blocks) | Render the space's homepage — text blocks, data blocks, images, ordered by position |
| [All Value Types — GRC-20 Reference](./value-types) | Read every typed scalar (text, integer, date, decimal, embedding, point, etc.) from a Value |
| [Read an Entity's Edit History](./edit-history) | Who changed this, when, what was the previous value? Time-travel via `valueVersions` |

## Conventions used in these recipes

- **All queries use named operations and variables** (e.g. `query Foo($id: UUID!)`) — never raw string interpolation. Always parameterize.
- **All examples are tested against testnet** at `https://testnet-api.geobrowser.io/graphql` — copy/paste should just work.
- **Type IDs in examples** come from the SDK's `SystemIds` and `ContentIds`. Don't hardcode UUIDs in your own code; import them from `@geoprotocol/geo-sdk`.

## Missing a recipe?

If there's a query pattern you keep needing and don't see here, open an issue or PR. The recipes that get added are the ones that prevent real bugs.
