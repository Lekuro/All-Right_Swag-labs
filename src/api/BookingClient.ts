import { type APIRequestContext, type APIResponse } from '@playwright/test';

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

export interface CreatedBooking {
  bookingid: number;
  booking: Booking;
}

// Public demo credentials from the restful-booker docs; overridable for other environments.
export const ADMIN = {
  username: process.env.BOOKER_USER ?? 'admin',
  password: process.env.BOOKER_PASSWORD ?? 'password123',
};

/** Thin wrapper over restful-booker. Returns raw responses so tests assert status codes themselves. */
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  auth(credentials = ADMIN): Promise<APIResponse> {
    return this.request.post('/auth', { data: credentials });
  }

  async token(credentials = ADMIN): Promise<string> {
    const res = await this.auth(credentials);
    const body = await res.json();
    if (!body.token) throw new Error(`Auth failed: ${res.status()} ${JSON.stringify(body)}`);
    return body.token;
  }

  create(booking: Partial<Booking> | Record<string, unknown>): Promise<APIResponse> {
    return this.request.post('/booking', { data: booking });
  }

  get(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  listIds(filter: Record<string, string> = {}): Promise<APIResponse> {
    return this.request.get('/booking', { params: filter });
  }

  update(id: number, booking: Booking, token?: string): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { data: booking, headers: authHeader(token) });
  }

  patch(id: number, fields: Partial<Booking>, token?: string): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { data: fields, headers: authHeader(token) });
  }

  delete(id: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: authHeader(token) });
  }
}

const authHeader = (token?: string): Record<string, string> => (token ? { Cookie: `token=${token}` } : {});

/** Unique booking so parallel runs and other users of the shared demo API never collide. */
export function newBooking(overrides: Partial<Booking> = {}): Booking {
  const tag = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return {
    firstname: 'QA',
    lastname: `Auto-${tag}`,
    totalprice: 150,
    depositpaid: true,
    bookingdates: { checkin: '2027-03-01', checkout: '2027-03-05' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
