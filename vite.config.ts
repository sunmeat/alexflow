import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import type { IncomingMessage, ServerResponse } from 'node:http';
// @ts-expect-error The gateway is shared with Node and serverless hosts as native ESM.
import { createGateway } from './server/app.mjs';

function gatewayMiddleware() {
  const gateway = createGateway();
  return async (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    if (!/^\/api\/(ccmixter|suno-catalog|open-music)\?/.test(request.url ?? '') || request.method !== 'GET') return next();
    const result = await gateway.inject({ method: 'GET', url: request.url!, remoteAddress: request.socket.remoteAddress });
    response.writeHead(result.statusCode, result.headers);
    response.end(result.body);
  };
}

export default defineConfig({
  base: process.env.ALEXFLOW_BASE_PATH ?? '/',
  server: { proxy: { '/quiz-game/api': { target: 'https://suno-nesuno.vercel.app', changeOrigin: true, rewrite: (path) => path.replace(/^\/quiz-game/, '') } } },
  preview: { proxy: { '/quiz-game/api': { target: 'https://suno-nesuno.vercel.app', changeOrigin: true, rewrite: (path) => path.replace(/^\/quiz-game/, '') } } },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          database: ['dexie', 'zod'],
          query: ['@tanstack/react-query'],
          localization: ['i18next', 'react-i18next'],
        },
      },
    },
  },
  plugins: [
    react(), tailwindcss(),
    { name: 'alexflow-gateway',
      configureServer(server) { server.middlewares.use(gatewayMiddleware()); },
      configurePreviewServer(server) { server.middlewares.use(gatewayMiddleware()); },
    },
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'AlexFlow', short_name: 'AlexFlow', description: 'All music. One flow.',
        theme_color: '#0c0c10', background_color: '#0c0c10', display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'], navigateFallbackDenylist: [/^\/api\//, /^\/quiz-game\//, /^\/__\//], cleanupOutdatedCaches: true, clientsClaim: true, globIgnores: ['**/og.png', '**/hls*.js'] },
    }),
  ],
});
