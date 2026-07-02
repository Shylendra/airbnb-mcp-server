/**
 * Startup banner printer — displays server identity, transport info,
 * and registered capabilities on boot. Writes to stderr to keep
 * stdout clean for MCP protocol traffic.
 */

import { hostname } from "node:os";
import type { ServerCatalog } from "./server.js";

// ── ANSI helpers ────────────────────────────────────────────────────────────

const useColor = Boolean(process.stderr.isTTY);

function c(code: number, s: string): string {
  return useColor ? `\x1b[${code}m${s}\x1b[0m` : s;
}

function bold(s: string): string {
  return c(1, s);
}
function dim(s: string): string {
  return c(2, s);
}
function cyan(s: string): string {
  return c(36, s);
}
function green(s: string): string {
  return c(32, s);
}
function yellow(s: string): string {
  return c(33, s);
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function section(title: string, items: string[]): string {
  const header = `${bold(title)} ${dim(`(${items.length})`)}`;
  const lines = items.map((item) => `  ${green("*")} ${item}`);
  return [header, ...lines].join("\n");
}

export type TransportInfo =
  | { kind: "stdio" }
  | {
      kind: "http";
      host: string;
      port: number;
      mcpUrl: string;
      healthUrl: string;
    };

export function printBanner(
  catalog: ServerCatalog,
  transport: TransportInfo,
): void {
  const { name, version, tools, resources, prompts } = catalog;

  const lines: string[] = [
    "",
    cyan("╔══════════════════════════════════════════════╗"),
    cyan("║       Airbnb MCP Server is running           ║"),
    cyan("╚══════════════════════════════════════════════╝"),
    "",
    `  Server:    ${bold(name)} v${version}`,
    `  Hostname:  ${hostname()}`,
    `  PID:       ${process.pid}`,
    `  Node:      ${process.version}`,
    `  Auth:      ${yellow("none (mock data — do not expose publicly)")}`,
    `  Data:      ${dim("50 listings · 20 users · 15 experiences · 200+ reviews")}`,
    "",
  ];

  if (transport.kind === "stdio") {
    lines.push(
      `  Transport: ${bold("stdio")}`,
      "",
      `  ${dim("Connect an MCP client to this process via stdin/stdout.")}`,
      `  ${dim("MCP Inspector:  npx @modelcontextprotocol/inspector node dist/stdio.js")}`,
      "",
    );
  } else {
    lines.push(
      `  Transport: ${bold("Streamable HTTP")}`,
      `  MCP URL:   ${cyan(transport.mcpUrl)}`,
      `  Health:    ${cyan(transport.healthUrl)}`,
      `  Listening: ${transport.host}:${transport.port}`,
      "",
      `  ${dim("MCP Inspector: npx @modelcontextprotocol/inspector")}`,
      `  ${dim("curl handshake:")}`,
      `  ${dim(`curl -X POST ${transport.mcpUrl} \\`)}`,
      `  ${dim(`  -H "Content-Type: application/json" \\`)}`,
      `  ${dim(`  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"curl","version":"1"}}}'`)}`,
      "",
    );
  }

  lines.push(
    bold("Capabilities"),
    "",
    section("Tools", tools),
    "",
    section("Resources", resources),
    "",
    section("Prompts", prompts),
    "",
    dim("Press Ctrl+C to stop."),
    "",
  );

  process.stderr.write(lines.join("\n") + "\n");
}
