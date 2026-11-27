import { test, expect } from '@playwright/test';
import { BookingClient, newBooking, type Booking } from '../../src/api/BookingClient';

test.describe('Booking CRUD flow', () => {
  let createdId: number | undefined;
  let cleanupToken: string | undefined;

  test.afterEach(async ({ request }) => {
    // Safety net: if the flow failed midway, don't leave garbage in the shared demo API.
    if (createdId && cleanupToken) await new BookingClient(request).delete(createdId, cleanupToken);
    createdId = undefined;
  });

  test('auth → create → update → delete → booking is gone', async ({ request }) => {
    const api = new BookingClient(request);
    const original = newBooking();

    const token = await test.step('authenticate as admin', async () => {
      const res = await api.auth();
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.token).toEqual(expect.any(String));
      expect(body.token.length).toBeGreaterThan(0);
      return body.token as string;
    });
    cleanupToken = token;

    const id = await test.step('create a booking', async () => {
      const res = await api.create(original);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.bookingid).toEqual(expect.any(Number));
      expect(body.booking).toEqual(original);
      return body.bookingid as number;
    });
    createdId = id;

    await test.step('created booking is readable and findable by name', async () => {
      const res = await api.get(id);
      expect(res.status()).toBe(200);
      expect(await res.json()).toEqual(original);

      const search = await api.listIds({ firstname: original.firstname, lastname: original.lastname });
      expect(await search.json()).toContainEqual({ bookingid: id });
    });

    const updated: Booking = {
      ...original,
      firstname: 'Updated',
      totalprice: 275,
      depositpaid: false,
      bookingdates: { checkin: '2027-04-10', checkout: '2027-04-15' },
      additionalneeds: 'Late checkout',
    };

    await test.step('update (PUT) every field', async () => {
      const res = await api.update(id, updated, token);
      expect(res.status()).toBe(200);
      expect(await res.json()).toEqual(updated);
    });

    await test.step('update is persisted', async () => {
      const res = await api.get(id);
      expect(await res.json()).toEqual(updated);
    });

    await test.step('delete the booking', async () => {
      const res = await api.delete(id, token);
      // restful-booker answers 201 Created for a delete (see BUG-API-04); accept any 2xx here
      // so the flow tests behaviour, and keep the status-code complaint in its own test.
      expect(res.ok()).toBeTruthy();
    });
    createdId = undefined;

    await test.step('booking no longer exists', async () => {
      expect((await api.get(id)).status()).toBe(404);
      const search = await api.listIds({ firstname: original.firstname, lastname: original.lastname });
      expect(await search.json()).not.toContainEqual({ bookingid: id });
    });
  });
});
