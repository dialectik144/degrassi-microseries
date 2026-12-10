import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { seedBlinkDramaCatalog } from "@/services/narrative/catalog-seed";
import { getAllFullSeries } from "@/lib/queries";
import { memoryStore } from "@/lib/memory-store";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const forceReset = Boolean(body.forceReset);
    const db = getPrismaClient();

    if (db) {
      try {
        await seedBlinkDramaCatalog(db, forceReset);
        const catalog = await getAllFullSeries();
        return NextResponse.json({ catalog, storage: "postgresql" });
      } catch (dbErr) {
        console.warn("[POST /api/seed] Postgres unavailable, resetting memory store:", dbErr);
      }
    }

    const catalog = forceReset
      ? memoryStore.reset()
      : memoryStore.getAllFullSeries();
    return NextResponse.json({ catalog, storage: "memory_fallback" });
  } catch (error) {
    console.error("POST /api/seed failed:", error);
    return NextResponse.json(
      { error: "Failed to seed BlinkDrama catalog" },
      { status: 500 }
    );
  }
}
