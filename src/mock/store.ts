/**
 * In-memory mock data store.  Seeds a realistic dataset of listings, users,
 * hosts, experiences, and ancillary entities so every MCP tool can operate
 * against deterministic fake data without any network calls.
 */

import type {
  Listing,
  UserProfile,
  HostDetails,
  Review,
  Experience,
  Booking,
  Conversation,
  Wishlist,
  AvailabilityDay,
  PriceQuote,
  EarningsSummary,
} from "../types/models.js";

import {
  generateListing,
  generateUserProfile,
  generateHostDetails,
  generateReview,
  generateExperience,
  generateBooking,
  generateConversation,
  generateWishlist,
  generateAvailability,
  generatePriceQuote,
  generateEarningsSummary,
} from "./generators.js";

export class MockStore {
  // ── Primary collections ─────────────────────────────────────────────────

  listings: Map<string, Listing> = new Map();
  users: Map<string, UserProfile> = new Map();
  hosts: Map<string, HostDetails> = new Map();
  reviews: Map<string, Review> = new Map();
  experiences: Map<string, Experience> = new Map();
  bookings: Map<string, Booking> = new Map();
  conversations: Map<string, Conversation> = new Map();
  wishlists: Map<string, Wishlist> = new Map();
  availabilityCache: Map<string, AvailabilityDay[]> = new Map();
  earningsCache: Map<string, EarningsSummary> = new Map();

  // ── Indexes ─────────────────────────────────────────────────────────────

  /** listingId → reviews for that listing */
  reviewsByListing: Map<string, string[]> = new Map();
  /** userId → reviews for that user */
  reviewsByUser: Map<string, string[]> = new Map();

  /** listingId → availability key */
  availabilityByListing: Map<string, string> = new Map();

  /** userId → wishlist ids */
  wishlistsByUser: Map<string, string[]> = new Map();

  constructor() {
    this.seed();
  }

  // ── Seed ─────────────────────────────────────────────────────────────────

  private seed(): void {
    // --- Users (20) ---
    for (let i = 0; i < 20; i++) {
      const user = generateUserProfile();
      this.users.set(user.id, user);

      // ~60% of users are also hosts
      if (i < 12) {
        const host = generateHostDetails(user.id);
        this.hosts.set(user.id, host);
      }
    }

    const userIds = [...this.users.keys()];
    const hostIds = [...this.hosts.keys()];

    // --- Listings (50 across hosts) ---
    for (let i = 0; i < 50; i++) {
      const hostId = hostIds[i % hostIds.length]!;
      const listing = generateListing(hostId);
      this.listings.set(listing.id, listing);

      // Generate year-long availability
      const today = new Date();
      const start = today.toISOString().split("T")[0]!;
      const end = new Date(today.getFullYear(), today.getMonth() + 3, 0)
        .toISOString()
        .split("T")[0]!;
      const availability = generateAvailability(listing.id, start, end);
      const availKey = `${listing.id}::${start}::${end}`;
      this.availabilityCache.set(availKey, availability);
      this.availabilityByListing.set(listing.id, availKey);
    }

    const listingIds = [...this.listings.keys()];

    // --- Reviews (~200) ---
    for (let i = 0; i < 200; i++) {
      const listing = this.listings.get(listingIds[i % listingIds.length]!)!;
      const reviewerId = userIds[Math.floor(Math.random() * userIds.length)]!;
      const revieweeId = listing.hostId;
      const role = Math.random() > 0.3 ? "guest" : "host";

      const review = generateReview(
        `booking-${i}`,
        listing.id,
        reviewerId,
        revieweeId,
        role,
        this.users.get(revieweeId)?.firstName ?? "Host",
        listing.address.city,
      );
      this.reviews.set(review.id, review);
      this.reviewsByListing.set(
        listing.id,
        [...(this.reviewsByListing.get(listing.id) ?? []), review.id],
      );
      this.reviewsByUser.set(
        revieweeId,
        [...(this.reviewsByUser.get(revieweeId) ?? []), review.id],
      );
    }

    // --- Experiences (15) ---
    for (let i = 0; i < 15; i++) {
      const hostId = hostIds[Math.floor(Math.random() * hostIds.length)]!;
      const exp = generateExperience(hostId);
      this.experiences.set(exp.id, exp);
    }

    // --- Conversations (10) ---
    for (let i = 0; i < 10; i++) {
      const p1 = userIds[Math.floor(Math.random() * userIds.length)]!;
      let p2 = userIds[Math.floor(Math.random() * userIds.length)]!;
      while (p2 === p1) {
        p2 = userIds[Math.floor(Math.random() * userIds.length)]!;
      }
      const conv = generateConversation(p1, p2);
      this.conversations.set(conv.id, conv);
    }

    // --- Wishlists (per user, ~2 each) ---
    for (const userId of userIds.slice(0, 10)) {
      for (let j = 0; j < 2; j++) {
        const wishlist = generateWishlist(userId, listingIds);
        this.wishlists.set(wishlist.id, wishlist);
        this.wishlistsByUser.set(
          userId,
          [...(this.wishlistsByUser.get(userId) ?? []), wishlist.id],
        );
      }
    }
  }

  // ── Convenience accessors ────────────────────────────────────────────────

  getListing(id: string): Listing | undefined {
    return this.listings.get(id);
  }

  getUser(id: string): UserProfile | undefined {
    return this.users.get(id);
  }

