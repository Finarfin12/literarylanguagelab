// lib/mcp/server.ts
// Dispatcher JSON-RPC 2.0 untuk MCP Streamable HTTP (tanpa SDK). Murni: tidak tahu HTTP maupun Supabase,
// sehingga diuji langsung. Mendukung initialize, ping, tools/list, tools/call, dan notifikasi.
// Spesifikasi: https://modelcontextprotocol.io/specification/2025-06-18/basic/transports

import { validate } from "./schema";
import { ToolError, type McpTool, type ToolContext } from "./types";

export const SERVER_INFO = { name: "lll-admin", title: "Literary Language Lab admin", version: "0.6.0" };
export const SUPPORTED_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
export const MAX_BODY_BYTES = 1_000_000;

export type JsonRpcId = string | number | null;
export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: JsonRpcId;
  method: string;
  params?: Record<string, unknown>;
}
export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: JsonRpcId;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export const RPC = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL: -32603,
} as const;

export interface CallRecord {
  tool: string;
  args: unknown;
  status: "ok" | "error" | "denied";
  error?: string;
}

export interface DispatchOptions {
  tools: McpTool[];
  ctx: ToolContext;
  /** Alat yang disembunyikan dari tools/list dan ditolak di tools/call (mis. alat tulis untuk token OAuth hanya-baca). */
  hiddenTools?: Set<string>;
  /** Dipanggil setelah setiap tools/call (untuk audit). */
  onCall?: (record: CallRecord) => Promise<void> | void;
}

const err = (id: JsonRpcId, code: number, message: string, data?: unknown): JsonRpcResponse => ({
  jsonrpc: "2.0",
  id,
  error: { code, message, ...(data === undefined ? {} : { data }) },
});

export function toolDescriptor(t: McpTool) {
  return {
    name: t.name,
    description: t.description,
    inputSchema: { type: "object", additionalProperties: false, ...t.inputSchema },
    annotations: { readOnlyHint: !t.write, destructiveHint: t.write && t.name === "delete_text", idempotentHint: !t.write, openWorldHint: false },
  };
}

function textResult(data: unknown, isError = false) {
  const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  return { content: [{ type: "text", text: text.length > 200_000 ? `${text.slice(0, 200_000)}\n…(truncated)` : text }], ...(isError ? { isError: true } : { structuredContent: data && typeof data === "object" && !Array.isArray(data) ? data : { result: data } }) };
}

async function callTool(params: Record<string, unknown> | undefined, opts: DispatchOptions) {
  const name = typeof params?.name === "string" ? params.name : "";
  const tool = opts.tools.find((t) => t.name === name);
  if (!tool) return { unknown: true as const, name };
  if (opts.hiddenTools?.has(name)) {
    const message = `The tool ${name} changes data and needs the mcp:write permission. Reconnect this app and allow changing data.`;
    await opts.onCall?.({ tool: name, args: params?.arguments ?? {}, status: "denied", error: message });
    return { result: textResult(message, true) };
  }
  const args = (params?.arguments ?? {}) as Record<string, unknown>;
  const problems = validate(args, { ...tool.inputSchema, type: "object" });
  if (problems.length > 0) {
    const message = `Invalid arguments for ${name}: ${problems.join("; ")}`;
    await opts.onCall?.({ tool: name, args, status: "error", error: message });
    return { result: textResult(message, true) };
  }
  try {
    const out = await tool.handler(args, opts.ctx);
    await opts.onCall?.({ tool: name, args, status: "ok" });
    return { result: textResult(out.data) };
  } catch (e) {
    // ToolError = pesan aman untuk klien; galat lain disamarkan agar detail internal tidak bocor.
    const message = e instanceof ToolError ? e.message : "Internal error while running the tool.";
    if (!(e instanceof ToolError)) console.error(`[mcp] ${name} gagal:`, e instanceof Error ? e.message : e);
    await opts.onCall?.({ tool: name, args, status: "error", error: message });
    return { result: textResult(message, true) };
  }
}

/** Satu pesan JSON-RPC -> respons (null untuk notifikasi/respons klien yang tidak perlu dijawab). */
export async function dispatch(message: unknown, opts: DispatchOptions): Promise<JsonRpcResponse | null> {
  if (!message || typeof message !== "object" || Array.isArray(message)) return err(null, RPC.INVALID_REQUEST, "Request must be a JSON object.");
  const req = message as Partial<JsonRpcRequest> & { result?: unknown; error?: unknown };
  if (req.jsonrpc !== "2.0") return err((req.id as JsonRpcId) ?? null, RPC.INVALID_REQUEST, "jsonrpc must be \"2.0\".");
  // Respons dari klien (mis. balasan ping server) dan notifikasi tidak dijawab.
  if (req.method === undefined && (req.result !== undefined || req.error !== undefined)) return null;
  if (typeof req.method !== "string") return err((req.id as JsonRpcId) ?? null, RPC.INVALID_REQUEST, "method is required.");
  const isNotification = req.id === undefined;
  const id = (req.id ?? null) as JsonRpcId;
  const params = (req.params && typeof req.params === "object" ? req.params : undefined) as Record<string, unknown> | undefined;

  if (isNotification) return null; // notifications/initialized, notifications/cancelled, dst.

  switch (req.method) {
    case "initialize": {
      const asked = typeof params?.protocolVersion === "string" ? params.protocolVersion : "";
      const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(asked) ? asked : SUPPORTED_PROTOCOL_VERSIONS[0];
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
          instructions:
            "Admin tools for Literary Language Lab: content (lessons, units, grammar, texts, idioms), AI providers/models/routing, users and usage. API keys are never readable or writable here. Deletes are archives/drafts, except delete_text with confirm:true.",
        },
      };
    }
    case "ping":
      return { jsonrpc: "2.0", id, result: {} };
    case "tools/list":
      return { jsonrpc: "2.0", id, result: { tools: opts.tools.filter((t) => !opts.hiddenTools?.has(t.name)).map(toolDescriptor) } };
    case "tools/call": {
      const out = await callTool(params, opts);
      if ("unknown" in out) return err(id, RPC.INVALID_PARAMS, `Unknown tool: ${out.name || "(missing name)"}`);
      return { jsonrpc: "2.0", id, result: out.result };
    }
    default:
      return err(id, RPC.METHOD_NOT_FOUND, `Method not found: ${req.method}`);
  }
}

/** Isi body POST (objek atau batch) -> respons HTTP: status + body (null = 202 tanpa isi). */
export async function handleBody(raw: string, opts: DispatchOptions): Promise<{ status: number; body: unknown | null }> {
  if (raw.length > MAX_BODY_BYTES) return { status: 413, body: err(null, RPC.INVALID_REQUEST, "Request body too large.") };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: 400, body: err(null, RPC.PARSE_ERROR, "Parse error: body is not valid JSON.") };
  }
  if (Array.isArray(parsed)) {
    if (parsed.length === 0 || parsed.length > 20) return { status: 400, body: err(null, RPC.INVALID_REQUEST, "Batch must contain 1–20 messages.") };
    const out = (await Promise.all(parsed.map((m) => dispatch(m, opts)))).filter((r): r is JsonRpcResponse => r !== null);
    return out.length > 0 ? { status: 200, body: out } : { status: 202, body: null };
  }
  const res = await dispatch(parsed, opts);
  if (!res) return { status: 202, body: null };
  return { status: res.error && res.error.code === RPC.INVALID_REQUEST ? 400 : 200, body: res };
}
