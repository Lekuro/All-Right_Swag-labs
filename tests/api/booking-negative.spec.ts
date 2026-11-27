import { test, expect, knownBug } from '../../src/fixtures/api';
import { env } from '../../src/config';
import {
  AUTH_ERROR_REASON,
  buildBooking,
  HTTP_STATUS,
  INVALID_TOKEN,
  NON_EXISTENT_BOOKING_ID,
  stayDates,
  WRONG_PASSWORD,
} from '../../src/data/booker';

const wrongCredentials = { username: env.booker.username, password: WRONG_PASSWORD };

test.describe('Booking API: access control', () => {
  for (const { title, token } of [
    { title: 'without a token', token: undefined },
    { title: 'with an invalid token', token: INVALID_TOKEN },
  ]) {
    test(`update and delete ${title} are forbidden and change nothing`, async ({ api, booking }) => {
      const changed = { ...booking.data, firstname: `${booking.data.firstname}-hacked` };

      expect((await api.update(booking.id, changed, token)).status()).toBe(HTTP_STATUS.FORBIDDEN);
      expect((await api.delete(booking.id, token)).status()).toBe(HTTP_STATUS.FORBIDDEN);

      const current = await api.get(booking.id);
      expect(current.status()).toBe(HTTP_STATUS.OK);
      expect(await current.json()).toEqual(booking.data);
    });
  }

  test('wrong credentials do not return a token', async ({ api }) => {
    const body = await (await api.auth(wrongCredentials)).json();

    expect(body).not.toHaveProperty('token');
    expect(body.reason).toBe(AUTH_ERROR_REASON);
  });

  test('a non-existent booking returns 404', async ({ api }) => {
    expect((await api.get(NON_EXISTENT_BOOKING_ID)).status()).toBe(HTTP_STATUS.NOT_FOUND);
  });
});

test.describe('Booking API: input validation', () => {
  test('wrong credentials return 401', knownBug('BUG-API-01', '/auth returns 200 OK with "Bad credentials"'), async ({ api }) => {
    expect((await api.auth(wrongCredentials)).status()).toBe(HTTP_STATUS.UNAUTHORIZED);
  });

  test(
    'a booking with missing required fields returns 400',
    knownBug('BUG-API-02', 'server answers 500 Internal Server Error'),
    async ({ api }) => {
      const { firstname } = buildBooking();
      expect((await api.create({ firstname })).status()).toBe(HTTP_STATUS.BAD_REQUEST);
    },
  );

  test(
    'a booking with checkout before checkin returns 400',
    knownBug('BUG-API-03', 'booking with checkout before checkin is created'),
    async ({ api, cleanup }) => {
      const { checkin, checkout } = stayDates();
      const response = await api.create(buildBooking({ bookingdates: { checkin: checkout, checkout: checkin } }));
      if (response.ok()) cleanup.add((await response.json()).bookingid);

      expect(response.status()).toBe(HTTP_STATUS.BAD_REQUEST);
    },
  );
});
