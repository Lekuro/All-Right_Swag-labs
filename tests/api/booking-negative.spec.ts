import { test, expect } from '@playwright/test';
import { knownBug } from '../../src/knownBug';
import { BookingClient, newBooking } from '../../src/api/BookingClient';

test.describe('Booking API — negative', () => {
  let api: BookingClient;
  let token: string;
  let id: number;

  test.beforeEach(async ({ request }) => {
    api = new BookingClient(request);
    token = await api.token();
    id = (await (await api.create(newBooking())).json()).bookingid;
  });

  test.afterEach(async () => {
    if (id) await api.delete(id, token);
  });

  test('update without a token is forbidden and changes nothing', async () => {
    const before = await (await api.get(id)).json();

    const res = await api.update(id, { ...before, firstname: 'Hacker' });
    expect(res.status()).toBe(403);

    expect(await (await api.get(id)).json()).toEqual(before);
  });

  test('update and delete with an invalid token are forbidden', async () => {
    const before = await (await api.get(id)).json();

    expect((await api.update(id, { ...before, firstname: 'Hacker' }, 'not-a-real-token')).status()).toBe(403);
    expect((await api.delete(id, 'not-a-real-token')).status()).toBe(403);

    const after = await api.get(id);
    expect(after.status()).toBe(200);
    expect(await after.json()).toEqual(before);
  });

  test('wrong credentials do not return a token', async () => {
    const res = await api.auth({ username: 'admin', password: 'wrong-password' });
    const body = await res.json();

    expect(body).not.toHaveProperty('token');
    expect(body.reason).toBe('Bad credentials');
  });

  test('getting a non-existent booking returns 404', async () => {
    expect((await api.get(999_999_999)).status()).toBe(404);
  });
});

// Known bugs — tests assert the CORRECT contract and are marked knownBug().
// If the API gets fixed, Playwright reports "expected to fail but passed".
test.describe('Booking API — known bugs', () => {
  test('BUG-API-01: wrong credentials must return 401, not 200', async ({ request }) => {
    knownBug('BUG-API-01', '/auth returns 200 OK with {"reason":"Bad credentials"}');
    const res = await new BookingClient(request).auth({ username: 'admin', password: 'wrong-password' });
    expect(res.status()).toBe(401);
  });

  test('BUG-API-02: creating a booking with missing required fields must return 400, not 500', async ({ request }) => {
    knownBug('BUG-API-02', 'server answers 500 Internal Server Error');
    const res = await new BookingClient(request).create({ firstname: 'OnlyName' });
    expect(res.status()).toBe(400);
  });

  test('BUG-API-03: checkout before checkin must be rejected', async ({ request }) => {
    knownBug('BUG-API-03', 'booking with checkout < checkin is created (200)');
    const api = new BookingClient(request);
    const res = await api.create(newBooking({ bookingdates: { checkin: '2027-05-10', checkout: '2027-05-01' } }));
    if (res.ok()) {
      // clean up the invalid booking that should never have been created
      await api.delete((await res.json()).bookingid, await api.token());
    }
    expect(res.status()).toBe(400);
  });
});
