import { NextResponse } from "next/server";
import { getPrismaClient, hasDatabaseUrl } from "@/lib/prisma";
import {
  AI_MODELS,
  GEMINI_TTS_VOICES,
  hasGeminiApiKey,
  runUnifiedSeriesPipeline,
} from "@/services/aiPipeline";
import type { PosterThemeKey } from "@/types/studio";

/**
 * Safe server-side capability check — NEVER exposes GEMINI_API_KEY or DATABASE_URL.
 */
export async function GET() {
  return NextResponse.json({
    hasGeminiKey: hasGeminiApiKey(),
    hasDatabase: hasDatabaseUrl(),
    freeTierReady: true,
    models: AI_MODELS,
    ttsVoices: GEMINI_TTS_VOICES,
    fallbackEngine:
      "Multi-Layer Illustrated 9:16 Canvas + Gemini 2.5 Flash Preview TTS ($0 Free Tier)",
  });
}

/**
 * $0 Free Tier Unified Series Pipeline:
 * 1. Gemini 2.5 Flash structured drama script (Free Tier)
 * 2. Gemini 2.5 Flash Preview TTS multi-speaker voice acting (Zephyr, Puck, Kore, Fenrir — Free Tier WAV)
 * 3. Optional Imagen 3 poster/portraits (falls back seamlessly to Illustrated 9:16 Drama Canvas)
 * 4. Optional Full AI Video Mode (`gemini-omni-1.2-flash` Interactions API — defaults OFF for $0 billing)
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

    // Default to $0 Free Tier (fullAiVideoMode = false) unless explicitly requested
    const fullAiVideoMode = Boolean(
      body.fullAiVideoMode === true || body.generateVideos === true
    );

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
        generateTts: body.generateTts !== false,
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
