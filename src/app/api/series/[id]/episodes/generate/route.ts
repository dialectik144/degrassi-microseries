import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFullSeriesById } from "@/lib/queries";
import {
  appendNextEpisodeForSeries,
  regenerateSeasonForSeries,
} from "@/services/narrative/generator";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: seriesId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const mode = body.mode === "regenerate_season" ? "regenerate_season" : "next";

    if (mode === "regenerate_season") {
      const count = body.episodeCount === 10 ? 10 : 5;
      await regenerateSeasonForSeries(prisma, seriesId, count);
    } else {
      await appendNextEpisodeForSeries(prisma, seriesId);
    }

    const updatedSeries = await getFullSeriesById(seriesId);
    return NextResponse.json({ series: updatedSeries });
  } catch (error) {
    console.error("POST /api/series/[id]/episodes/generate failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate episode(s)",
      },
      { status: 500 }
    );
  }
}
