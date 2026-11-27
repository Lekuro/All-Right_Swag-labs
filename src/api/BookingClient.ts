import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { env } from '../config';
import { ENDPOINTS, type Booking } from '../data/booker';

export interface Credentials {
  username: string;
  password: string;
}

const ADMIN: Credentials = { username: env.booker.username, password: env.booker.password };

/** Thin wrapper over restful-booker. Returns raw responses so tests assert status codes themselves. */
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  auth(credentials: Credentials = ADMIN): Promise<APIResponse> {
    return this.request.post(ENDPOINTS.auth, { data: credentials });
  }

  async token(credentials: Credentials = ADMIN): Promise<string> {
    const body = await (await this.auth(credentials)).json();
    if (!body.token) throw new Error(`Auth failed: ${JSON.stringify(body)}`);
    return body.token;
  }

  create(booking: Partial<Booking>): Promise<APIResponse> {
    return this.request.post(ENDPOINTS.booking, { data: booking });
  }

  get(id: number): Promise<APIResponse> {
    return this.request.get(ENDPOINTS.bookingById(id));
  }

  findIds(filter: Pick<Booking, 'firstname' | 'lastname'>): Promise<APIResponse> {
    return this.request.get(ENDPOINTS.booking, { params: filter });
  }

  update(id: number, booking: Booking, token?: string): Promise<APIResponse> {
    return this.request.put(ENDPOINTS.bookingById(id), { data: booking, headers: authHeader(token) });
  }

  delete(id: number, token?: string): Promise<APIResponse> {
    return this.request.delete(ENDPOINTS.bookingById(id), { headers: authHeader(token) });
  }
}

const authHeader = (token?: string): Record<string, string> => (token ? { Cookie: `token=${token}` } : {});