  getHost(id: string): HostDetails | undefined {
    return this.hosts.get(id);
  }

  getExperience(id: string): Experience | undefined {
    return this.experiences.get(id);
  }

  getBooking(confirmationCode: string): Booking | undefined {
    for (const b of this.bookings.values()) {
      if (b.confirmationCode === confirmationCode) return b;
    }
    return undefined;
  }

  getConversation(id: string): Conversation | undefined {
    return this.conversations.get(id);
  }

  getWishlist(id: string): Wishlist | undefined {
    return this.wishlists.get(id);
  }

  getReviewsForListing(listingId: string): Review[] {
    const ids = this.reviewsByListing.get(listingId) ?? [];
    return ids.map((id) => this.reviews.get(id)!).filter(Boolean);
  }

  getReviewsForUser(userId: string): Review[] {
    const ids = this.reviewsByUser.get(userId) ?? [];
    return ids.map((id) => this.reviews.get(id)!).filter(Boolean);
  }

  getWishlistsForUser(userId: string): Wishlist[] {
    const ids = this.wishlistsByUser.get(userId) ?? [];
    return ids.map((id) => this.wishlists.get(id)!).filter(Boolean);
  }

  getConversationsForUser(userId: string): Conversation[] {
    const result: Conversation[] = [];
    for (const conv of this.conversations.values()) {
      if (conv.participants.includes(userId)) result.push(conv);
    }
    return result.sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  }

  getAvailability(
    listingId: string,
    startDate: string,
    endDate: string,
  ): AvailabilityDay[] {
    // Check cache first
    const key = `${listingId}::${startDate}::${endDate}`;
    if (this.availabilityCache.has(key)) {
      return this.availabilityCache.get(key)!;
    }
    // Generate fresh
    const avail = generateAvailability(listingId, startDate, endDate);
    this.availabilityCache.set(key, avail);
    return avail;
  }

  getPriceQuote(listingId: string, checkIn: string, checkOut: string): PriceQuote | undefined {
    const listing = this.listings.get(listingId);
    if (!listing) return undefined;
    return generatePriceQuote(listing, checkIn, checkOut);
  }

  getEarningsSummary(hostId: string): EarningsSummary | undefined {
    if (!this.hosts.has(hostId)) return undefined;
    const key = `earnings::${hostId}`;
    if (!this.earningsCache.has(key)) {
      this.earningsCache.set(key, generateEarningsSummary(hostId));
    }
    return this.earningsCache.get(key);
  }

  createBooking(
    listingId: string,
    guestId: string,
    checkIn: string,
    checkOut: string,
    guests: number,
    specialRequest?: string,
  ): Booking | { error: string } {
    const listing = this.listings.get(listingId);
    if (!listing) return { error: `Listing ${listingId} not found` };
    if (!this.users.has(guestId)) return { error: `User ${guestId} not found` };

    const booking = generateBooking(listing, guestId, checkIn, checkOut, guests);
    if (specialRequest) booking.specialRequest = specialRequest;
    this.bookings.set(booking.id, booking);
    return booking;
  }

  cancelBooking(confirmationCode: string): Booking | { error: string } {
    const booking = this.getBooking(confirmationCode);
    if (!booking) return { error: `Booking ${confirmationCode} not found` };
    if (booking.status === "cancelled") return { error: "Booking is already cancelled" };

    booking.status = "cancelled";
    booking.updatedAt = new Date().toISOString().split("T")[0]!;
    return booking;
  }

  createListing(
    hostId: string,
    data: {
      title: string;
      description: string;
      propertyType: string;
      city: string;
      country: string;
      maxGuests: number;
      bedrooms: number;
      beds: number;
      bathrooms: number;
      amenities: string[];
      houseRules?: string[];
      basePricePerNight: number;
      currency?: string;
      cancellationPolicy?: string;
      instantBook?: boolean;
    },
  ): Listing | { error: string } {
    if (!this.hosts.has(hostId)) return { error: `Host ${hostId} not found` };

    const listing = generateListing(hostId, {
      title: data.title,
      description: data.description,
      propertyType: data.propertyType as Listing["propertyType"],
      address: {
        street: "",
        city: data.city,
        state: "",
        country: data.country,
        postalCode: "",
        coordinates: { lat: 0, lng: 0 },
      },
      maxGuests: data.maxGuests,
      bedrooms: data.bedrooms,
      beds: data.beds,
      bathrooms: data.bathrooms,
      amenities: data.amenities as Listing["amenities"],
      houseRules: (data.houseRules ?? []) as Listing["houseRules"],
      pricing: {
        basePricePerNight: data.basePricePerNight,
        currency: data.currency ?? "USD",
        cleaningFee: 50,
        serviceFeePercent: 14,
        taxPercent: 10,
        weekendPremiumPercent: 15,
        weeklyDiscountPercent: 10,
        monthlyDiscountPercent: 20,
        minNights: 1,
        maxNights: 365,
      },
      cancellationPolicy: (data.cancellationPolicy as Listing["cancellationPolicy"]) ?? "moderate",
      instantBook: data.instantBook ?? true,
    } as Partial<Listing>);
    this.listings.set(listing.id, listing);

    const host = this.hosts.get(hostId)!;
    host.totalListings++;
    return listing;
  }
}

/** Singleton store used across all tool handlers. */
export const store = new MockStore();
