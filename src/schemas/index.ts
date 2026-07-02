import { z } from "zod";
import {
  PROPERTY_TYPES,
  AMENITIES,
  SORT_OPTIONS,
  CANCELLATION_POLICIES,
  EXPERIENCE_CATEGORIES,
  LANGUAGES,
} from "../types/common.js";

// ── Search ──────────────────────────────────────────────────────────────────

export const SearchListingsSchema = z.object({
  location: z.string().optional().describe("City, region, or landmark to search near"),
  checkIn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
    .optional()
    .describe("Check-in date (YYYY-MM-DD)"),
  checkOut: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
    .optional()
    .describe("Check-out date (YYYY-MM-DD)"),
  guests: z.number().int().min(1).max(16).optional().describe("Number of guests"),
  minPrice: z.number().min(0).optional().describe("Minimum price per night"),
  maxPrice: z.number().min(0).optional().describe("Maximum price per night"),
  propertyType: z
    .enum(PROPERTY_TYPES)
    .optional()
    .describe("Filter by property type"),
  amenities: z
    .array(z.enum(AMENITIES))
    .optional()
    .describe("Required amenities (match-all)"),
  instantBook: z.boolean().optional().describe("Instant-book listings only"),
  superhost: z.boolean().optional().describe("Superhost listings only"),
  bedrooms: z.number().int().min(0).optional().describe("Minimum bedrooms"),
  bathrooms: z.number().min(0).optional().describe("Minimum bathrooms"),
  sort: z
    .enum(SORT_OPTIONS)
    .optional()
    .default("relevance")
    .describe("Sort order"),
  page: z.number().int().min(1).optional().default(1).describe("Page number"),
  limit: z.number().int().min(1).max(50).optional().default(20).describe("Results per page"),
});

export const SearchExperiencesSchema = z.object({
  city: z.string().optional().describe("City to search in"),
  category: z.enum(EXPERIENCE_CATEGORIES).optional().describe("Experience category"),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .describe("Date (YYYY-MM-DD)"),
  maxPrice: z.number().min(0).optional().describe("Maximum price per person"),
  language: z.enum(LANGUAGES).optional().describe("Language filter"),
  page: z.number().int().min(1).optional().default(1),
  limit: z.number().int().min(1).max(50).optional().default(20),
});

// ── Booking ─────────────────────────────────────────────────────────────────

export const GetListingDetailsSchema = z.object({
  listingId: z.string().min(1).describe("The listing ID"),
});

export const GetListingAvailabilitySchema = z.object({
  listingId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Start date (YYYY-MM-DD)"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("End date (YYYY-MM-DD)"),
});

export const GetPriceQuoteSchema = z.object({
  listingId: z.string().min(1),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Check-in (YYYY-MM-DD)"),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Check-out (YYYY-MM-DD)"),
  guests: z.number().int().min(1).default(1),
});

export const CreateBookingSchema = z.object({
  listingId: z.string().min(1).describe("The ID of the listing to book"),
  guestId: z.string().min(1).describe("The ID of the user making the booking"),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Check-in date (YYYY-MM-DD)"),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Check-out date (YYYY-MM-DD)"),
  guests: z.number().int().min(1).max(16).describe("Number of guests"),
  specialRequest: z.string().max(500).optional().describe("Optional message to the host"),
});

export const GetBookingSchema = z.object({
  confirmationCode: z.string().min(1).describe("The booking confirmation code"),
});

export const CancelBookingSchema = z.object({
  confirmationCode: z.string().min(1),
  reason: z.string().optional().describe("Reason for cancellation"),
});

export const ModifyBookingSchema = z.object({
  confirmationCode: z.string().min(1),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("New check-in date"),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("New check-out date"),
  guests: z.number().int().min(1).max(16).optional().describe("New guest count"),
});

export const ListMyBookingsSchema = z.object({
  userId: z.string().min(1).describe("The user ID to retrieve bookings for"),
  role: z.enum(["guest", "host"]).optional().default("guest").describe("View as guest or host"),
  status: z
    .enum(["upcoming", "past", "cancelled", "all"])
    .optional()
    .default("all")
    .describe("Filter by booking status category"),
});

// ── Profiles ────────────────────────────────────────────────────────────────

export const GetUserProfileSchema = z.object({
  userId: z.string().min(1).describe("User ID"),
});

export const GetHostProfileSchema = z.object({
  hostId: z.string().min(1).describe("Host user ID"),
});

export const GetReviewsForUserSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["guest", "host"]).optional().describe("Filter reviews where user acted as"),
  page: z.number().int().min(1).optional().default(1),
  limit: z.number().int().min(1).max(50).optional().default(20),
});

