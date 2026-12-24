/**
 * NorthWest Wa Verification & Canadian Energy MCP — Dual-Mode Entry Point
 *
 * Mode 1: Apify Standby / Streamable HTTP MCP Server (ACTOR_STANDBY_PORT / APIFY_META_ORIGIN=STANDBY)
 *   - GET / and GET /health -> readiness probe (HTTP 200)
 *   - POST /mcp             -> JSON-RPC 2.0 MCP server (initialize, ping, tools/list, tools/call)
 *
 * Mode 2: Standard Apify Actor Run
 *   - Reads Actor.getInput(), runs selected tool, charges PPE only on HTTP 200 paid success,
 *     and pushes structured JSON to the default Apify Dataset.
 */

import http from "node:http";
import { Actor } from "apify";
import { TOOLS, callUpstreamTool, type McpToolSpec } from "./tools.js";

const SERVER_INFO = {
  name: "nww-verification-energy-mcp",
  version: "1.0.0",
};

const MCP_PROTOCOL_VERSION = "2025-03-26";

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function serializeMcpTool(t: McpToolSpec) {
  return {
    name: t.name,
    title: t.title,
    description: t.description,
    inputSchema: t.inputSchema,
    annotations: t.annotations,
    _meta: t._meta,
  };
}

function sendJson(res: http.ServerResponse, statusCode: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

async function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  const MAX_BYTES = 256 * 1024;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_BYTES) {
      throw new Error("Request body exceeds 256 KB limit.");
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  return text ? JSON.parse(text) : {};
}

async function handleMcpRequest(rpc: JsonRpcRequest): Promise<{ status: number; body: unknown | null }> {
  const id = rpc.id ?? null;
  const method = rpc.method;

  if (rpc.jsonrpc !== "2.0" || typeof method !== "string") {
    return {
      status: 400,
      body: { jsonrpc: "2.0", id, error: { code: -32600, message: "Invalid JSON-RPC 2.0 request." } },
    };
  }

  if (method === "notifications/initialized") return { status: 202, body: null };
  if (method === "ping") return { status: 200, body: { jsonrpc: "2.0", id, result: {} } };

  if (method === "initialize") {
    return {
      status: 200,
      body: {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
        },
      },
    };
  }

  if (method === "tools/list") {
    return {
      status: 200,
      body: { jsonrpc: "2.0", id, result: { tools: TOOLS.map(serializeMcpTool) } },
    };
  }

  if (method === "tools/call") {
    const params = (rpc.params || {}) as { name?: string; arguments?: Record<string, unknown> };
    if (typeof params.name !== "string") {
      return {
        status: 200,
        body: { jsonrpc: "2.0", id, error: { code: -32602, message: 'Missing required string parameter "name".' } },
      };
    }

    try {
      const result = await callUpstreamTool(params.name, params.arguments || {});
      if (result.ok && result.shouldCharge) {
        await Actor.charge({ eventName: result.ppeEventName });
      }
      return {
        status: 200,
        body: {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(result.data, null, 2) }],
            structuredContent: result.data,
            isError: !result.ok,
          },
        },
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        status: 200,
        body: {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify({ error: message }, null, 2) }],
            isError: true,
          },
        },
      };
    }
  }

  return {
    status: 200,
    body: { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found: " + method } },
  };
}

async function startStandbyMcpServer(): Promise<void> {
  const port = Number(process.env.ACTOR_STANDBY_PORT || process.env.APIFY_CONTAINER_PORT || 4321);

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || "/", "http://127.0.0.1:" + port);

    if (
      req.method === "GET" &&
      (reqUrl.pathname === "/" ||
        reqUrl.pathname === "/health" ||
        req.headers["x-apify-container-server-readiness-probe"])
    ) {
      sendJson(res, 200, {
        status: "ok",
        service: SERVER_INFO.name,
        version: SERVER_INFO.version,
        mcp_endpoint: "/mcp",
        tools: TOOLS.length,
        read_only: true,
      });
      return;
    }

    if (req.method === "POST" && reqUrl.pathname === "/mcp") {
      try {
        const body = (await readJsonBody(req)) as JsonRpcRequest;
        const { status, body: reply } = await handleMcpRequest(body);
        if (reply === null) {
          res.writeHead(status);
          res.end();
        } else {
          sendJson(res, status, reply);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Malformed JSON body.";
        sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message } });
      }
      return;
    }

    sendJson(res, 404, {
      error: "not_found",
      message: "Use GET / for health or POST /mcp for Streamable HTTP MCP JSON-RPC 2.0.",
    });
  });

  server.listen(port, "0.0.0.0", () => {
    console.log("[" + SERVER_INFO.name + "] Standby MCP server listening on :" + port + " (/mcp)");
  });
}

async function runStandardActor(): Promise<void> {
  const input = ((await Actor.getInput()) || {}) as Record<string, unknown>;
  const toolName = typeof input.tool === "string" && input.tool.trim() ? input.tool.trim() : "x402_manifest_drift_sample";
  const forceSample = Boolean(input.sampleMode);

  const result = await callUpstreamTool(toolName, input, { forceSample });

  if (result.ok && result.shouldCharge) {
    await Actor.charge({ eventName: result.ppeEventName });
  }

  await Actor.pushData(result.data);
  if (!result.ok) {
    console.warn("[" + SERVER_INFO.name + "] Tool " + toolName + " returned HTTP " + result.httpStatus + " (not charged).");
  }
}

await Actor.init();

const isStandby = process.env.APIFY_META_ORIGIN === "STANDBY" || Boolean(process.env.ACTOR_STANDBY_PORT);

if (isStandby) {
  await startStandbyMcpServer();
} else {
  try {
    await runStandardActor();
  } finally {
    await Actor.exit();
  }
}
