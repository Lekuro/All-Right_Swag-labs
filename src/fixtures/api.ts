import { test as base, expect } from './base';
import { BookingClient } from '../api/BookingClient';
import { buildBooking, type Booking } from '../data/booker';
import { env } from '../config';

type ApiFixtures = {
  api: BookingClient;
  /** Booking ids added here are deleted after the test, even if it fails midway. */
  cleanup: Set<number>;
  /** A fresh booking created for this test and deleted afterwards. */
  booking: { id: number; data: Booking };
};

type WorkerFixtures = {
  /** Admin token, fetched once per worker. */
  token: string;
};

export const test = base.extend<ApiFixtures, WorkerFixtures>({
  token: [
    async ({ playwright }, use) => {
      const request = await playwright.request.newContext({ baseURL: env.apiBaseUrl });
      await use(await new BookingClient(request).token());
      await request.dispose();
    },
    { scope: 'worker' },
  ],

  api: async ({ request }, use) => use(new BookingClient(request)),

  cleanup: async ({ api, token }, use) => {
    const ids = new Set<number>();
    await use(ids);
    await Promise.all([...ids].map((id) => api.delete(id, token)));
  },

  booking: async ({ api, cleanup }, use) => {
    const data = buildBooking();
    const response = await api.create(data);
    expect(response.ok(), 'precondition: create booking').toBeTruthy();
    const { bookingid } = await response.json();
    cleanup.add(bookingid);
    await use({ id: bookingid, data });
  },
});

export { expect, knownBug } from './base';
