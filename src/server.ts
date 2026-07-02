/**
 * Transport-agnostic MCP server factory.
 *
 * Builds an McpServer instance and registers all Airbnb capabilities
 * (tools, resources, prompts). Entry points (stdio, http) call createServer()
 * and then connect the transport they need.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerTools } from "./tools.js";
import { registerResources } from "./resources.js";
import { registerPrompts } from "./prompts.js";

// ── Catalog ─────────────────────────────────────────────────────────────────

/**
 * Public identity and inventory. Entry points read this to print a startup
 * banner listing every registered capability.
 */
export interface ServerCatalog {
  name: string;
  version: string;
  tools: string[];
  resources: string[];
  prompts: string[];
}

// ── Factory ─────────────────────────────────────────────────────────────────

export function createServer(): {
  server: McpServer;
  catalog: ServerCatalog;
} {
  const name = "airbnb-mcp-server";
  const version = "1.0.0";

  const server = new McpServer(
    { name, version },
    {
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
        logging: {},
      },
      instructions:
        "Airbnb MCP Server — provides mock Airbnb capabilities for LLM agents. " +
        "Search 50+ listings across 8 cities, book stays, message hosts, manage " +
        "wishlists, write reviews, host properties, and browse experiences. " +
        "All data is mock; no real bookings are made. Use search_listings to find " +
        "properties, create_booking to reserve, and get_price_quote for cost estimates. " +
        "For trip planning, try the plan-trip or trip-budget prompts.",
    },
  );

  // Register capabilities and capture their names for the banner
  const tools = registerTools(server);
  const resources = registerResources(server);
  const prompts = registerPrompts(server);

  const catalog: ServerCatalog = { name, version, tools, resources, prompts };

  return { server, catalog };
}
