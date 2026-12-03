# AlexFlow development

- Use Node.js 24 and the committed npm lockfile.
- Run lint, strict typecheck, unit and gateway tests, production build, and Playwright before release.
- Preserve source attribution, stable source IDs, and metadata provenance. Keep missing attributes absent.
- Keep upstream calls in the provider registry and use the bounded gateway only for the fixed ccMixter endpoint.
- Use test fixtures exclusively in tests. Only publicly accessible and permitted audio sources belong in the runtime catalog.
- Add user-visible strings through i18next. Check keyboard interaction, reduced-motion behavior, and a small viewport when changing the interface.
