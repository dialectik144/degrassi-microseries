import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { getFullSeriesById } from "@/lib/queries";
import { memoryStore } from "@/lib/memory-store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const series = await getFullSeriesById(id);
    if (!series) {
      return NextResponse.json({ error: "Series not found" }, { status: 404 });
    }
    return NextResponse.json({ series });
  } catch (error) {
    console.error("GET /api/series/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch series" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const db = getPrismaClient();

    if (db) {
      try {
        await db.series.update({
          where: { id },
          data: {
            ...(typeof body.title === "string" ? { title: body.title } : {}),
            ...(typeof body.tagline === "string"
              ? { tagline: body.tagline }
              : {}),
            ...(typeof body.settingDetail === "string"
              ? { settingDetail: body.settingDetail }
              : {}),
            ...(Array.isArray(body.themes)
              ? { themesJson: JSON.stringify(body.themes) }
              : {}),
          },
        });
      } catch (dbErr) {
        console.warn("[PATCH /api/series/[id]] Postgres unavailable:", dbErr);
      }
    }

    const updated = await getFullSeriesById(id);
    return NextResponse.json({ series: updated });
  } catch (error) {
    console.error("PATCH /api/series/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update series" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = getPrismaClient();
    if (db) {
      try {
        await db.series.delete({ where: { id } });
        return NextResponse.json({ deleted: true });
      } catch {
        // Fallback to memory store deletion
      }
    }
    memoryStore.deleteSeries(id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/series/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete series" },
      { status: 500 }
    );
  }
}
