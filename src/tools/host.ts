import { store } from "../mock/store.js";
import type { Listing, EarningsSummary } from "../types/models.js";

export function createListing(input: {
  hostId: string;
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
}): Listing | { error: string } {
  const result = store.createListing(input.hostId, input);
  return result;
}

export function updateListing(input: {
  listingId: string;
  title?: string;
  description?: string;
  basePricePerNight?: number;
  instantBook?: boolean;
  amenities?: string[];
}): Listing | { error: string } {
  const listing = store.getListing(input.listingId);
  if (!listing) return { error: `Listing ${input.listingId} not found` };

  if (input.title !== undefined) listing.title = input.title;
  if (input.description !== undefined) listing.description = input.description;
  if (input.basePricePerNight !== undefined) {
    listing.pricing.basePricePerNight = input.basePricePerNight;
  }
  if (input.instantBook !== undefined) listing.instantBook = input.instantBook;
  if (input.amenities !== undefined) listing.amenities = input.amenities as any;
  listing.updatedAt = new Date().toISOString().split("T")[0]!;

  return listing;
}

export function setAvailability(input: {
  listingId: string;
  dates: string[];
  available: boolean;
}) {
  const listing = store.getListing(input.listingId);
  if (!listing) return { error: `Listing ${input.listingId} not found` };

  // Get existing availability cache for listing
  for (const [key, days] of store.availabilityCache) {
    if (key.startsWith(input.listingId)) {
      for (const day of days) {
        if (input.dates.includes(day.date)) {
          day.available = input.available;
        }
      }
    }
  }

  return {
    listingId: input.listingId,
    datesUpdated: input.dates.length,
    available: input.available,
    dates: input.dates,
  };
}

export function setPricing(input: {
  listingId: string;
  basePricePerNight?: number;
  weekendPremiumPercent?: number;
  weeklyDiscountPercent?: number;
  monthlyDiscountPercent?: number;
  seasonalOverrides?: Array<{ dateRange: string; multiplier: number }>;
}): Listing | { error: string } {
  const listing = store.getListing(input.listingId);
  if (!listing) return { error: `Listing ${input.listingId} not found` };

  if (input.basePricePerNight !== undefined) {
    listing.pricing.basePricePerNight = input.basePricePerNight;
  }
  if (input.weekendPremiumPercent !== undefined) {
    listing.pricing.weekendPremiumPercent = input.weekendPremiumPercent;
  }
  if (input.weeklyDiscountPercent !== undefined) {
    listing.pricing.weeklyDiscountPercent = input.weeklyDiscountPercent;
  }
  if (input.monthlyDiscountPercent !== undefined) {
    listing.pricing.monthlyDiscountPercent = input.monthlyDiscountPercent;
  }
  if (input.seasonalOverrides !== undefined) {
    listing.pricing.seasonalOverrides = input.seasonalOverrides;
  }
  listing.updatedAt = new Date().toISOString().split("T")[0]!;

  return listing;
}

export function getEarningsDashboard(
  hostId: string,
  year?: number,
): EarningsSummary | { error: string } {
  const summary = store.getEarningsSummary(hostId);
  if (!summary) return { error: `Host ${hostId} not found` };
  return summary;
}
