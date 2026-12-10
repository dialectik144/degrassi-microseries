# BlinkDrama (DegrassiGen)

A mobile-first vertical micro-drama streaming application inspired by BlinkDrama, powered by a *Degrassi: The Next Generation* serialized drama engine, procedural chiaroscuro cinematography (`CinematicArtCanvas`), and a unified Google Gen AI pipeline (`@google/genai`).

## Features
- **BlinkDrama Mobile Streaming UI:** Obsidian black (`#0A0A0A`) & gold (`#F5C518`) 5-tab mobile app (`Shorts`, `Home`, `Rewards`, `My List`, `Profile`) with a 3-column `2:3` poster catalog, horizontal category filter pills, and instant search.
- **9 Seeded Original Series (45 Playable Episodes):** Stored in PostgreSQL via Prisma (`DATABASE_URL`), with an automatic built-in in-memory 9-series fallback store if `DATABASE_URL` is missing or unreachable so Vercel serverless deployments never crash.
- **Full-Screen `9:16` Vertical Shorts Player:** Rich multi-layer illustrated `9:16` drama scenes (`CinematicArtCanvas` with expressive characters, school hallways/lockers/bedrooms, lighting, and smooth Ken Burns zoom/pan) synced with karaoke captions and **Free Tier `gemini-2.5-flash-preview-tts`** multi-speaker voice acting (`Zephyr`, `Puck`, `Kore`, `Fenrir`), or custom uploaded MP4 clips (with automatic TTS mute whenever an MP4 video plays).
- **Episode Scene Editor & "Upload MP4 Clip" (`/api/scenes/[id]/upload-clip`):** Attach free externally generated MP4/WebM clips per scene, switch illustrated backdrops, edit dialogue, or synthesize on-demand Gemini TTS WAV audio (`/api/scenes/tts`).
- **$0 Free Tier Google Gen AI Pipeline (`src/services/aiPipeline.ts` & `/api/generate-series`):**
  1. `gemini-2.5-flash` structured JSON drama scripts (3 consistent cast members + 4 punchy scenes per episode) — **Free Tier ($0)**
  2. `gemini-2.5-flash-preview-tts` expressive multi-speaker teen drama voice acting (`Zephyr`, `Puck`, `Kore`, `Fenrir`) returning playable WAV audio per scene — **Free Tier ($0)**
  3. Multi-layer illustrated `9:16` drama scenes with Ken Burns motion (`CinematicArtCanvas`) — **$0**
  4. Optional paid opt-in (`fullAiVideoMode: true`): `imagen-3.0-generate-002` + `gemini-omni-1.2-flash` `9:16` vertical videos.
  - **Safe $0 & Serverless Fallback:** When `GEMINI_API_KEY` is unset, automatically runs the procedural Degrassi narrative engine + illustrated `CinematicArtCanvas`. On Vercel's read-only filesystem, generated audio/video assets and uploaded clips automatically encode cleanly as data URIs.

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
