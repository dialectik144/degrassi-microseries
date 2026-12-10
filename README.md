# BlinkDrama (DegrassiGen)

A mobile-first vertical micro-drama streaming application inspired by BlinkDrama, powered by a *Degrassi: The Next Generation* serialized drama engine, procedural chiaroscuro cinematography (`CinematicArtCanvas`), and a unified Google Gen AI pipeline (`@google/genai`).

## Features
- **BlinkDrama Mobile Streaming UI:** Obsidian black (`#0A0A0A`) & gold (`#F5C518`) 5-tab mobile app (`Shorts`, `Home`, `Rewards`, `My List`, `Profile`) with a 3-column `2:3` poster catalog, horizontal category filter pills, and instant search.
- **9 Seeded Original Series (45 Playable Episodes):** Stored in PostgreSQL via Prisma (`DATABASE_URL`), with an automatic built-in in-memory 9-series fallback store if `DATABASE_URL` is missing or unreachable so Vercel serverless deployments never crash.
- **Full-Screen `9:16` Vertical Shorts Player:** Animated chiaroscuro scenes (`CinematicArtCanvas`) or real `gemini-omni-1.2-flash` MP4 clips with native synchronized speech & sound effects (automatically muting the browser Web Speech API fallback whenever an actual MP4 is playing), synced karaoke captions, floating action rail, Coin Unlock modal for EP 6+, and on-demand episode generation.
- **Unified Google Gen AI Pipeline (`src/services/aiPipeline.ts` & `/api/generate-series`):**
  1. `gemini-2.5-flash` structured JSON drama scripts (3 consistent cast members + 4 punchy 6s scenes per episode)
  2. `imagen-3.0-generate-002` dramatic vertical series posters
  3. `imagen-3.0-generate-002` consistent `9:16` character portraits
  4. `gemini-omni-1.2-flash` `9:16` vertical scene videos via `@google/genai` Interactions API with native human dialogue & SFX
  - **Safe \$0 & Serverless Fallback:** When `GEMINI_API_KEY` is unset or video quota is reached, automatically falls back to `CinematicArtCanvas` and the procedural Degrassi narrative engine. On Vercel's read-only filesystem, generated assets automatically encode cleanly as data URIs.

## Quick Start (Local & Vercel)
```bash
npm install
cp .env.example .env
# Optional: set DATABASE_URL="postgresql://..." (Neon / Supabase / Vercel Postgres)
# Optional: set GEMINI_API_KEY="your-google-ai-studio-key"
npm run db:push    # only needed when DATABASE_URL is configured
npm run db:seed    # seeds all 9 series into PostgreSQL
npm run dev
```

For Vercel deployments, add `DATABASE_URL` (PostgreSQL) and optionally `GEMINI_API_KEY` in **Project Settings → Environment Variables**. Even before adding `DATABASE_URL`, the app boots cleanly with all 9 original series pre-loaded in memory.
