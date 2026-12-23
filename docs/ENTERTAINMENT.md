# AlexFlow Entertainment

- `/quizzes`: two games imported from sunmeat/ii_or_no into `public/quiz-game`. Composer and AI/human use the original catalogs and game logic, with their API calls forwarded to the existing quiz deployment. Original quiz mode switching inside its frame remains functional. Game state is isolated from AlexFlow's music library.
- `/radio`: Alex FM is embedded from its live deployment, keeping the shared broadcast, visualizers, lyrics, and the private music archive in the original project. No tracks or private server code are copied into the public repository. The frame is only loaded on user request and unmounted on navigation away.
- Existing standalone deployments are unchanged. AlexFlow pauses its own player while either section is open. The original sites are available as independent links.
- Quiz UI and radio UI remain Russian; shell navigation follows the configured AlexFlow language.
- The public quiz snapshot can be updated independently by copying the four public assets from the quiz repository and preserving its `index.html` composer link adaptation.
