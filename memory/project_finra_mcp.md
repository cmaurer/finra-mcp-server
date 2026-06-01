---
name: project-finra-mcp
description: finra-mcp-server is a TypeScript MCP server (stdio) wrapping the FINRA Query API (read-only)
metadata:
  type: project
---

finra-mcp-server is a TypeScript MCP server (Node 20+, stdio transport) wrapping the FINRA Query API at `https://api.finra.org/data/group/{group}/name/{dataset}`. Authentication is OAuth 2.0 client_credentials against `https://ews.fip.finra.org/fip/rest/ews/oauth2/access_token`. Credentials come from `FINRA_CLIENT_ID` and `FINRA_CLIENT_SECRET` env vars.

**Why:** User wants to expose FINRA market & registration data (TRACE, short interest, OTC summaries, firm profiles, etc.) as MCP tools for Claude. Scoped to Query API only — Notification and Submission APIs deliberately excluded to keep the server read-only.

**How to apply:** Tool surface is a hybrid — one generic `finra_query` (takes group/dataset/filters), discovery tools (`finra_list_datasets`, `finra_describe_dataset`), and curated wrappers for high-value datasets. When adding new curated tools, route them through the same `FinraClient.query` so OAuth caching stays centralized. Dataset catalog in `src/catalog.ts` is hand-curated from developer.finra.org — group identifiers (`otcMarket`, `fixedIncomeMarket`, `registration`, `firm`, `finraContent`) are best-guess camelCase and may need adjustment against the live API console.
