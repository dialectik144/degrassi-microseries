import { NextResponse } from "next/server";
import { getPrismaClient, hasDatabaseUrl } from "@/lib/prisma";
import {
  AI_MODELS,
  hasGeminiApiKey,
  runUnifiedSeriesPipeline,
} from "@/services/aiPipeline";
import type { PosterThemeKey } from "@/types/studio";

/**
 * Safe server-side capability check — NEVER exposes GEMINI_API_KEY or DATABASE_URL to the browser.
 */
export async function GET() {
  return NextResponse.json({
    hasGeminiKey: hasGeminiApiKey(),
    hasDatabase: hasDatabaseUrl(),
    models: AI_MODELS,
    fallbackEngine: "CinematicArtCanvas + Procedural Degrassi Engine ($0)",
  });
}

/**
 * Unified 4-step AI series generation endpoint:
 * 1. Gemini 2.5 Flash structured JSON script
 * 2. Imagen 3 dramatic 2:3 cover poster
 * 3. Imagen 3 consistent 9:16 character portraits
 * 4. Gemini Omni 1.2 Flash (`gemini-omni-1.2-flash`) 9:16 vertical scene videos
 *    via the `@google/genai` Interactions API with native synchronized speech & SFX.
 * Automatically falls back to $0 procedural rendering and in-memory persistence if keys/DB are absent.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const premise =
      typeof body.premise === "string" && body.premise.trim()
        ? body.premise.trim()
        : typeof body.title === "string" && body.title.trim()
          ? `A high-stakes realistic teen drama titled "${body.title.trim()}" about secrets, betrayal, and class divide.`
          : "An anonymous group chat leaks a scholarship student's family secret right before prom night.";

    const fullAiVideoMode =
      body.fullAiVideoMode !== undefined
        ? Boolean(body.fullAiVideoMode)
        : body.generateVideos !== false;

    const { series, report } = await runUnifiedSeriesPipeline(
      getPrismaClient(),
      {
        premise,
        title: typeof body.title === "string" ? body.title : undefined,
        setting:
          typeof body.setting === "string" ? body.setting : "Public High School",
        themes: Array.isArray(body.themes) ? body.themes : undefined,
        posterTheme: body.posterTheme as PosterThemeKey | undefined,
        episodeCount:
          typeof body.episodeCount === "number" ? body.episodeCount : 3,
        totalEpisodes:
          typeof body.totalEpisodes === "number" ? body.totalEpisodes : 25,
        generateVideos: fullAiVideoMode,
        maxVideoScenes:
          typeof body.maxVideoScenes === "number" ? body.maxVideoScenes : 4,
      }
    );

    return NextResponse.json({ series, pipelineReport: report }, { status: 201 });
  } catch (error) {
    console.error("POST /api/generate-series failed:", error);
    return NextResponse.json(
      { error: "Failed to generate series" },
      { status: 500 }
    );
  }
}
