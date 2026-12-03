# Contributing

Use Node.js 24, run `npm ci`, and start with `npm run dev`. Read [AGENTS.md](AGENTS.md) for project conventions.

Include tests for changed provider parsing, shared playback behavior, and navigation where appropriate. If you change catalog behavior, include a live probe and update the compatibility report. Keep upstream outages outside the regular CI pass criteria and use the manual live workflow to detect them.

Use descriptive commits. Open a pull request with the behavior change and locally verified commands.
