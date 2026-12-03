# Security

Report suspected vulnerabilities privately to the repository owner through GitHub's private vulnerability reporting when available. Otherwise use the contact information on the author's website.

The ccMixter gateway targets one HTTPS endpoint. It validates search and pagination, refuses redirects, limits request duration and response size, and bounds concurrency and cache entries. Fastify applies request rate limiting. Serverless deployments should also configure their platform's edge rate limit for the gateway path.

Imported library backups are schema-validated. Catalog URLs shown by the application are required to use HTTPS. React renders upstream descriptions as text. The service worker precaches application assets and excludes audio responses.

[Repository](https://github.com/sunmeat/alexflow) · [Author](https://sunmeat.dev/)
