/**
 * Structured JSON logger for HTTP request/response observability.
 * Logs to stderr so stdout stays clean for MCP protocol traffic.
 */

import type { IncomingMessage, ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";

// ── Configuration ───────────────────────────────────────────────────────────

const MAX_LOG_BODY_CHARS = parseInt(
  process.env.MCP_LOG_BODY_LIMIT ?? "4000",
  10,
);

const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "proxy-authorization",
  "set-cookie",
  "x-api-key",
]);

const SENSITIVE_KEYS =
  /api[_-]?key|authorization|auth|cookie|password|secret|token/i;

// ── Types ───────────────────────────────────────────────────────────────────

type JsonLike =
  | string
  | number
  | boolean
  | null
  | JsonLike[]
  | { [key: string]: JsonLike };

interface RequestWithBody extends IncomingMessage {
  body?: unknown;
}

interface ResponseCapture {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  bytes: number;
  body: string | null;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function log(
  level: string,
  event: string,
  fields: Record<string, JsonLike>,
): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...fields,
  };
  process.stderr.write(JSON.stringify(entry) + "\n");
}

function redactHeader(key: string, value: string | string[] | undefined): string {
  if (!value) return "";
  if (SENSITIVE_HEADERS.has(key.toLowerCase())) return "[redacted]";
  return Array.isArray(value) ? value.join(", ") : value;
}

function redactValue(
  obj: unknown,
  depth: number = 0,
  seen: WeakSet<object> = new WeakSet(),
): unknown {
  if (depth > 10) return "[max depth]";
  if (obj === null || typeof obj !== "object") return obj;
  if (seen.has(obj as object)) return "[circular]";
  seen.add(obj as object);

  if (Array.isArray(obj)) {
    return obj.map((v) => redactValue(v, depth + 1, seen));
  }

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.test(key)) {
      result[key] = "[redacted]";
    } else {
      result[key] = redactValue(value, depth + 1, seen);
    }
  }
  return result;
}

function limit(s: string): string {
  if (s.length <= MAX_LOG_BODY_CHARS) return s;
  return s.slice(0, MAX_LOG_BODY_CHARS) + `...[truncated ${s.length - MAX_LOG_BODY_CHARS} chars]`;
}

function formatBody(body: unknown): string {
  if (body === undefined || body === null) return "";
  try {
    const redacted = redactValue(body);
    return limit(JSON.stringify(redacted));
  } catch {
    return "[unserializable body]";
  }
}

function parseResponseBody(chunks: Buffer[]): string | null {
  const raw = Buffer.concat(chunks).toString("utf8");
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Detect SSE event stream
  if (trimmed.startsWith("event:") || trimmed.startsWith("data:")) {
    return "[sse stream]";
  }

  // Try JSON
  try {
    const parsed = JSON.parse(trimmed);
    return limit(JSON.stringify(redactValue(parsed)));
  } catch {
    return limit(trimmed);
  }
}

function clientIp(req: IncomingMessage): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string") return fwd.split(",")[0]!.trim();
  return req.socket?.remoteAddress ?? "unknown";
}

function captureResponse(res: ServerResponse): {
  capture: ResponseCapture;
  chunks: Buffer[];
} {
  const chunks: Buffer[] = [];
  const originalWrite = res.write.bind(res);
  const originalEnd = res.end.bind(res);

  const capture: ResponseCapture = {
    status: res.statusCode,
    headers: { ...res.getHeaders() } as Record<string, string | string[] | undefined>,
    bytes: 0,
    body: null,
  };

  // Monkey-patch to buffer response body
  (res as unknown as { write: typeof res.write }).write = function (
    chunk: unknown,
    ...args: unknown[]
  ): boolean {
    if (chunk instanceof Buffer) {
      chunks.push(chunk);
    } else if (typeof chunk === "string") {
      chunks.push(Buffer.from(chunk));
    }
    return originalWrite(
      chunk as Parameters<typeof originalWrite>[0],
      ...(args as [any]),
    );
  };

  (res as unknown as { end: typeof res.end }).end = function (
    chunk?: unknown,
    ...args: unknown[]
  ): ReturnType<typeof res.end> {
    if (chunk instanceof Buffer) {
      chunks.push(chunk);
    } else if (typeof chunk === "string") {
      chunks.push(Buffer.from(chunk));
    }
    return originalEnd(
      chunk as Parameters<typeof originalEnd>[0],
      ...(args as [any]),
    );
  };

  return { capture, chunks };
}

// ── Public API ──────────────────────────────────────────────────────────────

export function logRequestStart(req: RequestWithBody, requestId: string): void {
  const url = req.url ?? "/";
  log("info", "http.request", {
    requestId,
    method: req.method ?? "UNKNOWN",
    url,
    client: { ip: clientIp(req) },
    headers: Object.fromEntries(
      Object.entries(req.headers).map(([k, v]) => [k, redactHeader(k, v)]),
    ),
    body: req.body ? JSON.parse(formatBody(req.body)) : undefined,
  });
}

export function observeResponse(
  res: ServerResponse,
  requestId: string,
  startTime: [number, number],
): void {
  const { capture, chunks } = captureResponse(res);

  const finalize = () => {
    const diff = process.hrtime(startTime);
    const durationMs = Math.round(diff[0] * 1000 + diff[1] / 1e6);
    capture.status = res.statusCode;
    capture.bytes = chunks.reduce((sum, b) => sum + b.length, 0);
    capture.body = parseResponseBody(chunks);

    const event = res.writableFinished ? "http.response" : "http.response_aborted";
    log("info", event, {
      requestId,
      durationMs,
      status: capture.status,
      bytes: capture.bytes,
      ...(capture.body ? { body: capture.body } : {}),
    });
  };

  res.once("finish", finalize);
  res.once("close", () => {
    if (!res.writableFinished) finalize();
  });
}

export function logRequestError(
  error: Error,
  requestId: string,
): void {
  log("error", "http.error", {
    requestId,
    message: error.message,
    stack: error.stack ?? "",
  });
}
