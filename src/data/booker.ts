import { randomUUID } from 'node:crypto';
import { isoDateFromToday } from '../utils/dates';

export const ENDPOINTS = {
  auth: '/auth',
  booking: '/booking',
  bookingById: (id: number) => `/booking/${id}`,
} as const;

export const HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
} as const;

export const AUTH_ERROR_REASON = 'Bad credentials';
export const INVALID_TOKEN = 'invalid-token';
export const WRONG_PASSWORD = 'wrong-password';
export const NON_EXISTENT_BOOKING_ID = Number.MAX_SAFE_INTEGER;

export interface BookingDates {
  checkin: string; // YYYY-MM-DD
  checkout: string;
}

export interface Booking {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: BookingDates;
  additionalneeds?: string;
}

const STAY = { startsInDays: 30, nights: 4 } as const;
const RESCHEDULE_BY_DAYS = 10;

/** Future stay relative to today, so test data never expires. */
export function stayDates(startsInDays: number = STAY.startsInDays, nights: number = STAY.nights): BookingDates {
  return { checkin: isoDateFromToday(startsInDays), checkout: isoDateFromToday(startsInDays + nights) };
}

/** Unique booking: the demo API is public and shared, so names must never collide. */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: 'QA',
    lastname: `Auto-${randomUUID().slice(0, 8)}`,
    totalprice: 150,
    depositpaid: true,
    bookingdates: stayDates(),
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

/** A full update that changes every field of the given booking. */
export function buildUpdate(original: Booking): Booking {
  return {
    ...original,
    firstname: `${original.firstname}-updated`,
    totalprice: original.totalprice * 2,
    depositpaid: !original.depositpaid,
    bookingdates: stayDates(STAY.startsInDays + RESCHEDULE_BY_DAYS),
    additionalneeds: 'Late checkout',
  };
}
