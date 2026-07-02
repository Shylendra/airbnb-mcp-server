import { faker } from "@faker-js/faker";
import type {
  Listing,
  UserProfile,
  HostDetails,
  Review,
  Experience,
  Booking,
  Conversation,
  Message,
  Wishlist,
  Photo,
  PricingDetails,
  AvailabilityDay,
  Address,
  Verification,
  PriceQuote,
  EarningsSummary,
} from "../types/models.js";
import {
  AMENITIES,
  CANCELLATION_POLICIES,
  EXPERIENCE_CATEGORIES,
  LANGUAGES,
  PROPERTY_TYPES,
  VERIFICATION_TYPES,
} from "../types/common.js";
import type {
  Amenity,
  CancellationPolicy,
  ExperienceCategory,
  Language,
  PropertyType,
  VerificationType,
} from "../types/common.js";

// ── Helpers ─────────────────────────────────────────────────────────────────

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function pickN<T>(arr: readonly T[], min: number, max: number): T[] {
  const n = faker.number.int({ min, max: Math.min(max, arr.length) });
  return (faker.helpers.shuffle([...arr]) as T[]).slice(0, n);
}

function dateStr(date: Date): string {
  return date.toISOString().split("T")[0]!;
}

// ── Photo generation ────────────────────────────────────────────────────────

export function generatePhotos(count: number = 5): Photo[] {
  const seed = faker.number.int({ min: 1, max: 1000 });
  return Array.from({ length: count }, (_, i) => ({
    id: faker.string.uuid(),
    url: `https://picsum.photos/seed/${seed + i}/800/600`,
    caption: faker.lorem.sentence(),
    isPrimary: i === 0,
  }));
}

// ── Address generation ──────────────────────────────────────────────────────

const CITIES = [
  { city: "New York", state: "NY", country: "USA", lat: 40.7128, lng: -74.006 },
  { city: "Paris", state: "Île-de-France", country: "France", lat: 48.8566, lng: 2.3522 },
  { city: "Tokyo", state: "Tokyo", country: "Japan", lat: 35.6762, lng: 139.6503 },
  { city: "Bali", state: "Bali", country: "Indonesia", lat: -8.3405, lng: 115.092 },
  { city: "Cape Town", state: "Western Cape", country: "South Africa", lat: -33.9249, lng: 18.4241 },
  { city: "Barcelona", state: "Catalonia", country: "Spain", lat: 41.3874, lng: 2.1686 },
  { city: "Sydney", state: "NSW", country: "Australia", lat: -33.8688, lng: 151.2093 },
  { city: "London", state: "England", country: "UK", lat: 51.5074, lng: -0.1278 },
];

export function generateAddress(): Address {
  const c = pick(CITIES);
  return {
    street: faker.location.streetAddress(),
    city: c.city,
    state: c.state,
    country: c.country,
    postalCode: faker.location.zipCode(),
    coordinates: { lat: c.lat + faker.number.float({ min: -0.05, max: 0.05 }), lng: c.lng + faker.number.float({ min: -0.05, max: 0.05 }) },
  };
}

// ── Pricing ─────────────────────────────────────────────────────────────────

export function generatePricing(basePrice: number = faker.number.int({ min: 40, max: 500 })): PricingDetails {
  return {
    basePricePerNight: basePrice,
    currency: "USD",
    cleaningFee: faker.number.int({ min: 20, max: 150 }),
    serviceFeePercent: 14,
    taxPercent: faker.helpers.arrayElement([8, 10, 12, 15]),
    weekendPremiumPercent: faker.number.int({ min: 10, max: 30 }),
    weeklyDiscountPercent: faker.number.int({ min: 5, max: 20 }),
    monthlyDiscountPercent: faker.number.int({ min: 15, max: 40 }),
    minNights: faker.number.int({ min: 1, max: 3 }),
    maxNights: faker.number.int({ min: 30, max: 365 }),
  };
}

// ── Users ───────────────────────────────────────────────────────────────────

