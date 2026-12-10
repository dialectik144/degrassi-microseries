import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFullSeriesById } from "@/lib/queries";
import { appendNextEpisodeForSeries } from "@/services/narrative/generator";

/**
 * Unlocks a specific episode number (e.g., EP 6+) for a BlinkDrama series.
 * If the episode does not exist in SQLite yet, our Degrassi Narrative Engine
 * generates serialized episodes up to `episodeNumber` so the user can watch immediately.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: seriesId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const targetEp = Math.max(
      1,
      Math.min(40, Number(body.episodeNumber) || 6)
    );

    const existing = await prisma.episode.findMany({
      where: { seriesId },
      select: { episodeNumber: true },
      orderBy: { episodeNumber: "asc" },
    });

    let highest = existing.length > 0 ? existing[existing.length - 1].episodeNumber : 0;

    // Generate at most 5 missing episodes per unlock call for fast response
    const maxToGenerate = Math.min(targetEp, highest + 5);
    while (highest < maxToGenerate) {
      await appendNextEpisodeForSeries(prisma, seriesId);
      highest++;
    }

    const updatedSeries = await getFullSeriesById(seriesId);
    return NextResponse.json({ series: updatedSeries, unlockedEpisode: highest });
  } catch (error) {
    console.error("POST /api/series/[id]/episodes/unlock failed:", error);
    return NextResponse.json(
      { error: "Failed to unlock episode" },
      { status: 500 }
    );
  }
}
