/**
 * NorthWest Wa Verification & Canadian Energy MCP — Tool Registry & Upstream Client
 *
 * Read-only public data and verification endpoints only.
 * Brand: NorthWest Wa (https://northwestwa.com)
 *
 * Security & Billing Separation:
 * - Free *_sample tools call GET /v1/<slug>/sample (HTTP 200, $0.0000 PPE charge).
 * - Live paid tools call GET /mainnet/v1/<slug> with:
 *     - X-NWW-Apify-Actor-Key: read solely from process.env.NWW_APIFY_ACTOR_SECRET
 *     - X-Apify-Run-Id: forwarded from process.env.APIFY_ACTOR_RUN_ID when present
 * - Zero secrets, wallet keys, or private credentials live in source code.
 * - Missing/wrong X-NWW-Apify-Actor-Key falls through cleanly to HTTP 402 (never charged).
 */

export type ToolName =
  | "x402_manifest_drift"
  | "x402_manifest_drift_sample"
  | "ca_counterparty_dossier"
  | "ca_counterparty_dossier_sample"
  | "ca_energy_site_brief"
  | "ca_energy_site_brief_sample";

export type PpeEventName =
  | "nww-x402-manifest-drift"
  | "nww-ca-counterparty-dossier"
  | "nww-ca-energy-site-brief"
  | "nww-sample-preview";

export interface McpToolSpec {
  name: ToolName;
  title: string;
  /** Strictly <= 420 chars and starts with "Use when " */
  description: string;
  paid: boolean;
  usdcParity: string;
  ppeEventName: PpeEventName;
  ppePriceUsd: number;
  upstreamPath: string;
  samplePath: string;
  allowedParams: readonly string[];
  urlParams?: readonly string[];
  defaultDisclaimer: string;
  inputSchema: Record<string, unknown>;
  annotations: {
    readOnlyHint: true;
    openWorldHint: boolean;
  };
  _meta: Record<string, unknown>;
}

export const DEFAULT_API_BASE_URL = "https://api.northwestwa.com";
export const UPSTREAM_TIMEOUT_MS = 20_000;
/** Hard cap on upstream response body size (1 MiB) to protect 256-512 MB Actor memory. */
export const MAX_RESPONSE_BYTES = 1_048_576;
/** Own-zone hosts are rejected as caller-supplied check targets. */
export const OWN_ZONE = "northwestwa.com";