export function generateUserProfile(): UserProfile {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const verifications: Verification[] = pickN(VERIFICATION_TYPES, 2, 4).map((t) => ({
    type: t as VerificationType,
    label: t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
  }));

  return {
    id: faker.string.uuid(),
    firstName,
    lastName,
    displayName: `${firstName} ${lastName}`,
    photoUrl: `https://i.pravatar.cc/300?u=${faker.string.alphanumeric(8)}`,
    bio: faker.lorem.paragraph(),
    languages: pickN(LANGUAGES, 1, 3) as Language[],
    verifications,
    joinedDate: dateStr(faker.date.past({ years: 5 })),
    location: faker.location.city(),
    averageGuestRating: faker.number.float({ min: 3.5, max: 5, fractionDigits: 2 }),
    reviewCount: faker.number.int({ min: 1, max: 80 }),
  };
}

export function generateHostDetails(userId: string): HostDetails {
  return {
    userId,
    responseRatePercent: faker.number.int({ min: 80, max: 100 }),
    responseTime: faker.helpers.arrayElement([
      "within an hour",
      "within a few hours",
      "within a day",
    ]),
    superhost: faker.datatype.boolean(0.3),
    totalListings: faker.number.int({ min: 1, max: 10 }),
    hostSince: dateStr(faker.date.past({ years: 4 })),
    acceptanceRatePercent: faker.number.int({ min: 70, max: 100 }),
    averageHostRating: faker.number.float({ min: 4, max: 5, fractionDigits: 2 }),
    hostReviewCount: faker.number.int({ min: 5, max: 200 }),
  };
}

// ── Listings ────────────────────────────────────────────────────────────────

const LISTING_TITLES_BY_TYPE: Record<string, string[]> = {
  entire_place: [
    "Charming {adj} Apartment in {city}",
    "Stunning {adj} Villa with {feature}",
    "Modern {adj} Loft – Heart of {city}",
    "Cozy {adj} Cottage Near {landmark}",
    "Luxury {adj} Penthouse Overlooking {city}",
    "Spacious {adj} Home with {feature}",
    "Elegant {adj} Townhouse in {city}",
    "Rustic {adj} Cabin with {feature}",
    "Sun-Drenched {adj} Flat Near {landmark}",
    "Architectural {adj} House with {feature}",
  ],
  private_room: [
    "Private Room in {adj} {city} Home",
    "Cozy {adj} Bedroom Near {landmark}",
    "Sunny {adj} Room in {city}",
    "{adj} Guest Suite in {city}",
    "Comfortable {adj} Room with {feature}",
  ],
  shared_room: [
    "Shared {adj} Space in {city}",
    "Budget-Friendly {adj} Dorm in {city}",
    "{adj} Shared Room Near {landmark}",
  ],
  hotel_room: [
    "Boutique {adj} Hotel Room in {city}",
    "{adj} Hotel Suite – {city}",
    "Design {adj} Hotel with {feature}",
  ],
};

const ADJECTIVES = [
  "Sunny", "Cozy", "Spacious", "Charming", "Modern", "Rustic", "Elegant",
  "Minimalist", "Artistic", "Vintage", "Tropical", "Urban", "Peaceful",
  "Bohemian", "Industrial",
];

const FEATURES = [
  "Garden View", "Rooftop Terrace", "Private Pool", "Ocean View",
  "Mountain View", "City Skyline", "Hot Tub", "Fireplace",
  "Wrap-Around Balcony", "Open-Plan Kitchen",
];

const LANDMARKS: Record<string, string> = {
  "New York": "Central Park",
  Paris: "the Eiffel Tower",
  Tokyo: "Shibuya Crossing",
  Bali: "Ubud Rice Terraces",
  "Cape Town": "Table Mountain",
  Barcelona: "La Sagrada Familia",
  Sydney: "Bondi Beach",
  London: "Big Ben",
};

function fillTemplate(template: string, address: Address): string {
  const landmark = LANDMARKS[address.city] ?? "Downtown";
  return template
    .replace("{adj}", pick(ADJECTIVES))
    .replace("{city}", address.city)
    .replace("{feature}", pick(FEATURES))
    .replace("{landmark}", landmark);
}

