# Deployment

## Node and Docker

Run `npm ci`, `npm run build`, and `npm start` with Node.js 24. Set `PORT` to change the HTTP listener. The server serves the SPA route fallback and the same-origin gateway. Use `docker compose up --build` for a container on port 3000. Put a managed HTTPS reverse proxy in front of a public deployment to enable service workers and protected transport.

## Vercel and Netlify

Import the GitHub repository, select Node.js 24, and use the included configuration. The build publishes `dist`. Each host has a function at `/api/ccmixter` that reuses the shared gateway. Configure host-native edge limits if exposing the endpoint publicly. Validate the resulting SPA fallback and gateway endpoint after deployment.

## GitHub Pages

The direct catalogs can run on static hosting. For a project site at `/alexflow/`, build with:

```sh
ALEXFLOW_BASE_PATH=/alexflow/ VITE_ROUTER=hash npm run build
```

Publish `dist` to Pages. Disable ccMixter in the app or supply a separately deployed, CORS-compatible gateway in `VITE_GATEWAY_URL` at build time. Pages does not run the included serverless functions.

The environment settings are documented in [`.env.example`](../.env.example). Only configure publicly permitted HTTPS instance origins. Vite settings are public build-time values.
