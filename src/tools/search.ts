import { store } from "../mock/store.js";
import type { Listing, Experience, PaginatedResponse } from "../types/models.js";
import type { ListingSearchFilters } from "../types/models.js";

// ── Listing Search ──────────────────────────────────────────────────────────

export function searchListings(filters: ListingSearchFilters): PaginatedResponse<Listing> {
  let results = [...store.listings.values()];

  // --- Text / location filter ---
  if (filters.location) {
    const q = filters.location.toLowerCase();
    results = results.filter(
      (l) =>
        l.address.city.toLowerCase().includes(q) ||
        l.address.country.toLowerCase().includes(q) ||
        l.address.state.toLowerCase().includes(q) ||
        l.title.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q),
    );
  }

  // --- Date / availability filter ---
  if (filters.checkIn && filters.checkOut) {
    results = results.filter((l) => {
      const avail = store.getAvailability(l.id, filters.checkIn!, filters.checkOut!);
      return avail.every((d) => d.available);
    });
  }

  // --- Guests ---
  if (filters.guests) {
    results = results.filter((l) => l.maxGuests >= filters.guests!);
  }

  // --- Price range ---
  if (filters.minPrice !== undefined) {
    results = results.filter((l) => l.pricing.basePricePerNight >= filters.minPrice!);
  }
  if (filters.maxPrice !== undefined) {
    results = results.filter((l) => l.pricing.basePricePerNight <= filters.maxPrice!);
  }

  // --- Property type ---
  if (filters.propertyType) {
    results = results.filter((l) => l.propertyType === filters.propertyType);
  }

  // --- Amenities (match-all) ---
  if (filters.amenities && filters.amenities.length > 0) {
    results = results.filter((l) =>
      filters.amenities!.every((a) => l.amenities.includes(a)),
    );
  }

  // --- Instant Book ---
  if (filters.instantBook !== undefined) {
    results = results.filter((l) => l.instantBook === filters.instantBook);
  }

  // --- Superhost ---
  if (filters.superhost !== undefined) {
    results = results.filter((l) => l.superhost === filters.superhost);
  }

  // --- Bedrooms / bathrooms ---
  if (filters.bedrooms !== undefined) {
    results = results.filter((l) => l.bedrooms >= filters.bedrooms!);
  }
  if (filters.bathrooms !== undefined) {
    results = results.filter((l) => l.bathrooms >= filters.bathrooms!);
  }

  // --- Sort ---
  const sort = filters.sort ?? "relevance";
  switch (sort) {
    case "price_asc":
      results.sort((a, b) => a.pricing.basePricePerNight - b.pricing.basePricePerNight);
      break;
    case "price_desc":
      results.sort((a, b) => b.pricing.basePricePerNight - a.pricing.basePricePerNight);
      break;
    case "rating":
      results.sort((a, b) => b.averageRating - a.averageRating);
      break;
    default:
      // relevance: blend rating and review count
      results.sort((a, b) => b.averageRating * b.reviewCount - a.averageRating * a.reviewCount);
  }

  // --- Paginate ---
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const total = results.length;
  const start = (page - 1) * limit;
  const paged = results.slice(start, start + limit);

  return {
    data: paged,
    total,
    page,
    limit,
    hasMore: start + limit < total,
  };
}

export function getListingDetails(listingId: string): Listing | { error: string } {
  const listing = store.getListing(listingId);
  if (!listing) return { error: `Listing ${listingId} not found` };
  return listing;
}

export function getListingAvailability(
  listingId: string,
  startDate: string,
  endDate: string,
) {
  const listing = store.getListing(listingId);
  if (!listing) return { error: `Listing ${listingId} not found` };

  const days = store.getAvailability(listingId, startDate, endDate);
  return {
    listingId,
    listingTitle: listing.title,
    startDate,
    endDate,
    availableDays: days.filter((d) => d.available).length,
    blockedDays: days.filter((d) => !d.available).length,
    days,
  };
}

// ── Experience Search ───────────────────────────────────────────────────────

export function searchExperiences(filters: {
  city?: string;
  category?: string;
  date?: string;
  maxPrice?: number;
  language?: string;
  page?: number;
  limit?: number;
}): PaginatedResponse<Experience> {
  let results = [...store.experiences.values()];

  if (filters.city) {
    const q = filters.city.toLowerCase();
    results = results.filter((e) => e.city.toLowerCase().includes(q));
  }
  if (filters.category) {
    results = results.filter((e) => e.category === filters.category);
  }
  if (filters.maxPrice !== undefined) {
    results = results.filter((e) => e.pricePerPerson <= filters.maxPrice!);
  }
  if (filters.language) {
    results = results.filter((e) => e.languages.includes(filters.language as any));
  }

  // Sort by rating
  results.sort((a, b) => b.averageRating - a.averageRating);

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const total = results.length;
  const start = (page - 1) * limit;
  const paged = results.slice(start, start + limit);

  return { data: paged, total, page, limit, hasMore: start + limit < total };
}

export function getExperienceDetails(experienceId: string): Experience | { error: string } {
  const exp = store.getExperience(experienceId);
  if (!exp) return { error: `Experience ${experienceId} not found` };
  return exp;
}