export function generateListing(hostId: string, overrides?: Partial<Listing>): Listing {
  const address = generateAddress();
  const propertyType = (overrides?.propertyType ?? pick(PROPERTY_TYPES)) as PropertyType;
  const templates = LISTING_TITLES_BY_TYPE[propertyType] ?? LISTING_TITLES_BY_TYPE.entire_place!;
  const title = fillTemplate(pick(templates), address);

  const listing: Listing = {
    id: faker.string.uuid(),
    title,
    description: faker.lorem.paragraphs({ min: 2, max: 5 }),
    propertyType,
    address,
    hostId,
    maxGuests: faker.number.int({ min: 1, max: 16 }),
    bedrooms: faker.number.int({ min: 0, max: 6 }),
    beds: faker.number.int({ min: 1, max: 8 }),
    bathrooms: faker.number.float({ min: 1, max: 4, fractionDigits: 1 }),
    amenities: pickN(AMENITIES, 5, 14) as Amenity[],
    houseRules: pickN(["no_smoking", "no_parties", "no_pets", "quiet_hours", "check_in_anytime"] as const, 1, 3),
    photos: generatePhotos(faker.number.int({ min: 5, max: 12 })),
    pricing: generatePricing(),
    cancellationPolicy: pick(CANCELLATION_POLICIES) as CancellationPolicy,
    averageRating: faker.number.float({ min: 3.5, max: 5, fractionDigits: 2 }),
    reviewCount: faker.number.int({ min: 3, max: 200 }),
    instantBook: faker.datatype.boolean(0.7),
    superhost: faker.datatype.boolean(0.3),
    createdAt: dateStr(faker.date.past({ years: 3 })),
    updatedAt: dateStr(faker.date.recent({ days: 90 })),
    ...overrides,
  };

  return listing;
}

// ── Availability ────────────────────────────────────────────────────────────

export function generateAvailability(
  listingId: string,
  startDate: string,
  endDate: string,
): AvailabilityDay[] {
  const days: AvailabilityDay[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    // 85% available overall, slightly less on weekends
    const available = Math.random() < (isWeekend ? 0.75 : 0.9);

    days.push({
      date: dateStr(d),
      available,
      priceOverride: isWeekend && available
        ? faker.number.int({ min: 10, max: 50 }) + 0 // weekend premium baked in
        : undefined,
    });
  }
  return days;
}

// ── Reviews ─────────────────────────────────────────────────────────────────

const REVIEW_TEMPLATES = [
  "Absolutely loved staying here! The place was exactly as described and {hostName} was an incredible host.",
  "Great location, clean and comfortable. Would definitely recommend to anyone visiting {city}.",
  "{hostName} went above and beyond to make our stay special. The little touches made all the difference.",
  "Beautiful space in a fantastic neighbourhood. Walking distance to everything. We'll be back!",
  "The apartment was spotless and well-equipped. {hostName} was responsive and helpful throughout our stay.",
  "Good value for the location. A few minor issues but {hostName} addressed them quickly.",
  "Stunning views and a gorgeous interior. This was the highlight of our trip to {city}.",
  "Clean, comfortable, and convenient. {hostName} provided excellent local recommendations.",
  "A hidden gem in {city}! The space is even better than the photos. Highly recommend.",
  "Perfect for our family trip. Plenty of space, great kitchen, and {hostName} was very accommodating.",
];

export function generateReview(
  bookingId: string,
  listingId: string,
  reviewerId: string,
  revieweeId: string,
  role: "guest" | "host",
  hostName: string,
  city: string,
): Review {
  const rating = faker.number.int({ min: 3, max: 5 });
  const template = pick(REVIEW_TEMPLATES);
  return {
    id: faker.string.uuid(),
    bookingId,
    listingId,
    reviewerId,
    revieweeId,
    role,
    rating,
    text: template.replace("{hostName}", hostName).replace("{city}", city),
    response: faker.datatype.boolean(0.4)
      ? faker.lorem.sentence()
      : undefined,
    categories: {
      cleanliness: faker.number.int({ min: rating - 1, max: 5 }),
      communication: faker.number.int({ min: rating - 1, max: 5 }),
      checkIn: faker.number.int({ min: rating - 1, max: 5 }),
      accuracy: faker.number.int({ min: rating - 1, max: 5 }),
      location: faker.number.int({ min: rating - 1, max: 5 }),
      value: faker.number.int({ min: rating - 1, max: 5 }),
    },
    createdAt: dateStr(faker.date.past()),
    language: "en",
  };
}

