# NorthWest Wa Verification & Canadian Energy MCP (Apify Dual-Rail Actor)

A read-only, deterministic **Apify Pay-Per-Event (PPE) Actor** and **Standby Streamable HTTP MCP Server** wrapping flagship public verification and Canadian energy intelligence APIs from [NorthWest Wa](https://northwestwa.com).

- **Dual-rail monetization:** Pay with standard fiat cards via Apify Store Pay-Per-Event (`Actor.charge`), or call `https://api.northwestwa.com` directly using Base USDC via the x402 protocol (v23 live surface: 38 MCP tools / 20 paid Base mainnet endpoints).
- **Zero-friction QA:** Every paid tool includes a free offline `*_sample` preview tool (`$0.0000` charge) so developers and agents can verify exact JSON schemas before spending a cent.
- **Strictly read-only:** Public data and read-only HTTP/DNS checks only. Never sends payments, never logs into private accounts, and never stores user secrets.

---

## v1 Tool Catalog (6 MCP Tools: 3 Flagship Paid + 3 Free Samples)

| Tool Name | Upstream Route | Apify PPE Event | Apify PPE Price (USD) | x402 Parity (Base USDC) | Purpose |
|---|---|---|---:|---:|---|
| `x402_manifest_drift` | `GET /mainnet/v1/x402-manifest-drift` | `nww-x402-manifest-drift` | `$0.15` | `0.1500 USDC` | Compare a seller origin's `/.well-known/x402` manifest against live unpaid HTTP 402 quotes across declared resources. |
| `x402_manifest_drift_sample` | `GET /v1/x402-manifest-drift/sample` | `nww-sample-preview` | `$0.00` | `0.0000 USDC` | Free offline sample JSON schema preview. |
| `ca_counterparty_dossier` | `GET /mainnet/v1/ca-counterparty-dossier` | `nww-ca-counterparty-dossier` | `$0.25` | `0.2500 USDC` | Compile a public Canadian organization dossier from Corporations Canada (OGL-Canada), GLEIF LEI (CC0), and domain DNS/MX/HTTPS signals. |
| `ca_counterparty_dossier_sample` | `GET /v1/ca-counterparty-dossier/sample` | `nww-sample-preview` | `$0.00` | `0.0000 USDC` | Free offline sample JSON schema preview. |
| `ca_energy_site_brief` | `GET /mainnet/v1/ca-energy-site-brief` | `nww-ca-energy-site-brief` | `$0.35` | `0.3500 USDC` | Composite Canadian solar PV yield (NRCan), nearby 2025 energy projects (NRCan), provincial generation mix (StatCan), and electricity trade (CER) brief under OGL-Canada. |
| `ca_energy_site_brief_sample` | `GET /v1/ca-energy-site-brief/sample` | `nww-sample-preview` | `$0.00` | `0.0000 USDC` | Free Edmonton, AB sample JSON schema preview. |

### Staged for v1.1 (Post-QA)
- `defi_vault_yield_oracle` (`0.0400 USDC` parity) — DeFi real-yield & vault risk oracle (staged behind Wave 3 Track A QA).
- `thorchain_bond_node_risk` (`0.0800 USDC` parity) — THORChain bond & node risk oracle (staged behind Wave 3 Track A QA).
- Upstream `circuit_breaker` fields are already passed through verbatim in `src/tools.ts` for seamless v1.1 DeFi oracle support.

---

## Quickstart

### 1. Standard Apify Actor Run (JSON Input)
Run in Apify Console, via Apify API, or from **n8n / Make** using the Apify node:

```json
{
  "tool": "ca_counterparty_dossier",
  "sampleMode": false,
  "name": "Shopify Inc.",
  "domain": "shopify.com"
}
```

To test the exact output schema for free (`$0.0000`), set `"sampleMode": true` or pick any `*_sample` tool.

### 2. Standby MCP Server (Claude Desktop, Cursor, MCP Clients)
When deployed with Apify Standby mode enabled (`usesStandbyMode: true`), the Actor exposes a Streamable HTTP JSON-RPC 2.0 MCP endpoint at:

- `GET /` or `GET /health` — Readiness check
- `POST /mcp` — Supports `initialize`, `ping`, `tools/list`, and `tools/call`

Example `tools/call` payload:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "x402_manifest_drift_sample",
    "arguments": {}
  }
}
```

---

## Dual-Rail Architecture & Auth Separation

Public callers on `api.northwestwa.com/mainnet/v1/*` always receive HTTP `402 Payment Required` for x402 Base USDC settlement. To let Apify handle 100% of fiat card billing via Pay-Per-Event without double-charging USDC or storing wallet private keys in the Actor:

1. **Free Sample Mode (Out of the Box):** Calls `/v1/*/sample` (HTTP 200, zero credentials, `$0.0000` charge).
2. **Live Apify Fiat-PPE Mode:** Sends two headers on Actor -> Worker requests:
   - `X-NWW-Apify-Actor-Key`: Read solely from Apify platform secret environment variable `NWW_APIFY_ACTOR_SECRET` (32-byte hex secret compared in constant time on the Worker against Cloudflare secret `APIFY_ACTOR_SHARED_SECRET`). Missing or invalid headers fall through to HTTP `402` and **never trigger an Apify PPE charge**.
   - `X-Apify-Run-Id`: Forwarded from `APIFY_ACTOR_RUN_ID` when present so the Worker logs `payment_rail: "apify_ppr"` separately from `x402_base_usdc` for clean accounting.

---

## Disclaimers & Data Attribution

- **Informational only:** All outputs are general informational snapshots compiled from public sources at request time. Nothing returned by this Actor constitutes legal, compliance, financial, investment, security, or engineering advice, nor an audit or endorsement of any entity or endpoint.
- **Verbatim pass-through:** Each tool preserves the upstream `disclaimer` field (and `circuit_breaker` field whenever present) verbatim in the response payload.
- **Public data licences:** Canadian government datasets are provided under the **Open Government Licence - Canada (OGL-Canada)** (Corporations Canada, Natural Resources Canada, Statistics Canada, Canada Energy Regulator); GLEIF LEI data is **CC0**.
- **Privacy:** Organization-level public fields and public HTTPS/DNS metadata only. No personal or private account data is collected or processed.
