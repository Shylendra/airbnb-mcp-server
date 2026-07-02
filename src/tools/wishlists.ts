import { faker } from "@faker-js/faker";
import { store } from "../mock/store.js";
import type { Wishlist } from "../types/models.js";

export function createWishlist(input: {
  userId: string;
  name: string;
  description?: string;
  isPublic?: boolean;
}): Wishlist | { error: string } {
  if (!store.getUser(input.userId)) return { error: `User ${input.userId} not found` };

  const wishlist: Wishlist = {
    id: faker.string.uuid(),
    userId: input.userId,
    name: input.name,
    description: input.description ?? "",
    isPublic: input.isPublic ?? false,
    listingIds: [],
    createdAt: new Date().toISOString().split("T")[0]!,
    updatedAt: new Date().toISOString().split("T")[0]!,
  };

  store.wishlists.set(wishlist.id, wishlist);
  store.wishlistsByUser.set(
    input.userId,
    [...(store.wishlistsByUser.get(input.userId) ?? []), wishlist.id],
  );

  return wishlist;
}

export function getWishlists(userId: string): Wishlist[] | { error: string } {
  if (!store.getUser(userId)) return { error: `User ${userId} not found` };
  return store.getWishlistsForUser(userId);
}

export function getWishlist(wishlistId: string): Wishlist | { error: string } {
  const wishlist = store.getWishlist(wishlistId);
  if (!wishlist) return { error: `Wishlist ${wishlistId} not found` };

  // Enrich with listing previews
  const listingPreviews = wishlist.listingIds
    .map((id) => store.getListing(id))
    .filter(Boolean)
    .map((l) => ({
      id: l!.id,
      title: l!.title,
      city: l!.address.city,
      country: l!.address.country,
      pricePerNight: l!.pricing.basePricePerNight,
      averageRating: l!.averageRating,
      photoUrl: l!.photos[0]?.url ?? "",
    }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { ...wishlist, listingPreviews } as any;
}

export function addToWishlist(
  wishlistId: string,
  listingId: string,
): Wishlist | { error: string } {
  const wishlist = store.getWishlist(wishlistId);
  if (!wishlist) return { error: `Wishlist ${wishlistId} not found` };
  if (!store.getListing(listingId)) return { error: `Listing ${listingId} not found` };

  if (!wishlist.listingIds.includes(listingId)) {
    wishlist.listingIds.push(listingId);
    wishlist.updatedAt = new Date().toISOString().split("T")[0]!;
  }

  return wishlist;
}

export function removeFromWishlist(
  wishlistId: string,
  listingId: string,
): Wishlist | { error: string } {
  const wishlist = store.getWishlist(wishlistId);
  if (!wishlist) return { error: `Wishlist ${wishlistId} not found` };

  wishlist.listingIds = wishlist.listingIds.filter((id) => id !== listingId);
  wishlist.updatedAt = new Date().toISOString().split("T")[0]!;

  return wishlist;
}
