/**
 * Prompt definitions — reusable Airbnb workflow templates.
 *
 * Prompts define conversation structures (user messages with variable
 * substitution) that guide the AI through common Airbnb tasks: trip planning,
 * host onboarding, booking issue resolution, review writing, listing
 * comparison, and trip budgeting.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

// ── Registration ────────────────────────────────────────────────────────────

export function registerPrompts(server: McpServer): string[] {
  // ── plan-trip ──────────────────────────────────────────────────────────
  server.registerPrompt(
    "plan-trip",
    {
      title: "Plan a Trip",
      description:
        "Start planning a trip: search for listings, compare options, get price " +
        "quotes, and book the best fit.",
      argsSchema: {
        destination: z.string().describe("City or region to visit"),
        checkIn: z.string().describe("Check-in date (YYYY-MM-DD)"),
        checkOut: z.string().describe("Check-out date (YYYY-MM-DD)"),
        guests: z.string().describe("Number of guests"),
        budgetPerNight: z
          .string()
          .optional()
          .describe("Max budget per night in USD"),
        preferences: z
          .string()
          .optional()
          .describe("Special preferences (e.g. 'pool, pet-friendly')"),
      },
    },
    (args) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text:
              `I'm planning a trip to ${args.destination}. I need a place from ` +
              `${args.checkIn} to ${args.checkOut} for ${args.guests} guests.` +
              `${args.budgetPerNight ? ` My budget is up to $${args.budgetPerNight} per night.` : ""}` +
              `${args.preferences ? ` I'm looking for: ${args.preferences}.` : ""}\n\n` +
              "Please help me:\n" +
              "1. Search for available listings matching my criteria using search_listings\n" +
              "2. For the top 3 matches, get detailed info with get_listing_details and " +
              "price quotes with get_price_quote\n" +
              "3. Recommend the best option with reasoning\n" +
              "4. If I like one, create the booking with create_booking\n\n" +
              "Start by searching!",
          },
        },
      ],
    }),
  );

  // ── host-onboarding ────────────────────────────────────────────────────
  server.registerPrompt(
    "host-onboarding",
    {
      title: "Host Onboarding",
      description:
        "Guide a new host through creating their first listing — from pricing " +
        "research to publishing.",
      argsSchema: {
        hostName: z.string().describe("Host's name"),
        city: z.string().describe("City where the property is located"),
        propertyType: z
          .enum(["entire_place", "private_room", "shared_room", "hotel_room"])
          .describe("Type of property to list"),
      },
    },
    (args) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text:
              `Hi! I'm ${args.hostName} and I want to list my ${args.propertyType} ` +
              `property in ${args.city} on Airbnb.\n\n` +
              "Please help me:\n" +
              "1. Guide me through creating a compelling listing with create_listing\n" +
              "2. Suggest optimal amenities based on my property type and location\n" +
              "3. Help me set competitive pricing based on similar listings " +
              "(search listings in my area first)\n" +
              "4. Configure my availability calendar with set_availability\n" +
              "5. Set up pricing rules (weekend premiums, discounts) with set_pricing\n\n" +
              `Let's start by looking at what comparable listings in ${args.city} ` +
              `are charging. Search for ${(args.propertyType as string).replace(/_/g, " ")} ` +
              `properties in ${args.city} and suggest a competitive base price.`,
          },
        },
      ],
    }),
  );

  // ── resolve-booking-issue ──────────────────────────────────────────────
  server.registerPrompt(
    "resolve-booking-issue",
    {
      title: "Resolve Booking Issue",
      description:
        "Help a guest or host resolve common booking problems: cancellation, " +
        "date modification, or contacting the other party.",
      argsSchema: {
        confirmationCode: z.string().describe("Booking confirmation code"),
        issue: z.string().describe("Description of the issue"),
        role: z.enum(["guest", "host"]).describe("Your role: guest or host"),
      },
    },
    (args) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text:
              `I have a booking issue with confirmation code ${args.confirmationCode}. ` +
              `I'm the ${args.role}.\n\nIssue: ${args.issue}\n\n` +
              "Please help me:\n" +
              "1. Pull up my booking with get_booking\n" +
              "2. Review the cancellation policy and my options\n" +
              "3. If I need to cancel, use cancel_booking; if I need to modify dates, " +
              "use modify_booking\n" +
              `4. If I need to talk to the ${args.role === "guest" ? "host" : "guest"}, ` +
              "help me start a conversation with start_conversation\n\n" +
              "First, let's look at the booking details.",
          },
        },
      ],
    }),
  );

  // ── write-review ───────────────────────────────────────────────────────
  server.registerPrompt(
    "write-review",
    {
      title: "Write a Review",
      description:
        "Template for writing a thoughtful, detailed review for a guest or host " +
        "after a completed stay.",
      argsSchema: {
        bookingId: z.string().describe("The booking confirmation code"),
        reviewerRole: z.enum(["guest", "host"]).describe("Are you the guest or host?"),
        rating: z.string().describe("Overall rating 1-5"),
        highlights: z
          .string()
          .optional()
          .describe("What stood out (comma-separated)"),
      },
    },
    (args) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text:
              `I stayed at / hosted booking ${args.bookingId}. I'm the ` +
              `${args.reviewerRole} and want to leave a ${args.rating}-star review.\n\n` +
              `${args.highlights ? `Things that stood out: ${args.highlights}.` : ""}\n\n` +
              "Please help me:\n" +
              "1. Look up the booking with get_booking to confirm details\n" +
              `2. Look up the ${args.reviewerRole === "guest" ? "listing and host" : "guest"} ` +
              "profile for context\n" +
              "3. Draft a fair, detailed review covering: cleanliness, communication, " +
              "check-in, accuracy, location, and value\n" +
              "4. Suggest sub-ratings (1-5) for each category based on my " +
              `${args.rating}-star overall`,
          },
        },
      ],
    }),
  );

  // ── compare-listings ───────────────────────────────────────────────────
  server.registerPrompt(
    "compare-listings",
    {
      title: "Compare Listings",
      description:
        "Structured side-by-side comparison of 2-3 listings with pricing, " +
        "amenities, reviews, and a final recommendation.",
      argsSchema: {
        listingIds: z.string().describe("Comma-separated listing IDs (2-3)"),
        checkIn: z.string().describe("Check-in date (YYYY-MM-DD)"),
        checkOut: z.string().describe("Check-out date (YYYY-MM-DD)"),
        guests: z.string().describe("Number of guests"),
      },
    },
    (args) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text:
              `I want to compare these listings: ${args.listingIds}. My trip is ` +
              `${args.checkIn} to ${args.checkOut} for ${args.guests} guests.\n\n` +
              "Please help me:\n" +
              "1. Get full details for each listing with get_listing_details\n" +
              "2. Get price quotes for each with get_price_quote for my dates\n" +
              "3. Get recent reviews for each with get_reviews_for_listing " +
              "(limit to 5 most recent)\n" +
              "4. Create a structured comparison table covering:\n" +
              "   - Price (nightly + total with fees)\n" +
              "   - Location & neighborhood\n" +
              "   - Space (bedrooms, bathrooms, max guests)\n" +
              "   - Amenities\n" +
              "   - Rating & review sentiment\n" +
              "   - Cancellation policy\n" +
              "   - Host (superhost? response rate?)\n" +
              "5. Recommend the best choice with reasoning",
          },
        },
      ],
    }),
  );

  // ── trip-budget ────────────────────────────────────────────────────────
  server.registerPrompt(
    "trip-budget",
    {
      title: "Trip Budget Calculator",
      description:
        "Estimate the total cost of a trip including accommodation (with all fees " +
        "and taxes), experiences, and daily spending.",
      argsSchema: {
        destination: z.string().describe("City or region"),
        checkIn: z.string().describe("Check-in date (YYYY-MM-DD)"),
        checkOut: z.string().describe("Check-out date (YYYY-MM-DD)"),
        guests: z.string().describe("Number of guests"),
        budgetTarget: z.string().optional().describe("Target total budget in USD"),
      },
    },
    (args) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text:
              `I'm budgeting a trip to ${args.destination} from ${args.checkIn} ` +
              `to ${args.checkOut} for ${args.guests} guests.` +
              `${args.budgetTarget ? ` My target budget is $${args.budgetTarget} total.` : ""}\n\n` +
              "Please help me:\n" +
              `1. Search for listings in ${args.destination} within budget with ` +
              "search_listings\n" +
              "2. For the top 5, get detailed price quotes with get_price_quote\n" +
              "3. Also search for experiences in the area with search_experiences " +
              "(2-3 options)\n" +
              "4. Build a comprehensive budget breakdown:\n" +
              "   - Accommodation (nightly × nights + fees + taxes)\n" +
              "   - Experiences (per person × guests)\n" +
              "   - Estimated daily spending\n" +
              "   - Total estimated trip cost\n" +
              `5. ${args.budgetTarget ? `Compare against my $${args.budgetTarget} budget and suggest adjustments if needed` : "Suggest ways to optimize the budget"}`,
          },
        },
      ],
    }),
  );

  return [
    "plan-trip",
    "host-onboarding",
    "resolve-booking-issue",
    "write-review",
    "compare-listings",
    "trip-budget",
  ];
}
