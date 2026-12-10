import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { getFullSeriesById } from "@/lib/queries";
import { memoryStore } from "@/lib/memory-store";
import { appendNextEpisodeForSeries } from "@/services/narrative/generator";

/**
 * Unlocks a specific episode number (e.g., EP 6+) for a BlinkDrama series.
 * Uses PostgreSQL when DATABASE_URL is set, or falls back cleanly to memoryStore on Vercel.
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

    const db = getPrismaClient();
    if (db) {
      try {
        const existing = await db.episode.findMany({
          where: { seriesId },
          select: { episodeNumber: true },
          orderBy: { episodeNumber: "asc" },
        });

        let highest =
          existing.length > 0
            ? existing[existing.length - 1].episodeNumber
            : 0;

        const maxToGenerate = Math.min(targetEp, highest + 5);
        while (highest < maxToGenerate) {
          await appendNextEpisodeForSeries(db, seriesId);
          highest++;
        }

        const updatedSeries = await getFullSeriesById(seriesId);
        if (updatedSeries) {
          return NextResponse.json({
            series: updatedSeries,
            unlockedEpisode: highest,
          });
        }
      } catch (dbErr) {
        console.warn("[POST /episodes/unlock] Postgres fallback to memory:", dbErr);
      }
    }

    const memSeries = memoryStore.unlockEpisode(seriesId, targetEp);
    if (!memSeries) {
      return NextResponse.json({ error: "Series not found" }, { status: 404 });
    }
    return NextResponse.json({
      series: memSeries,
      unlockedEpisode: targetEp,
    });
  } catch (error) {
    console.error("POST /api/series/[id]/episodes/unlock failed:", error);
    return NextResponse.json(
      { error: "Failed to unlock episode" },
      { status: 500 }
    );
  }
}
