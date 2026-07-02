/**
 * Streamable HTTP transport entry point.
 *
 * Exposes the MCP server over HTTP with session management:
 *   POST /mcp    — JSON-RPC requests (initialize new session or continue existing)
 *   GET  /mcp    — Open SSE stream for server→client notifications
 *   DELETE /mcp  — Terminate a session
 *   GET  /health — Health check
 *
 * Intended for local testing only — no authentication.
 *
 * Env files are loaded in this order (later overrides win):
 *   1. .env          — shared defaults (optional)
 *   2. .env.local    — local overrides, gitignored
 */

// Load .env files before anything else reads process.env
import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, "..");

// .env first, .env.local second (local overrides win)
config({ path: resolve(projectRoot, ".env") });
config({ path: resolve(projectRoot, ".env.local"), override: true });

import express from "express";
import { randomUUID } from "node:crypto";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.js";
import { printBanner, type TransportInfo } from "./banner.js";
import {
  logRequestStart,
  observeResponse,
  logRequestError,
} from "./logging.js";

// ── Configuration ───────────────────────────────────────────────────────────

const PORT = parseInt(process.env.PORT ?? "3000", 10);
const HOST = process.env.HOST ?? (process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1");

if (isNaN(PORT) || PORT < 1 || PORT > 65535) {
  process.stderr.write(`Invalid PORT: ${process.env.PORT}. Must be 1-65535.\n`);
  process.exit(1);
}

// ── Express setup ───────────────────────────────────────────────────────────

const app = express();
app.use(express.json({ limit: "4mb" }));

// Request logging middleware
app.use((req, _res, next) => {
  const requestId = randomUUID();
  (req as unknown as Record<string, unknown>).requestId = requestId;
  const startTime = process.hrtime();

  logRequestStart(
    req as unknown as Parameters<typeof logRequestStart>[0],
    requestId,
  );
  observeResponse(_res, requestId, startTime);

  _res.setHeader("X-Request-Id", requestId);
  next();
});

// ── Session store ───────────────────────────────────────────────────────────

const transports: Record<string, StreamableHTTPServerTransport> = {};

// ── Helpers ─────────────────────────────────────────────────────────────────

function writePostError(res: express.Response, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  res.status(500).json({
    jsonrpc: "2.0",
    error: { code: -32603, message },
    id: null,
  });
}

function writeSessionError(
  res: express.Response,
  status: number,
  message: string,
): void {
  res.status(status).type("text/plain").send(message);
}

function warnIfPublicBind(host: string): void {
  if (host === "0.0.0.0" || host === "::") {
    process.stderr.write(
      `\n⚠  WARNING: Binding to ${host}. This server has NO authentication.\n` +
        "   Do not expose it on a public network.\n\n",
    );
  }
}

// ── Routes ──────────────────────────────────────────────────────────────────

app.post("/mcp", async (req, res) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;

  // Reuse existing session
  if (sessionId && transports[sessionId]) {
    try {
      await transports[sessionId]!.handleRequest(req, res, req.body);
    } catch (error) {
      logRequestError(
        error instanceof Error ? error : new Error(String(error)),
        (req as unknown as Record<string, string>).requestId as string,
      );
      writePostError(res, error);
    }
    return;
  }

  // New session — must be an initialize request
  if (!sessionId && req.body?.method === "initialize") {
    try {
      const { server } = createServer();
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (id) => {
          transports[id] = transport;
        },
      });

      // Clean up on session close
      transport.onclose = () => {
        const sid = Object.keys(transports).find(
          (k) => transports[k] === transport,
        );
        if (sid) delete transports[sid];
      };

      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      logRequestError(
        error instanceof Error ? error : new Error(String(error)),
        (req as unknown as Record<string, string>).requestId as string,
      );
      writePostError(res, error);
    }
    return;
  }

  // Missing session and not an initialize request
  writeSessionError(
    res,
    400,
    "Missing or invalid Mcp-Session-Id header. Send an initialize request first.",
  );
});

// GET /mcp — SSE stream for server→client push
app.get("/mcp", async (req, res) => {
  await handleSessionRequest(req, res);
});

// DELETE /mcp — terminate session
app.delete("/mcp", async (req, res) => {
  await handleSessionRequest(req, res);
});

async function handleSessionRequest(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;
  if (!sessionId || !transports[sessionId]) {
    writeSessionError(res, 400, "Missing or invalid Mcp-Session-Id header.");
    return;
  }
  try {
    await transports[sessionId]!.handleRequest(req, res);
  } catch (error) {
    logRequestError(
      error instanceof Error ? error : new Error(String(error)),
      (req as unknown as Record<string, string>).requestId as string,
    );
    writeSessionError(res, 500, "Session error.");
  }
}

// Health check
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    transport: "streamable-http",
    sessions: Object.keys(transports).length,
  });
});

// ── Startup ─────────────────────────────────────────────────────────────────

const httpServer = app.listen(PORT, HOST, () => {
  const { catalog } = createServer();
  warnIfPublicBind(HOST);
  const transportInfo: TransportInfo = {
    kind: "http",
    host: HOST,
    port: PORT,
    mcpUrl: `http://${HOST}:${PORT}/mcp`,
    healthUrl: `http://${HOST}:${PORT}/health`,
  };
  printBanner(catalog, transportInfo);
});

httpServer.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    process.stderr.write(
      `\n❌  Port ${PORT} is already in use.\n` +
        `   Try: PORT=3001 npm run start:http\n\n`,
    );
    process.exit(1);
  }
  throw error;
});
