import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error The deployed gateway is native ESM.
import { createGateway } from '../server/app.mjs';

const gateway = createGateway();
afterAll(() => gateway.close());

describe('gateway boundaries', () => {
  it('rejects an arbitrary upstream query parameter', async () => {
    const response = await gateway.inject('/api/ccmixter?q=jazz&url=https%3A%2F%2Fexample.com');
    expect(response.statusCode).toBe(400);
  });
  it('rejects invalid pagination and blanks', async () => {
    const responses = await Promise.all([gateway.inject('/api/ccmixter?q=jazz&page=-1'), gateway.inject('/api/ccmixter?q=%20')]);
    expect(responses.map((response: { statusCode: number }) => response.statusCode)).toEqual([400, 400]);
  });
  it('returns 404 for unrelated paths', async () => {
    const response = await gateway.inject('/api/proxy?q=jazz');
    expect(response.statusCode).toBe(404);
  });
});
