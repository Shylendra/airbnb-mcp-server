/**
 * Resource definitions — Airbnb domain data exposed via URI templates.
 *
 * Resources expose structured data to AI models via URI schemes:
 *   - Static: fixed URI → fixed content
 *   - Templated: URI with variables → dynamic content from the mock store
 *
 * Template variables are extracted from the URL path. For example,
 * `airbnb://listings/{id}` against `airbnb://listings/abc123` yields
 * the variable `id = "abc123"` in the last path segment.
 */

import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Variables } from "@modelcontextprotocol/sdk/shared/uriTemplate.js";
import { store } from "./mock/store.js";

// ── Helpers ──────────────────────────────────────────────────────────────────

function jsonContent(uri: string, data: unknown) {
  return {
    contents: [
      { uri, mimeType: "application/json" as const, text: JSON.stringify(data, null, 2) },
    ],
  };
}

function notFound(uri: string) {
  return {
    contents: [
      {
        uri,
        mimeType: "application/json" as const,
        text: JSON.stringify({ error: "Not found" }),
      },
    ],
  };
}

/**
 * Extract a template variable from either the Variables object or the URL
 * search params (SDK may store them in either place depending on transport).
 */
function getVar(
  variables: Variables,
  name: string,
  defaultValue?: string,
): string | undefined {
  const fromVars = variables[name];
  if (typeof fromVars === "string" && fromVars.length > 0) return fromVars;
  return defaultValue;
}

// ── Registration ────────────────────────────────────────────────────────────

export function registerResources(server: McpServer): string[] {
  // ── airbnb://listings/{id} ───────────────────────────────────────────────
  server.registerResource(
    "listing",
    new ResourceTemplate("airbnb://listings/{id}", {
      list: undefined,
    }),
    {
      title: "Airbnb Listing",
      description: "Full listing details: photos, amenities, pricing, house rules, host info.",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const id = getVar(variables, "id");
      const listing = id ? store.listings.get(id) : undefined;
      return listing ? jsonContent(uri.href, listing) : notFound(uri.href);
    },
  );

  // ── airbnb://listings/{id}/reviews ──────────────────────────────────────
  server.registerResource(
    "listing-reviews",
    new ResourceTemplate("airbnb://listings/{id}/reviews", {
      list: undefined,
    }),
    {
      title: "Listing Reviews",
      description:
        "All reviews for a listing with sub-ratings (cleanliness, communication, etc.).",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const id = getVar(variables, "id");
      if (!id) return notFound(uri.href);
      const reviews = store.getReviewsForListing(id);
      return jsonContent(uri.href, reviews);
    },
  );

  // ── airbnb://listings/{id}/availability ─────────────────────────────────
  server.registerResource(
    "listing-availability",
    new ResourceTemplate("airbnb://listings/{id}/availability", {
      list: undefined,
    }),
    {
      title: "Listing Availability",
      description: "Day-by-day availability calendar for the next 3 months.",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const id = getVar(variables, "id");
      if (!id || !store.listings.has(id)) return notFound(uri.href);
      const today = new Date();
      const start = today.toISOString().split("T")[0]!;
      const end = new Date(today.getFullYear(), today.getMonth() + 3, 0)
        .toISOString()
        .split("T")[0]!;
      const availability = store.getAvailability(id, start, end);
      return jsonContent(uri.href, availability);
    },
  );

  // ── airbnb://users/{id} ─────────────────────────────────────────────────
  server.registerResource(
    "user",
    new ResourceTemplate("airbnb://users/{id}", {
      list: undefined,
    }),
    {
      title: "User Profile",
      description: "Public user profile: name, photo, bio, languages, verifications.",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const id = getVar(variables, "id");
      const user = id ? store.users.get(id) : undefined;
      return user ? jsonContent(uri.href, user) : notFound(uri.href);
    },
  );

  // ── airbnb://users/{id}/reviews ─────────────────────────────────────────
  server.registerResource(
    "user-reviews",
    new ResourceTemplate("airbnb://users/{id}/reviews", {
      list: undefined,
    }),
    {
      title: "User Reviews",
      description: "All reviews written about a user (as guest or host).",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const id = getVar(variables, "id");
      if (!id) return notFound(uri.href);
      const reviews = store.getReviewsForUser(id);
      return jsonContent(uri.href, reviews);
    },
  );

  // ── airbnb://bookings/{confirmationCode} ────────────────────────────────
  server.registerResource(
    "booking",
    new ResourceTemplate("airbnb://bookings/{confirmationCode}", {
      list: undefined,
    }),
    {
      title: "Booking Details",
      description: "Full booking details with price breakdown and status.",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const code = getVar(variables, "confirmationCode");
      const booking = code ? store.getBooking(code) : undefined;
      return booking ? jsonContent(uri.href, booking) : notFound(uri.href);
    },
  );

  // ── airbnb://conversations/{id} ─────────────────────────────────────────
  server.registerResource(
    "conversation",
    new ResourceTemplate("airbnb://conversations/{id}", {
      list: undefined,
    }),
    {
      title: "Conversation Thread",
      description: "Full message thread with timestamps and participant info.",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const id = getVar(variables, "id");
      const conv = id ? store.conversations.get(id) : undefined;
      return conv ? jsonContent(uri.href, conv) : notFound(uri.href);
    },
  );

  // ── airbnb://wishlists/{id} ─────────────────────────────────────────────
  server.registerResource(
    "wishlist",
    new ResourceTemplate("airbnb://wishlists/{id}", {
      list: undefined,
    }),
    {
      title: "Wishlist",
      description: "Wishlist contents with listing previews (title, city, price, rating).",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const id = getVar(variables, "id");
      const wishlist = id ? store.wishlists.get(id) : undefined;
      if (!wishlist) return notFound(uri.href);
      const listings = wishlist.listingIds
        .map((lid) => store.listings.get(lid))
        .filter(Boolean)
        .map((l) => ({
          id: l!.id,
          title: l!.title,
          city: l!.address.city,
          pricePerNight: l!.pricing.basePricePerNight,
        }));
      return jsonContent(uri.href, { ...wishlist, listings });
    },
  );

  // ── airbnb://experiences/{id} ───────────────────────────────────────────
  server.registerResource(
    "experience",
    new ResourceTemplate("airbnb://experiences/{id}", {
      list: undefined,
    }),
    {
      title: "Airbnb Experience",
      description: "Full experience details: host, duration, includes, photos, reviews.",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const id = getVar(variables, "id");
      const exp = id ? store.experiences.get(id) : undefined;
      return exp ? jsonContent(uri.href, exp) : notFound(uri.href);
    },
  );

  return [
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
}