// ── Experiences ─────────────────────────────────────────────────────────────

export function generateExperience(hostId: string): Experience {
  const cityInfo = pick(CITIES);
  const category = pick(EXPERIENCE_CATEGORIES) as ExperienceCategory;
  const titles: Record<string, string[]> = {
    food_drink: ["{city} Street Food Tour", "Wine Tasting Experience", "Home-Cooked {adj} Dinner", "Market Tour & Cooking Class"],
    nature_outdoors: ["Sunrise Hike to {landmark}", "Surf Lessons at {landmark}", "Kayaking Adventure", "Mountain Biking {city}"],
    arts_culture: ["{city} Art Walk", "Pottery Workshop", "Street Art Tour", "Traditional Dance Class"],
    music: ["Live Jazz Night in {city}", "Vinyl DJ Workshop", "Traditional Music Evening"],
    sports: ["Rock Climbing Adventure", "Yoga in the Park", "City Running Tour", "Stand-Up Paddleboarding"],
    wellness: ["Meditation & Sound Bath", "Forest Bathing Experience", "Rooftop Yoga Session"],
    history: ["{city} Historical Walking Tour", "Hidden History of {city}", "Ancient Ruins Exploration"],
    nightlife: ["{city} Rooftop Bar Crawl", "Speakeasy Tour", "Sunset Cocktail Experience"],
  };

  const categoryTitles: readonly string[] = titles[category] ?? titles.food_drink ?? [];
  const template = pick(categoryTitles);
  const title = template!
    .replace("{city}", cityInfo.city)
    .replace("{adj}", pick(ADJECTIVES))
    .replace("{landmark}", LANDMARKS[cityInfo.city] ?? "Downtown");

  return {
    id: faker.string.uuid(),
    title,
    description: faker.lorem.paragraphs({ min: 1, max: 3 }),
    hostId,
    category,
    city: cityInfo.city,
    country: cityInfo.country,
    durationMinutes: faker.helpers.arrayElement([60, 90, 120, 150, 180, 240, 480]),
    pricePerPerson: faker.number.int({ min: 15, max: 200 }),
    currency: "USD",
    maxGuests: faker.number.int({ min: 4, max: 20 }),
    minAge: faker.datatype.boolean(0.3) ? faker.helpers.arrayElement([12, 16, 18, 21]) : undefined,
    languages: pickN(LANGUAGES, 1, 2) as Language[],
    includes: pickN(
      ["Equipment", "Snacks", "Transportation", "Drinks", "Meal", "Photos", "Guide", "Insurance"],
      2,
      4,
    ),
    photos: generatePhotos(faker.number.int({ min: 3, max: 7 })),
    averageRating: faker.number.float({ min: 4, max: 5, fractionDigits: 2 }),
    reviewCount: faker.number.int({ min: 5, max: 150 }),
    createdAt: dateStr(faker.date.past({ years: 2 })),
    updatedAt: dateStr(faker.date.recent({ days: 30 })),
  };
}

// ── Conversations & Messages ────────────────────────────────────────────────

export function generateConversation(
  participant1: string,
  participant2: string,
  bookingId?: string,
): Conversation {
  const id = faker.string.uuid();
  const msgCount = faker.number.int({ min: 2, max: 15 });
  const messages: Message[] = [];

  for (let i = 0; i < msgCount; i++) {
    const isFromP1 = i % 2 === 0 || faker.datatype.boolean();
    messages.push({
      id: faker.string.uuid(),
      conversationId: id,
      senderId: isFromP1 ? participant1 : participant2,
      text: i === 0
        ? "Hi! I'm interested in your place. Is it available for those dates?"
        : faker.lorem.sentences({ min: 1, max: 3 }),
      sentAt: dateStr(faker.date.recent({ days: 30 - msgCount + i })),
      readAt: faker.datatype.boolean(0.8) ? dateStr(faker.date.recent({ days: 30 - msgCount + i + 1 })) : undefined,
    });
  }

  return {
    id,
    bookingId,
    participants: [participant1, participant2],
    subject: faker.helpers.arrayElement([
      "Question about your listing",
      "Booking inquiry",
      "Check-in details",
      "Special request",
      "Availability question",
    ]),
    lastMessageAt: messages[messages.length - 1]!.sentAt,
    messages,
  };
}

