#!/usr/bin/env node
/**
 * stdio transport entry point.
 *
 * Used by MCP clients (Claude Desktop, MCP Inspector, etc.) that spawn
 * the server as a child process and communicate via stdin/stdout.
 *
 * IMPORTANT: Never write logs to stdout here — it is reserved for the
 * MCP JSON-RPC protocol. Use stderr for all diagnostics.
 */

// Load .env files so any env-dependent config is available
import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, "..");

config({ path: resolve(projectRoot, ".env") });
config({ path: resolve(projectRoot, ".env.local"), override: true });

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";
import { printBanner } from "./banner.js";

async function main(): Promise<void> {
  const { server, catalog } = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  printBanner(catalog, { kind: "stdio" });
}

main().catch((error) => {
  process.stderr.write(
    `Fatal error: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exit(1);
});
