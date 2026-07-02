import type {
  PropertyType,
  BookingStatus,
  CancellationPolicy,
  Amenity,
  HouseRule,
  ExperienceCategory,
  Language,
  VerificationType,
} from "./common.js";

/** A single image/photograph associated with a listing or experience. */
export interface Photo {
  id: string;
  url: string;
  caption: string;
  isPrimary: boolean;
}

/** Geographic coordinates. */
export interface Coordinates {
  lat: number;
  lng: number;
}

/** Physical address. */
export interface Address {
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  coordinates: Coordinates;
}

/** Pricing configuration for a listing. */
export interface PricingDetails {
  basePricePerNight: number;
  currency: string;
  cleaningFee: number;
  serviceFeePercent: number;
  taxPercent: number;
  weekendPremiumPercent: number;
  weeklyDiscountPercent: number;
  monthlyDiscountPercent: number;
  minNights: number;
  maxNights: number;
  /** Seasonal overrides keyed by date range string "MM-DD..MM-DD" */
  seasonalOverrides?: Array<{
    dateRange: string;
    multiplier: number;
  }>;
}

/** Full listing / property representation. */
export interface Listing {
  id: string;
  title: string;
  description: string;
  propertyType: PropertyType;
  address: Address;
  hostId: string;
  maxGuests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  amenities: Amenity[];
  houseRules: HouseRule[];
  photos: Photo[];
  pricing: PricingDetails;
  cancellationPolicy: CancellationPolicy;
  averageRating: number;
  reviewCount: number;
  instantBook: boolean;
  superhost: boolean;
  createdAt: string; // ISO 8601
  updatedAt: string;
}

/** Verification badge on a user profile. */
export interface Verification {
  type: VerificationType;
  label: string;
}

/** Base user profile. */
export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  displayName: string;
  photoUrl: string;
  bio: string;
  languages: Language[];
  verifications: Verification[];
  joinedDate: string;
  location: string;
  averageGuestRating: number;
  reviewCount: number;
}

/** Host-specific details, extends the notion of a user who hosts. */
export interface HostDetails {
  userId: string;
  responseRatePercent: number;
  responseTime: string; // e.g. "within an hour"
  superhost: boolean;
  totalListings: number;
  hostSince: string;
  acceptanceRatePercent: number;
  averageHostRating: number;
  hostReviewCount: number;
}

/** A listing's availability day entry. */
export interface AvailabilityDay {
  date: string; // YYYY-MM-DD
  available: boolean;
  priceOverride?: number;
  minNightsOverride?: number;
}

/** A single booking / reservation. */
export interface Booking {
  id: string;
  confirmationCode: string;
  listingId: string;
  guestId: string;
  hostId: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string;
  guests: number;
  status: BookingStatus;
  totalPrice: number;
  currency: string;
  priceBreakdown: {
    nightCount: number;
    nightlyRate: number;
    nightsTotal: number;
    cleaningFee: number;
    serviceFee: number;
    taxes: number;
    total: number;
  };
  cancellationPolicy: CancellationPolicy;
  createdAt: string;
  updatedAt: string;
  specialRequest?: string;
}

/** A guest or host review. */
export interface Review {
  id: string;
  bookingId: string;
  listingId: string;
  reviewerId: string;
  revieweeId: string;
  role: "guest" | "host";
  rating: number; // 1–5
  text: string;
  response?: string;
  categories: {
    cleanliness: number;
    communication: number;
    checkIn: number;
    accuracy: number;
    location: number;
    value: number;
  };
  createdAt: string;
  language: string;
}

/** A single message within a conversation thread. */
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  sentAt: string;
  readAt?: string;
}

/** A conversation thread between two users. */
export interface Conversation {
  id: string;
  bookingId?: string; // optional link to a booking
  participants: [string, string]; // exactly two user ids
  subject: string;
  lastMessageAt: string;
  messages: Message[];
}

/** An Airbnb Experience. */
export interface Experience {
  id: string;
  title: string;
  description: string;
  hostId: string;
  category: ExperienceCategory;
  city: string;
  country: string;
  durationMinutes: number;
  pricePerPerson: number;
  currency: string;
  maxGuests: number;
  minAge?: number;
  languages: Language[];
  includes: string[]; // e.g. "Equipment", "Snacks", "Transportation"
  photos: Photo[];
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

/** A wishlist of saved listings. */
export interface Wishlist {
  id: string;
  userId: string;
  name: string;
  description: string;
  isPublic: boolean;
  listingIds: string[];
  createdAt: string;
  updatedAt: string;
}

/** Paginated response wrapper. */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

/** Search filters for listings. */
export interface ListingSearchFilters {
  location?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  minPrice?: number;
  maxPrice?: number;
  propertyType?: PropertyType;
  amenities?: Amenity[];
  instantBook?: boolean;
  superhost?: boolean;
  bedrooms?: number;
  bathrooms?: number;
  sort?: string;
  page?: number;
  limit?: number;
}

/** Price breakdown for a given stay. */
export interface PriceQuote {
  listingId: string;
  checkIn: string;
  checkOut: string;
  nightCount: number;
  nightlyRate: number;
  nightsTotal: number;
  cleaningFee: number;
  serviceFee: number;
  taxes: number;
  total: number;
  currency: string;
}

/** Summary earnings for a host. */
export interface EarningsSummary {
  hostId: string;
  totalEarnings: number;
  currency: string;
  currentMonthEarnings: number;
  previousMonthEarnings: number;
  totalBookings: number;
  occupancyRate: number; // 0–100
  averageNightlyRate: number;
  periodStart: string;
  periodEnd: string;
}
