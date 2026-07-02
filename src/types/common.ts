/** Core enums and shared literal types for the Airbnb domain model. */

export const PROPERTY_TYPES = [
  "entire_place",
  "private_room",
  "shared_room",
  "hotel_room",
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
  "declined",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const CANCELLATION_POLICIES = [
  "flexible",
  "moderate",
  "strict",
  "firm",
  "long_term",
] as const;
export type CancellationPolicy = (typeof CANCELLATION_POLICIES)[number];

export const AMENITIES = [
  "wifi",
  "kitchen",
  "washer",
  "dryer",
  "air_conditioning",
  "heating",
  "dedicated_workspace",
  "tv",
  "hair_dryer",
  "iron",
  "pool",
  "hot_tub",
  "free_parking",
  "ev_charger",
  "crib",
  "gym",
  "bbq_grill",
  "indoor_fireplace",
  "piano",
  "beachfront",
  "ski_in_ski_out",
  "smoke_alarm",
  "carbon_monoxide_alarm",
  "security_camera",
  "first_aid_kit",
  "fire_extinguisher",
  "pets_allowed",
  "self_check_in",
  "lake_access",
] as const;
export type Amenity = (typeof AMENITIES)[number];

export const HOUSE_RULES = [
  "no_smoking",
  "no_parties",
  "no_pets",
  "quiet_hours",
  "check_in_anytime",
] as const;
export type HouseRule = (typeof HOUSE_RULES)[number];

export const EXPERIENCE_CATEGORIES = [
  "food_drink",
  "nature_outdoors",
  "arts_culture",
  "music",
  "sports",
  "wellness",
  "history",
  "nightlife",
] as const;
export type ExperienceCategory = (typeof EXPERIENCE_CATEGORIES)[number];

export const LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Japanese",
  "Mandarin",
  "Italian",
  "Portuguese",
  "Korean",
  "Arabic",
  "Russian",
  "Dutch",
] as const;
export type Language = (typeof LANGUAGES)[number];

export const VERIFICATION_TYPES = [
  "identity",
  "email",
  "phone",
  "work_email",
  "facebook",
  "google",
  "government_id",
] as const;
export type VerificationType = (typeof VERIFICATION_TYPES)[number];

export const SORT_OPTIONS = [
  "relevance",
  "price_asc",
  "price_desc",
  "rating",
  "distance",
] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];
