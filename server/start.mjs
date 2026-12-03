import { fileURLToPath } from 'node:url';
import staticFiles from '@fastify/static';
import { createGateway } from './app.mjs';

const server = createGateway({ serializers: { req: (req) => ({ method: req.method }) } });
await server.register(staticFiles, { root: fileURLToPath(new URL('../dist', import.meta.url)) });
server.setNotFoundHandler((request, reply) => {
  if (request.method === 'GET' && request.headers.accept?.includes('text/html') &&
      !request.url.startsWith('/api/')) return reply.sendFile('index.html', { maxAge: 0 });
  return reply.code(404).send({ error: 'Not found' });
});
await server.listen({ port: Number(process.env.PORT ?? 3000), host: '0.0.0.0' });
