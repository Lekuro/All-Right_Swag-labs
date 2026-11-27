import { test, expect } from '../../src/fixtures/api';
import { buildBooking, buildUpdate, HTTP_STATUS } from '../../src/data/booker';

test('booking lifecycle: auth → create → update → delete → gone', async ({ api, cleanup }) => {
  const original = buildBooking();
  const updated = buildUpdate(original);
  const byName = { firstname: original.firstname, lastname: original.lastname };

  const token = await test.step('authenticate', async () => {
    const response = await api.auth();
    expect(response.status()).toBe(HTTP_STATUS.OK);
    const { token } = await response.json();
    expect(token).toEqual(expect.any(String));
    return token as string;
  });

  const id = await test.step('create a booking', async () => {
    const response = await api.create(original);
    expect(response.status()).toBe(HTTP_STATUS.OK);
    const body = await response.json();
    expect(body.booking).toEqual(original);
    cleanup.add(body.bookingid);
    return body.bookingid as number;
  });

  await test.step('booking can be read and found by name', async () => {
    expect(await (await api.get(id)).json()).toEqual(original);
    expect(await (await api.findIds(byName)).json()).toContainEqual({ bookingid: id });
  });

  await test.step('update every field', async () => {
    const response = await api.update(id, updated, token);
    expect(response.status()).toBe(HTTP_STATUS.OK);
    expect(await response.json()).toEqual(updated);
    expect(await (await api.get(id)).json()).toEqual(updated);
  });

  await test.step('delete the booking', async () => {
    // The API answers 201 Created here (BUG-API-04), so check for any success code.
    expect((await api.delete(id, token)).ok()).toBeTruthy();
    cleanup.delete(id);
  });

  await test.step('booking no longer exists', async () => {
    expect((await api.get(id)).status()).toBe(HTTP_STATUS.NOT_FOUND);
    expect(await (await api.findIds(byName)).json()).not.toContainEqual({ bookingid: id });
  });
});
