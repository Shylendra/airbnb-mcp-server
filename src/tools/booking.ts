import { store } from "../mock/store.js";
import type { Booking, PriceQuote } from "../types/models.js";

export function getPriceQuote(input: {
  listingId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}): PriceQuote | { error: string } {
  const listing = store.getListing(input.listingId);
  if (!listing) return { error: `Listing ${input.listingId} not found` };

  if (input.guests > listing.maxGuests) {
    return { error: `Listing max guests is ${listing.maxGuests}, requested ${input.guests}` };
  }

  const quote = store.getPriceQuote(input.listingId, input.checkIn, input.checkOut);
  if (!quote) return { error: "Could not generate price quote" };
  return quote;
}

export function createBooking(input: {
  listingId: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  specialRequest?: string;
}): Booking | { error: string } {
  const listing = store.getListing(input.listingId);
  if (!listing) return { error: `Listing ${input.listingId} not found` };

  if (input.guests > listing.maxGuests) {
    return { error: `Listing max guests is ${listing.maxGuests}, requested ${input.guests}` };
  }

  // Validate dates
  const checkIn = new Date(input.checkIn);
  const checkOut = new Date(input.checkOut);
  if (checkIn >= checkOut) {
    return { error: "Check-out must be after check-in" };
  }
  if (checkIn < new Date()) {
    return { error: "Check-in cannot be in the past" };
  }

  // Check availability
  const avail = store.getAvailability(input.listingId, input.checkIn, input.checkOut);
  const blocked = avail.filter((d) => !d.available);
  if (blocked.length > 0) {
    return {
      error: `Dates not fully available. Blocked dates: ${blocked.map((d) => d.date).join(", ")}`,
    };
  }

  return store.createBooking(
    input.listingId,
    input.guestId,
    input.checkIn,
    input.checkOut,
    input.guests,
    input.specialRequest,
  );
}

export function getBooking(confirmationCode: string): Booking | { error: string } {
  const booking = store.getBooking(confirmationCode);
  if (!booking) return { error: `Booking ${confirmationCode} not found` };
  return booking;
}

export function cancelBooking(
  confirmationCode: string,
  reason?: string,
): Booking | { error: string } {
  const result = store.cancelBooking(confirmationCode);
  if ("error" in result) return result;

  // Simulate refund policy
  const booking = result as Booking;
  const isWithin48h =
    (new Date(booking.checkIn).getTime() - Date.now()) / 86400000 > 2;

  return {
    ...booking,
    refundInfo: {
      eligible: isWithin48h || booking.cancellationPolicy === "flexible",
      policy: booking.cancellationPolicy,
      note: isWithin48h
        ? "Full refund eligible per cancellation policy"
        : "Partial refund may apply. Check cancellation policy details.",
      reason: reason ?? undefined,
    },
  } as Booking;
}

export function modifyBooking(input: {
  confirmationCode: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
}): Booking | { error: string } {
  const booking = store.getBooking(input.confirmationCode);
  if (!booking) return { error: `Booking ${input.confirmationCode} not found` };
  if (booking.status === "cancelled") {
    return { error: "Cannot modify a cancelled booking" };
  }

  if (input.checkIn) booking.checkIn = input.checkIn;
  if (input.checkOut) booking.checkOut = input.checkOut;
  if (input.guests !== undefined) booking.guests = input.guests;
  booking.updatedAt = new Date().toISOString().split("T")[0]!;

  // Recalculate price for new dates
  const listing = store.getListing(booking.listingId);
  if (listing && (input.checkIn || input.checkOut)) {
    const quote = store.getPriceQuote(
      booking.listingId,
      booking.checkIn,
      booking.checkOut,
    );
    if (quote) {
      booking.totalPrice = quote.total;
      booking.priceBreakdown = {
        nightCount: quote.nightCount,
        nightlyRate: quote.nightlyRate,
        nightsTotal: quote.nightsTotal,
        cleaningFee: quote.cleaningFee,
        serviceFee: quote.serviceFee,
        taxes: quote.taxes,
        total: quote.total,
      };
    }
  }

  return booking;
}

export function listMyBookings(userId: string, role: "guest" | "host", status: string) {
  let bookings = [...store.bookings.values()];

  // Filter by role
  if (role === "guest") {
    bookings = bookings.filter((b) => b.guestId === userId);
  } else {
    bookings = bookings.filter((b) => b.hostId === userId);
  }

  // Filter by status category
  const now = new Date();
  switch (status) {
    case "upcoming":
      bookings = bookings.filter(
        (b) => b.status !== "cancelled" && new Date(b.checkIn) > now,
      );
      break;
    case "past":
      bookings = bookings.filter(
        (b) => b.status === "completed" || new Date(b.checkOut) < now,
      );
      break;
    case "cancelled":
      bookings = bookings.filter((b) => b.status === "cancelled");
      break;
  }

  bookings.sort(
    (a, b) => new Date(b.checkIn).getTime() - new Date(a.checkIn).getTime(),
  );

  return {
    userId,
    role,
    statusFilter: status,
    total: bookings.length,
    bookings,
  };
}
