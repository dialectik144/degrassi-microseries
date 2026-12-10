# VibeDrama

An original mobile-first vertical micro-drama streaming app and built-in Showrunner Studio—combining bingeable 60-second serialized dramas with a Cast & Relationship Tension Web, Scene Script Editor, per-scene MP4 clip uploads, multi-layer illustrated 9:16 cinematography (`CinematicArtCanvas`), and a \$0 Free Tier Google Gen AI pipeline (`@google/genai`).

## Features
- **Original VibeDrama Hybrid App (`src/components/vibedrama/`):** Midnight slate (`#07070B`), coral-rose (`#FF3B6B`), and electric violet (`#8B5CF6`) 5-tab mobile experience (`Discover`, `Watch`, `Studio`, `Library`, `Pass`) with a Featured Premiere spotlight banner, 2-column cinematic show cards, and a built-in Showrunner Studio.
- **9 Seeded Original Series (45 Playable Episodes):** Stored in PostgreSQL via Prisma (`DATABASE_URL`), with an automatic built-in in-memory 9-series fallback store if `DATABASE_URL` is missing or unreachable so Vercel serverless deployments never crash.
- **Full-Screen `9:16` Vertical Watch Player (`VibeShortsPlayer`):** Rich multi-layer illustrated `9:16` drama scenes (`CinematicArtCanvas` with expressive characters, school hallways/lockers/bedrooms, lighting, and smooth Ken Burns zoom/pan) synced with karaoke captions and **Free Tier `gemini-2.5-flash-preview-tts`** multi-speaker voice acting (`Zephyr`, `Puck`, `Kore`, `Fenrir`), or custom uploaded MP4 clips (with automatic TTS mute whenever an MP4 video plays).
- **Built-in Showrunner Studio (`VibeStudioPanel`):**
  - **Script & MP4 Clips:** Per-scene **"Upload MP4 Clip"** (`/api/scenes/[id]/upload-clip`), on-demand **Gemini TTS** (`/api/scenes/tts`), illustrated set picker (`Hallway`, `Bedroom`, `Media Lab`, `Stairwell`), and inline dialogue editor (`PATCH /api/episodes/[id]`).
  - **Cast & Tension Web:** Ensemble Cast Bible with assigned Gemini TTS voices and interactive Relationship & Trust Score sliders.
  - **New Show Creator (\$0 Free Tier):** `gemini-2.5-flash` structured JSON scripts + `gemini-2.5-flash-preview-tts` multi-speaker WAV voice acting + illustrated `9:16` scenes, with optional Paid Video mode (`fullAiVideoMode: true`).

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
