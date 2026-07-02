import { store } from "../mock/store.js";
import type { UserProfile, HostDetails, Review, PaginatedResponse } from "../types/models.js";

export function getUserProfile(userId: string): UserProfile | { error: string } {
  const user = store.getUser(userId);
  if (!user) return { error: `User ${userId} not found` };
  return user;
}

export function getHostProfile(hostId: string): HostDetails | { error: string } {
  const host = store.getHost(hostId);
  if (!host) return { error: `Host ${hostId} not found` };
  const user = store.getUser(hostId);
  if (!user) return { error: `Host user ${hostId} not found` };

  return {
    ...host,
    userProfile: {
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      photoUrl: user.photoUrl,
      bio: user.bio,
      languages: user.languages,
      joinedDate: user.joinedDate,
    },
  } as HostDetails & { userProfile: Partial<UserProfile> };
}

export function getReviewsForUser(
  userId: string,
  role?: "guest" | "host",
  page: number = 1,
  limit: number = 20,
): PaginatedResponse<Review> | { error: string } {
  if (!store.getUser(userId)) return { error: `User ${userId} not found` };

  let reviews = store.getReviewsForUser(userId);

  if (role) {
    reviews = reviews.filter((r) => r.role === role);
  }

  reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const total = reviews.length;
  const start = (page - 1) * limit;
  const paged = reviews.slice(start, start + limit);

  return { data: paged, total, page, limit, hasMore: start + limit < total };
}

export function getReviewsForListing(
  listingId: string,
  page: number = 1,
  limit: number = 20,
  minRating?: number,
): PaginatedResponse<Review> | { error: string } {
  if (!store.getListing(listingId)) return { error: `Listing ${listingId} not found` };

  let reviews = store.getReviewsForListing(listingId);

  if (minRating !== undefined) {
    reviews = reviews.filter((r) => r.rating >= minRating);
  }

  reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const total = reviews.length;
  const start = (page - 1) * limit;
  const paged = reviews.slice(start, start + limit);

  return { data: paged, total, page, limit, hasMore: start + limit < total };
}
