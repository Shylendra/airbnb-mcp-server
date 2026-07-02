/**
 * Tool definitions — Airbnb domain tools.
 *
 * Tools are the primary way an AI model invokes the server — they are function
 * calls the model can make to search, book, message, review, and manage
 * Airbnb listings. Each tool validates input with Zod and returns JSON results
 * from the in-memory mock data store.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  SearchListingsSchema,
  SearchExperiencesSchema,
  GetListingDetailsSchema,
  GetListingAvailabilitySchema,
  GetPriceQuoteSchema,
  CreateBookingSchema,
  GetBookingSchema,
  CancelBookingSchema,
  ModifyBookingSchema,
  ListMyBookingsSchema,
  GetUserProfileSchema,
  GetHostProfileSchema,
  GetReviewsForUserSchema,
  GetReviewsForListingSchema,
  SendMessageSchema,
  StartConversationSchema,
  GetConversationSchema,
  ListConversationsSchema,
  CreateWishlistSchema,
  AddToWishlistSchema,
  RemoveFromWishlistSchema,
  GetWishlistsSchema,
  GetWishlistSchema,
  CreateListingSchema,
  UpdateListingSchema,
  SetAvailabilitySchema,
  SetPricingSchema,
  GetEarningsDashboardSchema,
  GetExperienceDetailsSchema,
} from "./schemas/index.js";

import * as search from "./tools/search.js";
import * as booking from "./tools/booking.js";
import * as profiles from "./tools/profiles.js";
import * as messaging from "./tools/messaging.js";
import * as wishlists from "./tools/wishlists.js";
import * as host from "./tools/host.js";

// ── Helpers ──────────────────────────────────────────────────────────────────

function jsonResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

// ── Registration ────────────────────────────────────────────────────────────

export function registerTools(server: McpServer): string[] {
  // ── Search & Discovery ──────────────────────────────────────────────────
  server.registerTool(
    "search_listings",
    {
      title: "Search Listings",
      description:
        "Search Airbnb listings by location, dates, guests, price range, " +
        "amenities, property type, superhost status, and more. Returns paginated results.",
      inputSchema: SearchListingsSchema,
    },
    async (input) => jsonResult(search.searchListings(input)),
  );

  server.registerTool(
    "search_experiences",
    {
      title: "Search Experiences",
      description:
        "Search Airbnb Experiences by city, category, date, price, and language. " +
        "Returns paginated results sorted by rating.",
      inputSchema: SearchExperiencesSchema,
    },
    async (input) => jsonResult(search.searchExperiences(input)),
  );

  server.registerTool(
    "get_listing_details",
    {
      title: "Get Listing Details",
      description:
        "Get complete details for a specific listing including photos, amenities, " +
        "pricing breakdown, house rules, host info, and review summary.",
      inputSchema: GetListingDetailsSchema,
    },
    async (input) => jsonResult(search.getListingDetails(input.listingId)),
  );

  server.registerTool(
    "get_listing_availability",
    {
      title: "Get Listing Availability",
      description:
        "Get a listing's availability calendar for a date range. Returns day-by-day " +
        "availability status with any price overrides.",
      inputSchema: GetListingAvailabilitySchema,
    },
    async (input) =>
      jsonResult(
        search.getListingAvailability(input.listingId, input.startDate, input.endDate),
      ),
  );

  server.registerTool(
    "get_experience_details",
    {
      title: "Get Experience Details",
      description:
        "Get complete details for a specific Airbnb Experience including host, " +
        "duration, what's included, languages, and photos.",
      inputSchema: GetExperienceDetailsSchema,
    },
    async (input) => jsonResult(search.getExperienceDetails(input.experienceId)),
  );

  // ── Booking & Reservations ──────────────────────────────────────────────
  server.registerTool(
    "get_price_quote",
    {
      title: "Get Price Quote",
      description:
        "Get a detailed price breakdown for a listing: nightly rate × nights, " +
        "cleaning fee, service fee, taxes, and total. No booking is created.",
      inputSchema: GetPriceQuoteSchema,
    },
    async (input) => jsonResult(booking.getPriceQuote(input)),
  );

  server.registerTool(
    "create_booking",
    {
      title: "Create Booking",
      description:
        "Create a new reservation. Validates availability, guest capacity, and " +
        "dates. Returns confirmation code, full price breakdown, and booking details.",
      inputSchema: CreateBookingSchema,
    },
    async (input) => jsonResult(booking.createBooking(input)),
  );

  server.registerTool(
    "get_booking",
    {
      title: "Get Booking",
      description: "Retrieve booking details by confirmation code.",
      inputSchema: GetBookingSchema,
    },
    async (input) => jsonResult(booking.getBooking(input.confirmationCode)),
  );

  server.registerTool(
    "cancel_booking",
    {
      title: "Cancel Booking",
      description:
        "Cancel an existing booking. Returns refund eligibility based on the " +
        "listing's cancellation policy and how far out the check-in date is.",
      inputSchema: CancelBookingSchema,
    },
    async (input) =>
      jsonResult(booking.cancelBooking(input.confirmationCode, input.reason)),
  );

  server.registerTool(
    "modify_booking",
    {
      title: "Modify Booking",
      description:
        "Modify an existing booking — change dates or guest count. " +
        "Recalculates the total price based on the new dates.",
      inputSchema: ModifyBookingSchema,
    },
    async (input) => jsonResult(booking.modifyBooking(input)),
  );

  server.registerTool(
    "list_my_bookings",
    {
      title: "List My Bookings",
      description:
        "List bookings for a user as guest or host. Filter by upcoming, past, " +
        "cancelled, or all. Sorted by check-in date, most recent first.",
      inputSchema: ListMyBookingsSchema,
    },
    async (input) =>
      jsonResult(booking.listMyBookings(input.userId, input.role, input.status)),
  );

  // ── Profiles ────────────────────────────────────────────────────────────
  server.registerTool(
    "get_user_profile",
    {
      title: "Get User Profile",
      description:
        "Get a user's public profile: name, photo, bio, languages spoken, " +
        "verification badges, average rating, and review count.",
      inputSchema: GetUserProfileSchema,
    },
    async (input) => jsonResult(profiles.getUserProfile(input.userId)),
  );

  server.registerTool(
    "get_host_profile",
    {
      title: "Get Host Profile",
      description:
        "Get a host's detailed profile: response rate, response time, superhost " +
        "status, total listings, acceptance rate, and average rating.",
      inputSchema: GetHostProfileSchema,
    },
    async (input) => jsonResult(profiles.getHostProfile(input.hostId)),
  );

  server.registerTool(
    "get_reviews_for_user",
    {
      title: "Get Reviews for User",
      description:
        "Get reviews written about a user. Filter by role (guest or host). " +
        "Paginated, sorted by most recent.",
      inputSchema: GetReviewsForUserSchema,
    },
    async (input) =>
      jsonResult(
        profiles.getReviewsForUser(input.userId, input.role, input.page, input.limit),
      ),
  );

  server.registerTool(
    "get_reviews_for_listing",
    {
      title: "Get Reviews for Listing",
      description:
        "Get reviews for a listing with category breakdowns: cleanliness, " +
        "communication, check-in, accuracy, location, and value. Filter by minimum rating.",
      inputSchema: GetReviewsForListingSchema,
    },
    async (input) =>
      jsonResult(
        profiles.getReviewsForListing(
          input.listingId,
          input.page,
          input.limit,
          input.minRating,
        ),
      ),
  );

  // ── Messaging ───────────────────────────────────────────────────────────
  server.registerTool(
    "send_message",
    {
      title: "Send Message",
      description: "Send a message in an existing conversation thread.",
      inputSchema: SendMessageSchema,
    },
    async (input) => jsonResult(messaging.sendMessage(input)),
  );

  server.registerTool(
    "start_conversation",
    {
      title: "Start Conversation",
      description:
        "Start a new conversation with another user (host or guest). " +
        "Optionally link to a booking.",
      inputSchema: StartConversationSchema,
    },
    async (input) => jsonResult(messaging.startConversation(input)),
  );

  server.registerTool(
    "get_conversation",
    {
      title: "Get Conversation",
      description:
        "Retrieve a full conversation thread with all messages and enriched " +
        "participant profile info.",
      inputSchema: GetConversationSchema,
    },
    async (input) => jsonResult(messaging.getConversation(input.conversationId)),
  );

  server.registerTool(
    "list_conversations",
    {
      title: "List Conversations",
      description:
        "List all conversations for a user, sorted by most recent activity. " +
        "Returns preview with last message and other participant info.",
      inputSchema: ListConversationsSchema,
    },
    async (input) =>
      jsonResult(messaging.listConversations(input.userId, input.page, input.limit)),
  );

  // ── Wishlists ───────────────────────────────────────────────────────────
  server.registerTool(
    "create_wishlist",
    {
      title: "Create Wishlist",
      description:
        "Create a new wishlist to save favorite listings. Can be public or private.",
      inputSchema: CreateWishlistSchema,
    },
    async (input) => jsonResult(wishlists.createWishlist(input)),
  );

  server.registerTool(
    "get_wishlists",
    {
      title: "Get Wishlists",
      description: "Get all wishlists belonging to a user.",
      inputSchema: GetWishlistsSchema,
    },
    async (input) => jsonResult(wishlists.getWishlists(input.userId)),
  );

  server.registerTool(
    "get_wishlist",
    {
      title: "Get Wishlist",
      description:
        "Get a single wishlist enriched with listing previews (title, city, " +
        "price, rating, photo).",
      inputSchema: GetWishlistSchema,
    },
    async (input) => jsonResult(wishlists.getWishlist(input.wishlistId)),
  );

  server.registerTool(
    "add_to_wishlist",
    {
      title: "Add to Wishlist",
      description: "Add a listing to an existing wishlist.",
      inputSchema: AddToWishlistSchema,
    },
    async (input) =>
      jsonResult(wishlists.addToWishlist(input.wishlistId, input.listingId)),
  );

  server.registerTool(
    "remove_from_wishlist",
    {
      title: "Remove from Wishlist",
      description: "Remove a listing from a wishlist.",
      inputSchema: RemoveFromWishlistSchema,
    },
    async (input) =>
      jsonResult(wishlists.removeFromWishlist(input.wishlistId, input.listingId)),
  );

  // ── Host Tools ──────────────────────────────────────────────────────────
  server.registerTool(
    "create_listing",
    {
      title: "Create Listing",
      description:
        "Create a new listing as a host. Define title, description, property type, " +
        "amenities, pricing, house rules, and cancellation policy.",
      inputSchema: CreateListingSchema,
    },
    async (input) => jsonResult(host.createListing(input)),
  );

  server.registerTool(
    "update_listing",
    {
      title: "Update Listing",
      description:
        "Update an existing listing's details: title, description, base price, " +
        "amenities, or instant book setting.",
      inputSchema: UpdateListingSchema,
    },
    async (input) => jsonResult(host.updateListing(input)),
  );

  server.registerTool(
    "set_availability",
    {
      title: "Set Availability",
      description:
        "Block or unblock specific dates on a listing's calendar. Accepts an array " +
        "of YYYY-MM-DD dates.",
      inputSchema: SetAvailabilitySchema,
    },
    async (input) => jsonResult(host.setAvailability(input)),
  );

  server.registerTool(
    "set_pricing",
    {
      title: "Set Pricing",
      description:
        "Configure pricing rules: base nightly rate, weekend premium percentage, " +
        "weekly/monthly discount percentages, and seasonal overrides.",
      inputSchema: SetPricingSchema,
    },
    async (input) => jsonResult(host.setPricing(input)),
  );

  server.registerTool(
    "get_earnings_dashboard",
    {
      title: "Get Earnings Dashboard",
      description:
        "Get a host's earnings dashboard: total earnings, occupancy rate, " +
        "average nightly rate, booking count, and monthly comparison.",
      inputSchema: GetEarningsDashboardSchema,
    },
    async (input) =>
      jsonResult(host.getEarningsDashboard(input.hostId, input.year)),
  );

  // Return all registered tool names for the catalog / startup banner
  return [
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
}
