# BlinkDrama (DegrassiGen)

A mobile-first vertical micro-drama streaming application inspired by BlinkDrama, powered by a *Degrassi: The Next Generation* serialized drama engine, procedural chiaroscuro cinematography (`CinematicArtCanvas`), and a unified Google Gen AI pipeline (`@google/genai`).

## Features
- **BlinkDrama Mobile Streaming UI:** Obsidian black (`#0A0A0A`) & gold (`#F5C518`) 5-tab mobile app (`Shorts`, `Home`, `Rewards`, `My List`, `Profile`) with a 3-column `2:3` poster catalog, horizontal category filter pills, and instant search.
- **9 Seeded Original Series (45 Playable Episodes):** Pre-seeded in local SQLite via Prisma with real-life teen/campus drama DNA (*The Group Chat That Ruined Us*, *Scholarship Lie: Exposed at Prom*, *My Stepbrother's Double Life*, *Lakehurst Transfer*, *Pills Before Midterms*, *Two Lines Before Graduation*, *Blackmailed by the Valedictorian*, *When the Varsity Captain Broke*, *Evicted by Friday, Prom on Saturday*).
- **Full-Screen `9:16` Vertical Shorts Player:** Animated chiaroscuro scenes (`CinematicArtCanvas`) or real Veo 3.0 MP4 clips + synced karaoke captions, floating action rail (Like, My List, Episode Drawer, Share, Web Speech Audio), Coin Unlock modal for EP 6+, and on-demand episode generation.
- **Unified Google Gen AI Pipeline (`src/services/aiPipeline.ts` & `/api/generate-series`):**
  1. `gemini-2.5-flash` structured JSON drama scripts (3 consistent cast members + 4 punchy 6s scenes per episode)
  2. `imagen-3.0-generate-002` dramatic vertical series posters
  3. `imagen-3.0-generate-002` consistent `9:16` character portraits
  4. `veo-3.0-fast-generate-001` `9:16` vertical scene videos
  - **Safe \$0 Fallback:** When `GEMINI_API_KEY` is unset or video quota is reached, automatically falls back to `CinematicArtCanvas` and the procedural Degrassi narrative engine with zero crashes.

## Quick Start
```bash
npm install
cp .env.example .env
# Optional: set GEMINI_API_KEY="your-google-ai-studio-key" in .env
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000` on desktop or mobile.
