import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { queryCcMixter } from './gateway.mjs';

export function createGateway(logger = false) {
  const server = Fastify({ logger });
  server.register(rateLimit, { global: false, max: 48, timeWindow: '1 minute' });
  server.get('/api/ccmixter', { config: { rateLimit: { max: 48, timeWindow: '1 minute' } } }, async (request, reply) => {
    const result = await queryCcMixter(request.query);
    if (result.retryAfter) reply.header('retry-after', result.retryAfter);
    return reply.code(result.status).header('cache-control', 'no-store').send(result.body);
  });
  return server;
}