export const GetReviewsForListingSchema = z.object({
  listingId: z.string().min(1),
  page: z.number().int().min(1).optional().default(1),
  limit: z.number().int().min(1).max(50).optional().default(20),
  minRating: z.number().int().min(1).max(5).optional(),
});

// ── Messaging ───────────────────────────────────────────────────────────────

export const SendMessageSchema = z.object({
  conversationId: z.string().min(1).describe("Existing conversation ID"),
  senderId: z.string().min(1).describe("ID of the user sending the message"),
  text: z.string().min(1).max(2000).describe("Message body"),
});

export const StartConversationSchema = z.object({
  senderId: z.string().min(1),
  recipientId: z.string().min(1),
  subject: z.string().min(1).max(200).describe("Conversation subject"),
  initialMessage: z.string().min(1).max(2000).describe("First message text"),
  bookingId: z.string().optional().describe("Link to a booking if applicable"),
});

export const GetConversationSchema = z.object({
  conversationId: z.string().min(1),
});

export const ListConversationsSchema = z.object({
  userId: z.string().min(1),
  page: z.number().int().min(1).optional().default(1),
  limit: z.number().int().min(1).max(50).optional().default(20),
});

// ── Wishlists ───────────────────────────────────────────────────────────────

export const CreateWishlistSchema = z.object({
  userId: z.string().min(1),
  name: z.string().min(1).max(100).describe("Wishlist name"),
  description: z.string().max(300).optional(),
  isPublic: z.boolean().optional().default(false),
});

export const AddToWishlistSchema = z.object({
  wishlistId: z.string().min(1),
  listingId: z.string().min(1),
});

export const RemoveFromWishlistSchema = z.object({
  wishlistId: z.string().min(1),
  listingId: z.string().min(1),
});

export const GetWishlistsSchema = z.object({
  userId: z.string().min(1),
});

export const GetWishlistSchema = z.object({
  wishlistId: z.string().min(1),
});

// ── Host Tools ──────────────────────────────────────────────────────────────

export const CreateListingSchema = z.object({
  hostId: z.string().min(1).describe("Host user ID"),
  title: z.string().min(5).max(120).describe("Listing title"),
  description: z.string().min(20).max(5000).describe("Detailed description"),
  propertyType: z.enum(PROPERTY_TYPES),
  city: z.string().min(1).describe("City"),
  country: z.string().min(1).describe("Country"),
  maxGuests: z.number().int().min(1).max(16),
  bedrooms: z.number().int().min(0),
  beds: z.number().int().min(1),
  bathrooms: z.number().min(0),
  amenities: z.array(z.enum(AMENITIES)).min(1),
  houseRules: z.array(
    z.enum(["no_smoking", "no_parties", "no_pets", "quiet_hours", "check_in_anytime"])
  ).optional().default([]),
  basePricePerNight: z.number().min(1).describe("Base price per night"),
  currency: z.string().optional().default("USD"),
  cancellationPolicy: z.enum(CANCELLATION_POLICIES).optional().default("moderate"),
  instantBook: z.boolean().optional().default(true),
});

export const UpdateListingSchema = z.object({
  listingId: z.string().min(1),
  title: z.string().min(5).max(120).optional(),
  description: z.string().min(20).max(5000).optional(),
  basePricePerNight: z.number().min(1).optional(),
  instantBook: z.boolean().optional(),
  amenities: z.array(z.enum(AMENITIES)).optional(),
});

export const SetAvailabilitySchema = z.object({
  listingId: z.string().min(1),
  dates: z
    .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .min(1)
    .describe("Dates to update (YYYY-MM-DD)"),
  available: z.boolean().describe("Whether these dates are available"),
});

export const SetPricingSchema = z.object({
  listingId: z.string().min(1),
  basePricePerNight: z.number().min(1).optional(),
  weekendPremiumPercent: z.number().min(0).max(100).optional(),
  weeklyDiscountPercent: z.number().min(0).max(100).optional(),
  monthlyDiscountPercent: z.number().min(0).max(100).optional(),
  seasonalOverrides: z
    .array(
      z.object({
        dateRange: z.string().describe("e.g. '06-01..08-31'"),
        multiplier: z.number().min(0.1).max(5),
      })
    )
    .optional(),
});

export const GetEarningsDashboardSchema = z.object({
  hostId: z.string().min(1),
  year: z.number().int().optional().describe("Year for earnings data (default: current)"),
});

// ── Experience detail ───────────────────────────────────────────────────────

export const GetExperienceDetailsSchema = z.object({
  experienceId: z.string().min(1),
});
