import { createServer } from "node:http";
import { AddressInfo } from "node:net";
import { handleRequest } from "../index.js";

const server = createServer(handleRequest);

function listen(): Promise<number> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      resolve((server.address() as AddressInfo).port);
    });
  });
}

function close(): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

async function rpc(baseUrl: string, method: string, params?: unknown): Promise<unknown> {
  const response = await fetch(`${baseUrl}/api/mcp`, {
    method: "POST",
    headers: {
      "Accept": "application/json, text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method,
      params,
    }),
  });

  const body = await response.json();
  if (!response.ok || body.error) {
    throw new Error(`${method} failed: ${JSON.stringify(body)}`);
  }
  return body.result;
}

const expectedTools = [
  "search_listings",
  "search_experiences",
  "get_listing_details",
  "get_listing_availability",
  "get_experience_details",
  "get_price_quote",
  "create_booking",
  "get_booking",
  "cancel_booking",
  "modify_booking",
  "list_my_bookings",
  "get_user_profile",
  "get_host_profile",
  "get_reviews_for_user",
  "get_reviews_for_listing",
  "send_message",
  "start_conversation",
  "get_conversation",
  "list_conversations",
  "create_wishlist",
  "get_wishlists",
  "get_wishlist",
  "add_to_wishlist",
  "remove_from_wishlist",
  "create_listing",
  "update_listing",
  "set_availability",
  "set_pricing",
  "get_earnings_dashboard",
];

const expectedPrompts = [
  "plan-trip",
  "host-onboarding",
  "resolve-booking-issue",
  "write-review",
  "compare-listings",
  "trip-budget",
];

const port = await listen();
const baseUrl = `http://127.0.0.1:${port}`;

try {
  const health = await fetch(`${baseUrl}/api/health`);
  if (!health.ok) {
    throw new Error(`health check failed with status ${health.status}`);
  }

  await rpc(baseUrl, "initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "vercel-smoke", version: "1.0.0" },
  });

  const toolsResult = (await rpc(baseUrl, "tools/list")) as { tools?: Array<{ name: string }> };
  const toolNames = toolsResult.tools?.map((tool) => tool.name) ?? [];
  for (const expected of expectedTools) {
    if (!toolNames.includes(expected)) {
      throw new Error(`tools/list missing ${expected}; found ${toolNames.length} tools`);
    }
  }
  console.log(`tools/list verified: ${toolNames.length} tools`);

  const promptsResult = (await rpc(baseUrl, "prompts/list")) as { prompts?: Array<{ name: string }> };
  const promptNames = promptsResult.prompts?.map((prompt) => prompt.name) ?? [];
  for (const expected of expectedPrompts) {
    if (!promptNames.includes(expected)) {
      throw new Error(`prompts/list missing ${expected}; found ${promptNames.length} prompts`);
    }
  }
  console.log(`prompts/list verified: ${promptNames.length} prompts`);

  // Test a tool call
  const searchResult = (await rpc(baseUrl, "tools/call", {
    name: "search_listings",
    arguments: { location: "Tokyo", limit: 3 },
  })) as { content?: Array<{ text?: string }> };
  const searchText = searchResult.content?.[0]?.text;
  if (!searchText) {
    throw new Error("search_listings call returned no content");
  }
  const searchData = JSON.parse(searchText);
  if (!searchData.data || !Array.isArray(searchData.data)) {
    throw new Error("search_listings did not return expected paginated response");
  }
  console.log(`search_listings call verified: ${searchData.total} results for Tokyo`);

  console.log("Vercel smoke test passed.");
} finally {
  await close();
}
