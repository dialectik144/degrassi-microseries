import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { memoryStore } from "@/lib/memory-store";
import {
  generateSceneTtsWithGemini,
  hasGeminiApiKey,
  type TtsDialogueTurn,
} from "@/services/aiPipeline";

/**
 * On-demand Free Tier multi-speaker Gemini TTS (`gemini-2.5-flash-preview-tts`)
 * for any scene in any episode (returns playable WAV URL / data URI).
 */
export async function POST(request: Request) {
  try {
    if (!hasGeminiApiKey()) {
      return NextResponse.json(
        {
          audioUrl: null,
          mode: "no_key",
          message:
            "Set GEMINI_API_KEY on the server to enable Free Tier Gemini 2.5 Flash multi-speaker TTS.",
        },
        { status: 200 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const sceneId = typeof body.sceneId === "string" ? body.sceneId : "";
    const turns: TtsDialogueTurn[] = Array.isArray(body.turns)
      ? body.turns
      : [];

    if (!sceneId || turns.length === 0) {
      return NextResponse.json(
        { error: "sceneId and non-empty turns are required" },
        { status: 400 }
      );
    }

    const audioUrl = await generateSceneTtsWithGemini(
      turns,
      "scene-tts",
      sceneId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 36) || `sc-${Date.now()}`
    );

    if (!audioUrl) {
      return NextResponse.json(
        { audioUrl: null, error: "Gemini TTS returned no audio" },
        { status: 200 }
      );
    }

    // Persist on PostgreSQL if available, and always update memoryStore
    const db = getPrismaClient();
    if (db) {
      try {
        await db.scene.update({
          where: { id: sceneId },
          data: { audioUrl },
        });
      } catch {
        // Scene may live in memoryStore
      }
    }
    memoryStore.updateSceneMedia(sceneId, { audioUrl });

    return NextResponse.json({
      audioUrl,
      model: "gemini-2.5-flash-preview-tts",
    });
  } catch (error) {
    console.error("POST /api/scenes/tts failed:", error);
    return NextResponse.json(
      {
        audioUrl: null,
        error:
          error instanceof Error ? error.message : "Gemini TTS synthesis failed",
      },
      { status: 200 }
    );
  }
}