// ── Booking ─────────────────────────────────────────────────────────────────

export function generateBooking(
  listing: Listing,
  guestId: string,
  checkIn: string,
  checkOut: string,
  guests: number,
): Booking {
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const nights = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / 86400000);
  const nightlyRate = listing.pricing.basePricePerNight;
  const nightsTotal = nightlyRate * nights;
  const cleaningFee = listing.pricing.cleaningFee;
  const serviceFee = Math.round(nightsTotal * (listing.pricing.serviceFeePercent / 100));
  const taxes = Math.round((nightsTotal + cleaningFee + serviceFee) * (listing.pricing.taxPercent / 100));
  const total = nightsTotal + cleaningFee + serviceFee + taxes;

  return {
    id: faker.string.uuid(),
    confirmationCode: `HM${faker.string.alphanumeric({ length: 8, casing: "upper" })}`,
    listingId: listing.id,
    guestId,
    hostId: listing.hostId,
    checkIn,
    checkOut,
    guests,
    status: "confirmed",
    totalPrice: total,
    currency: listing.pricing.currency,
    priceBreakdown: {
      nightCount: nights,
      nightlyRate,
      nightsTotal,
      cleaningFee,
      serviceFee,
      taxes,
      total,
    },
    cancellationPolicy: listing.cancellationPolicy,
    createdAt: dateStr(faker.date.recent()),
    updatedAt: dateStr(faker.date.recent()),
  };
}

// ── Wishlists ───────────────────────────────────────────────────────────────

export function generateWishlist(userId: string, listingIds: string[]): Wishlist {
  return {
    id: faker.string.uuid(),
    userId,
    name: faker.helpers.arrayElement([
      "Dream Getaways",
      "Weekend Trips",
      "Family Vacation Ideas",
      "Honeymoon Spots",
      "City Breaks",
      "Beach Houses",
      "Cozy Cabins",
    ]),
    description: faker.lorem.sentence(),
    isPublic: faker.datatype.boolean(0.3),
    listingIds: faker.helpers.shuffle(listingIds).slice(0, faker.number.int({ min: 3, max: listingIds.length })),
    createdAt: dateStr(faker.date.past()),
    updatedAt: dateStr(faker.date.recent()),
  };
}

// ── Price Quote ─────────────────────────────────────────────────────────────

export function generatePriceQuote(
  listing: Listing,
  checkIn: string,
  checkOut: string,
): PriceQuote {
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const nights = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / 86400000);
  const nightlyRate = listing.pricing.basePricePerNight;
  const nightsTotal = nightlyRate * nights;
  const cleaningFee = listing.pricing.cleaningFee;
  const serviceFee = Math.round(nightsTotal * (listing.pricing.serviceFeePercent / 100));
  const taxes = Math.round((nightsTotal + cleaningFee + serviceFee) * (listing.pricing.taxPercent / 100));
  const total = nightsTotal + cleaningFee + serviceFee + taxes;

  return {
    listingId: listing.id,
    checkIn,
    checkOut,
    nightCount: nights,
    nightlyRate,
    nightsTotal,
    cleaningFee,
    serviceFee,
    taxes,
    total,
    currency: listing.pricing.currency,
  };
}

// ── Earnings ────────────────────────────────────────────────────────────────

export function generateEarningsSummary(hostId: string): EarningsSummary {
  const monthly = faker.number.int({ min: 2000, max: 15000 });
  const prevMonthly = faker.number.int({ min: 1500, max: 14000 });
  return {
    hostId,
    totalEarnings: faker.number.int({ min: 10000, max: 200000 }),
    currency: "USD",
    currentMonthEarnings: monthly,
    previousMonthEarnings: prevMonthly,
    totalBookings: faker.number.int({ min: 10, max: 300 }),
    occupancyRate: faker.number.float({ min: 40, max: 95, fractionDigits: 1 }),
    averageNightlyRate: faker.number.int({ min: 60, max: 350 }),
    periodStart: dateStr(new Date(new Date().getFullYear(), 0, 1)),
    periodEnd: dateStr(new Date()),
  };
}
