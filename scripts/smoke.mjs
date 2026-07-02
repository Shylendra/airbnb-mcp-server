import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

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

const expectedTemplates = [
  "airbnb://listings/{id}",
  "airbnb://listings/{id}/reviews",
  "airbnb://listings/{id}/availability",
  "airbnb://users/{id}",
  "airbnb://users/{id}/reviews",
  "airbnb://bookings/{confirmationCode}",
  "airbnb://conversations/{id}",
  "airbnb://wishlists/{id}",
  "airbnb://experiences/{id}",
];

function assertIncludes(actual, expected, label) {
  const missing = expected.filter((item) => !actual.includes(item));
  if (missing.length > 0) {
    throw new Error(`${label} missing: ${missing.join(", ")}. Found: ${actual.join(", ")}`);
  }
}

const client = new Client({ name: "airbnb-mcp-server-smoke", version: "1.0.0" });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: ["dist/stdio.js"],
  cwd: process.cwd(),
  stderr: "pipe",
});

let stderr = "";
transport.stderr?.on("data", (chunk) => {
  stderr += chunk.toString();
});

try {
  await client.connect(transport);

  const [{ tools }, { resourceTemplates }, { prompts }] = await Promise.all([
    client.listTools(),
    client.listResourceTemplates(),
    client.listPrompts(),
  ]);

  assertIncludes(
    tools.map((tool) => tool.name),
    expectedTools,
    "tools"
  );
  assertIncludes(
    resourceTemplates.map((template) => template.uriTemplate),
    expectedTemplates,
    "resource templates"
  );
  assertIncludes(
    prompts.map((prompt) => prompt.name),
    expectedPrompts,
    "prompts"
  );

  // Test a tool call — search listings
  const searchResult = await client.callTool({
    name: "search_listings",
    arguments: { location: "Paris", limit: 5 },
  });
  const searchText = searchResult.content?.[0]?.text;
  if (!searchText) {
    throw new Error("search_listings returned no content");
  }
  const searchData = JSON.parse(searchText);
  if (!searchData.data || !Array.isArray(searchData.data)) {
    throw new Error("search_listings did not return expected paginated response");
  }
  if (searchData.total === undefined) {
    throw new Error("search_listings missing total count");
  }

  console.log(`search_listings returned ${searchData.total} results for Paris.`);

  // Test a resource read — first listing from search
  if (searchData.data.length > 0) {
    const listingId = searchData.data[0].id;
    const resource = await client.readResource({ uri: `airbnb://listings/${listingId}` });
    const resourceText = resource.contents?.[0]?.text;
    if (!resourceText) {
      throw new Error(`Resource airbnb://listings/${listingId} returned no content`);
    }
    const listingData = JSON.parse(resourceText);
    if (listingData.id !== listingId) {
      throw new Error(`Resource returned wrong listing: expected ${listingId}, got ${listingData.id}`);
    }
    console.log(`Resource read verified for listing ${listingData.title}`);
  }

  console.log("Smoke test passed.");
} catch (err) {
  if (stderr.trim()) {
    console.error("Server stderr:");
    console.error(stderr.trim());
  }
  throw err;
} finally {
  await client.close();
}