export const TOOLS: readonly McpToolSpec[] = [
  {
    name: "x402_manifest_drift",
    title: "x402 Manifest Drift (0.1500 USDC parity)",
    description:
      "Use when checking whether an x402 seller origin's /.well-known/x402 manifest matches live unpaid HTTP 402 quotes across declared resources (price, payTo, network, Bazaar schema). Read-only consistency check; never pays. Parity: 0.1500 USDC ($0.15 PPE). Informational only, not a security audit or endorsement.",
    paid: true,
    usdcParity: "0.1500 USDC",
    ppeEventName: "nww-x402-manifest-drift",
    ppePriceUsd: 0.15,
    upstreamPath: "/mainnet/v1/x402-manifest-drift",
    samplePath: "/v1/x402-manifest-drift/sample",
    allowedParams: ["origin", "url", "max_resources"],
    urlParams: ["origin", "url"],
    defaultDisclaimer:
      "Compares two of the seller's own published sources at check time; read-only consistency check, not a security audit or endorsement.",
    inputSchema: {
      type: "object",
      properties: {
        origin: {
          type: "string",
          format: "uri",
          description: "Seller public HTTPS origin to audit (e.g. https://seller.example.com); a full resource URL is normalized to its origin.",
        },
        url: {
          type: "string",
          format: "uri",
          description: "Alias for origin: seller public HTTPS origin or any HTTPS URL on that origin.",
        },
        max_resources: {
          type: "integer",
          minimum: 1,
          maximum: 15,
          default: 10,
          description: "Optional max declared resources to probe (1-15, default 10).",
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: {
      "apify/ppe_event": "nww-x402-manifest-drift",
      "apify/price_usd": 0.15,
      "x402/parity_usdc": "0.1500 USDC",
      "x402/network": "eip155:8453",
    },
  },
  {
    name: "x402_manifest_drift_sample",
    title: "x402 Manifest Drift Free Sample",
    description:
      "Use when previewing the x402 Manifest Drift JSON response schema and fields before running a paid audit. Offline sample output from NorthWest Wa. Free ($0.0000 PPE charge). Read-only informational preview only.",
    paid: false,
    usdcParity: "0.0000 USDC",
    ppeEventName: "nww-sample-preview",
    ppePriceUsd: 0.0,
    upstreamPath: "/v1/x402-manifest-drift/sample",
    samplePath: "/v1/x402-manifest-drift/sample",
    allowedParams: [],
    defaultDisclaimer:
      "Offline sample output for schema preview only. Read-only consistency check, not a security audit or endorsement.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: {
      "apify/ppe_event": "nww-sample-preview",
      "apify/price_usd": 0.0,
      "x402/parity_usdc": "0.0000 USDC",
    },
  },
  {
    name: "ca_counterparty_dossier",
    title: "Canadian Counterparty Dossier (0.2500 USDC parity)",
    description:
      "Use when checking a Canadian business counterparty before onboarding or payment using public federal corporate (Corporations Canada, OGL-Canada), GLEIF LEI (CC0), and optional domain DNS/MX/HTTPS signals. Organization-level public fields only. Parity: 0.2500 USDC ($0.25 PPE). Informational only, not legal, compliance, or financial advice.",
    paid: true,
    usdcParity: "0.2500 USDC",
    ppeEventName: "nww-ca-counterparty-dossier",
    ppePriceUsd: 0.25,
    upstreamPath: "/mainnet/v1/ca-counterparty-dossier",
    samplePath: "/v1/ca-counterparty-dossier/sample",
    allowedParams: ["corp_no", "bn9", "name", "lei", "domain"],
    defaultDisclaimer:
      "General information from public records only, not legal, compliance or financial advice.",
    inputSchema: {
      type: "object",
      properties: {
        corp_no: { type: "string", description: "Optional federal corporation number (5-10 digits)." },
        bn9: { type: "string", description: "Optional 9-digit Canadian Business Number." },
        name: { type: "string", description: "Optional organization legal name (2-160 chars)." },
        lei: { type: "string", description: "Optional 20-character ISO 17442 LEI." },
        domain: { type: "string", description: "Optional public business domain hostname (e.g. example.ca)." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: {
      "apify/ppe_event": "nww-ca-counterparty-dossier",
      "apify/price_usd": 0.25,
      "x402/parity_usdc": "0.2500 USDC",
      "x402/network": "eip155:8453",
    },
  },
  {
    name: "ca_counterparty_dossier_sample",
    title: "Canadian Counterparty Dossier Free Sample",
    description:
      "Use when previewing the Canadian Counterparty Dossier JSON response schema before calling the paid endpoint. Offline organization-level sample from NorthWest Wa. Free ($0.0000 PPE charge). Informational only, not legal, compliance, or financial advice.",
    paid: false,
    usdcParity: "0.0000 USDC",
    ppeEventName: "nww-sample-preview",
    ppePriceUsd: 0.0,
    upstreamPath: "/v1/ca-counterparty-dossier/sample",
    samplePath: "/v1/ca-counterparty-dossier/sample",
    allowedParams: [],
    defaultDisclaimer:
      "Offline sample output for schema preview only. General information from public records only, not legal, compliance or financial advice.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: {
      "apify/ppe_event": "nww-sample-preview",
      "apify/price_usd": 0.0,
      "x402/parity_usdc": "0.0000 USDC",
    },
  },
  {
    name: "ca_energy_site_brief",
    title: "Canadian Energy Site Brief (0.3500 USDC parity)",
    description:
      "Use when screening a Canadian site for NRCan PV solar yield (6 tilts, kWp scaling), nearby NRCan 2025 energy projects, StatCan provincial generation mix, and CER electricity trade (OGL-Canada). Parity: 0.3500 USDC ($0.35 PPE). Reference information only, not an engineering, financial, or generation forecast.",
    paid: true,
    usdcParity: "0.3500 USDC",
    ppeEventName: "nww-ca-energy-site-brief",
    ppePriceUsd: 0.35,
    upstreamPath: "/mainnet/v1/ca-energy-site-brief",
    samplePath: "/v1/ca-energy-site-brief/sample",
    allowedParams: ["municipality", "province", "lat", "lon", "radius_km", "kwp", "orientation", "project_type"],
    defaultDisclaimer:
      "General public-data reference information only (OGL-Canada: NRCan, StatCan, CER); not an engineering design, investment forecast, or financial advice.",
    inputSchema: {
      type: "object",
      properties: {
        municipality: { type: "string", description: "Canadian municipality name (e.g. Edmonton); use with optional province, OR provide lat and lon." },
        province: { type: "string", description: "Optional 2-letter province/territory code or name (AB, BC, ..., YT)." },
        lat: { type: "number", description: "Latitude in decimal degrees (WGS84), paired with lon instead of municipality." },
        lon: { type: "number", description: "Longitude in decimal degrees (WGS84), paired with lat instead of municipality." },
        radius_km: { type: "number", description: "Optional project search radius in km (1 to 500, default 50)." },
        kwp: { type: "number", description: "Optional DC solar system size in kWp (0.1 to 100000, default 1)." },
        orientation: { type: "string", description: "Optional array orientation slug (default latitude_tilt)." },
        project_type: { type: "string", description: "Optional NRCan project type filter (e.g. solar, wind, storage, hydro, hydrogen, ccs)." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: {
      "apify/ppe_event": "nww-ca-energy-site-brief",
      "apify/price_usd": 0.35,
      "x402/parity_usdc": "0.3500 USDC",
      "x402/network": "eip155:8453",
    },
  },
  {
    name: "ca_energy_site_brief_sample",
    title: "Canadian Energy Site Brief Free Sample",
    description:
      "Use when previewing the composite Canadian Energy Site Brief JSON schema (Edmonton, AB sample combining NRCan PV yield, 2025 projects, StatCan mix, and CER trade under OGL-Canada). Free ($0.0000 PPE charge). Reference only, not a forecast or advice.",
    paid: false,
    usdcParity: "0.0000 USDC",
    ppeEventName: "nww-sample-preview",
    ppePriceUsd: 0.0,
    upstreamPath: "/v1/ca-energy-site-brief/sample",
    samplePath: "/v1/ca-energy-site-brief/sample",
    allowedParams: [],
    defaultDisclaimer:
      "Offline sample output for schema preview only (OGL-Canada). Reference information only, not an engineering design, forecast, or financial advice.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: {
      "apify/ppe_event": "nww-sample-preview",
      "apify/price_usd": 0.0,
      "x402/parity_usdc": "0.0000 USDC",
    },
  },
];

export const TOOL_MAP = new Map<string, McpToolSpec>(TOOLS.map((t) => [t.name, t]));

function isPrivateIpv4(a: number, b: number): boolean {
  return (
    a === 10 ||
    a === 127 ||
    a === 0 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
}

/**
 * Detects IPv4-mapped / IPv4-compatible IPv6 literals in dotted or hex form, e.g.
 * ::ffff:127.0.0.1, ::ffff:7f00:1, ::ffff:0:7f00:1, 0:0:0:0:0:ffff:a00:1.
 * Returns the embedded IPv4 octets, or null when the literal is not IPv4-mapped.
 */
export function extractMappedIpv4(ipv6: string): [number, number, number, number] | null {
  let h = ipv6.toLowerCase();
  const zone = h.indexOf("%");
  if (zone >= 0) h = h.slice(0, zone);

  // Dotted-quad tail, e.g. ::ffff:127.0.0.1 or ::ffff:0:192.168.1.1
  const dotted = h.match(/^(.*:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (dotted) {
    const prefix = dotted[1];
    if (/^(::(ffff(:0)?|0*:0*:0*:0*:(ffff|0):?)|0:0:0:0:(0:)?(ffff|0):)$/.test(prefix) || /^::(ffff:)?$/.test(prefix)) {
      return [Number(dotted[2]), Number(dotted[3]), Number(dotted[4]), Number(dotted[5])];
    }
    return null;
  }

  // Hex form: expand :: and look for ffff (or all-zero) prefix + two hextets.
  const parts = h.split("::");
  if (parts.length > 2) return null;
  const left = parts[0] ? parts[0].split(":") : [];
  const right = parts.length === 2 && parts[1] ? parts[1].split(":") : [];
  let groups: string[];
  if (parts.length === 2) {
    const fill = 8 - left.length - right.length;
    if (fill < 0) return null;
    groups = [...left, ...Array<string>(fill).fill("0"), ...right];
  } else {
    groups = left;
  }
  if (groups.length !== 8 || !groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  const nums = groups.map((g) => parseInt(g, 16));
  const prefixZero = nums.slice(0, 5).every((n) => n === 0);
  if (!prefixZero) return null;
  const marker = nums[5];
  const mapped = marker === 0xffff;
  const compatible = marker === 0 && !(nums[6] === 0 && nums[7] <= 1); // exclude :: and ::1
  if (!mapped && !compatible) return null;
  return [nums[6] >> 8, nums[6] & 0xff, nums[7] >> 8, nums[7] & 0xff];
}

export function validatePublicHttpsUrl(raw: string, fieldName: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    throw new Error("Invalid URL in \"" + fieldName + "\": must be a valid public https:// URL.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("Invalid protocol in \"" + fieldName + "\": only https:// URLs are permitted.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Credentials in \"" + fieldName + "\" URL are not permitted.");
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  ) {
    throw new Error("Private or local hostname in \"" + fieldName + "\" is not permitted.");
  }
  // Own-zone guard: never let caller input point the check back at NorthWest Wa hosts.
  if (host === OWN_ZONE || host.endsWith("." + OWN_ZONE)) {
    throw new Error("NorthWest Wa own-zone hostname in \"" + fieldName + "\" is not permitted as a check target.");
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    if (isPrivateIpv4(Number(ipv4[1]), Number(ipv4[2]))) {
      throw new Error("Private or reserved IPv4 address in \"" + fieldName + "\" is not permitted.");
    }
  }
  if (host.startsWith("[")) {
    const inner = host.slice(1, -1);
    const mapped = extractMappedIpv4(inner);
    if (mapped) {
      // Block every IPv4-mapped IPv6 literal (private or public) to close SSRF bypasses via mapped forms.
      throw new Error("IPv4-mapped IPv6 address in \"" + fieldName + "\" is not permitted.");
    }
    if (
      inner === "::1" ||
      inner === "::" ||
      inner.startsWith("fc") ||
      inner.startsWith("fd") ||
      /^fe[89ab]/.test(inner)
    ) {
      throw new Error("Private or local IPv6 address in \"" + fieldName + "\" is not permitted.");
    }
  }
  return parsed.toString();
}

export interface UpstreamCallResult {
  ok: boolean;
  httpStatus: number;
  shouldCharge: boolean;
  ppeEventName: PpeEventName;
  usedSample: boolean;
  tool: ToolName;
  data: Record<string, unknown>;
}

/**
 * True when an HTTP 200 body signals stale data or a halted circuit breaker.
 * Such responses are returned to the caller but never charged (ready for v1.1 DeFi oracles).
 */
export function isStaleOrHalted(body: Record<string, unknown>): boolean {
  if (typeof body.status === "string" && body.status.toLowerCase() === "stale") return true;
  const cb = body.circuit_breaker;
  if (typeof cb === "string") return cb.toLowerCase() === "halted";
  if (cb && typeof cb === "object" && !Array.isArray(cb)) {
    const o = cb as Record<string, unknown>;
    if (typeof o.status === "string" && o.status.toLowerCase() === "halted") return true;
    if (o.stale_data === true) return true;
    if (o.chain_halt_detected === true) return true;
  }
  return false;
}

class ResponseTooLargeError extends Error {}

/**
 * Reads a response body with a hard byte cap (MAX_RESPONSE_BYTES).
 * Throws ResponseTooLargeError as soon as the cap is exceeded, cancelling the stream.
 */
async function readBodyWithCap(response: Response): Promise<string> {
  const declared = Number(response.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > MAX_RESPONSE_BYTES) {
    try { await response.body?.cancel(); } catch { /* ignore */ }
    throw new ResponseTooLargeError("Upstream response exceeds " + MAX_RESPONSE_BYTES + " bytes.");
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > MAX_RESPONSE_BYTES) {
        try { await reader.cancel(); } catch { /* ignore */ }
        throw new ResponseTooLargeError("Upstream response exceeds " + MAX_RESPONSE_BYTES + " bytes.");
      }
      chunks.push(value);
    }
  }
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    joined.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder("utf-8").decode(joined);
}

function errorResult(
  spec: McpToolSpec,
  useSample: boolean,
  httpStatus: number,
  data: Record<string, unknown>,
): UpstreamCallResult {
  return {
    ok: false,
    httpStatus,
    shouldCharge: false,
    ppeEventName: useSample ? "nww-sample-preview" : spec.ppeEventName,
    usedSample: useSample,
    tool: spec.name,
    data,
  };
}

/**
 * Calls the upstream NorthWest Wa API for a verified read-only tool.
 * - Never charges on non-200 responses, 3xx redirects, oversized bodies, or stale/halted bodies.
 * - Uses redirect: "manual" so upstream redirects are never followed.
 * - Enforces a hard 1 MiB response body cap.
 * - Preserves upstream disclaimer and circuit_breaker fields verbatim.
 * - Sends X-NWW-Apify-Actor-Key (from process.env.NWW_APIFY_ACTOR_SECRET)
 *   and X-Apify-Run-Id (from process.env.APIFY_ACTOR_RUN_ID) on live paid calls.
 */
export async function callUpstreamTool(
  toolName: string,
  rawArgs: Record<string, unknown> = {},
  options: { forceSample?: boolean; apiBaseUrl?: string } = {}
): Promise<UpstreamCallResult> {
  const spec = TOOL_MAP.get(toolName);
  if (!spec) {
    throw new Error("Unknown tool \"" + toolName + "\". Valid tools: " + TOOLS.map((t) => t.name).join(", "));
  }

  const useSample = !spec.paid || Boolean(options.forceSample);
  const baseUrl = (options.apiBaseUrl || process.env.NWW_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
  const path = useSample ? spec.samplePath : spec.upstreamPath;
  const targetUrl = new URL(baseUrl + path);

  if (!useSample) {
    for (const key of spec.allowedParams) {
      const value = rawArgs[key];
      if (value === undefined || value === null || value === "") continue;
      if (spec.urlParams?.includes(key)) {
        const cleanUrl = validatePublicHttpsUrl(String(value), key);
        targetUrl.searchParams.set(key, cleanUrl);
      } else {
        targetUrl.searchParams.set(key, String(value).trim());
      }
    }

    if (spec.name === "x402_manifest_drift" && !targetUrl.searchParams.has("origin") && !targetUrl.searchParams.has("url")) {
      throw new Error('x402_manifest_drift requires either "origin" or "url" (public https:// URL).');
    }
    if (spec.name === "ca_counterparty_dossier" && !spec.allowedParams.some((p) => targetUrl.searchParams.has(p))) {
      throw new Error('ca_counterparty_dossier requires at least one parameter: "corp_no", "bn9", "name", "lei", or "domain".');
    }
    if (
      spec.name === "ca_energy_site_brief" &&
      !targetUrl.searchParams.has("municipality") &&
      !(targetUrl.searchParams.has("lat") && targetUrl.searchParams.has("lon"))
    ) {
      throw new Error('ca_energy_site_brief requires either "municipality" (with optional "province") OR both "lat" and "lon".');
    }
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "nww-apify-mcp-actor/1.0.0 (+https://northwestwa.com)",
  };

  if (!useSample) {
    const actorSecret = process.env.NWW_APIFY_ACTOR_SECRET?.trim();
    if (actorSecret) {
      headers["X-NWW-Apify-Actor-Key"] = actorSecret;
    }
    const runId = process.env.APIFY_ACTOR_RUN_ID?.trim();
    if (runId) {
      headers["X-Apify-Run-Id"] = runId;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  let response: Response;
  let rawText: string;
  try {
    response = await fetch(targetUrl.toString(), {
      method: "GET",
      headers,
      redirect: "manual",
      signal: controller.signal,
    });

    // Any 3xx redirect (or opaque redirect) is treated as an uncharged upstream error.
    if ((response.status >= 300 && response.status < 400) || response.type === "opaqueredirect") {
      try { await response.body?.cancel(); } catch { /* ignore */ }
      return errorResult(spec, useSample, response.status, {
        error: "upstream_redirect_blocked",
        http_status: response.status,
        tool: spec.name,
        message: "Upstream returned a redirect, which this Actor never follows. No PPE event was charged.",
        disclaimer: spec.defaultDisclaimer,
      });
    }

    try {
      rawText = await readBodyWithCap(response);
    } catch (err) {
      if (err instanceof ResponseTooLargeError) {
        return errorResult(spec, useSample, response.status, {
          error: "upstream_response_too_large",
          http_status: response.status,
          tool: spec.name,
          message: "Upstream response exceeded the 1 MiB safety cap. No PPE event was charged.",
          disclaimer: spec.defaultDisclaimer,
        });
      }
      throw err;
    }
  } finally {
    clearTimeout(timeout);
  }

  let parsedBody: Record<string, unknown>;
  try {
    const json = JSON.parse(rawText);
    parsedBody = typeof json === "object" && json !== null && !Array.isArray(json) ? (json as Record<string, unknown>) : { value: json };
  } catch {
    parsedBody = { raw_body: rawText.slice(0, 1000) };
  }

  if (response.status === 402) {
    return errorResult(spec, useSample, 402, {
      error: "payment_rail_not_configured",
      http_status: 402,
      tool: spec.name,
      message: "Live Apify fiat-PPE routing requires the Apify platform secret NWW_APIFY_ACTOR_SECRET to be configured by NorthWest Wa. No PPE event was charged. Use the free *_sample tool for schema preview or call api.northwestwa.com directly via x402 Base USDC.",
      x402_parity: spec.usdcParity,
      disclaimer: spec.defaultDisclaimer,
    });
  }

  if (!response.ok) {
    return errorResult(spec, useSample, response.status, {
      error: "upstream_error",
      http_status: response.status,
      tool: spec.name,
      upstream: parsedBody,
      disclaimer: typeof parsedBody.disclaimer === "string" ? parsedBody.disclaimer : spec.defaultDisclaimer,
    });
  }

  const output: Record<string, unknown> = { ...parsedBody };
  if (typeof parsedBody.disclaimer === "string") {
    output.disclaimer = parsedBody.disclaimer;
  } else {
    output.disclaimer = spec.defaultDisclaimer;
  }

  if ("circuit_breaker" in parsedBody) {
    output.circuit_breaker = parsedBody.circuit_breaker;
  }

  const staleOrHalted = isStaleOrHalted(parsedBody);
  const chargeable = !useSample && spec.paid && !staleOrHalted;

  output._actor_meta = {
    provider: "NorthWest Wa",
    website: "https://northwestwa.com",
    tool: spec.name,
    sample_mode: useSample,
    ppe_event: useSample ? "nww-sample-preview" : spec.ppeEventName,
    ppe_charged_usd: chargeable ? spec.ppePriceUsd : 0.0,
    x402_parity: useSample ? "0.0000 USDC" : spec.usdcParity,
    stale_or_halted: staleOrHalted,
  };

  return {
    ok: true,
    httpStatus: response.status,
    shouldCharge: chargeable,
    ppeEventName: useSample ? "nww-sample-preview" : spec.ppeEventName,
    usedSample: useSample,
    tool: spec.name,
    data: output,
  };
}
