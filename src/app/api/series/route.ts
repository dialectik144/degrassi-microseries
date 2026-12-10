import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { getAllSeriesSummaries, getFullSeriesById } from "@/lib/queries";
import { memoryStore } from "@/lib/memory-store";
import { createGeneratedSeries } from "@/services/narrative/generator";
import type { PosterThemeKey } from "@/types/studio";

const POSTER_THEMES: PosterThemeKey[] = [
  "group_chat",
  "scholarship_prom",
  "stepbrother_secret",
  "lakehurst_transfer",
  "midterm_pills",
  "two_lines",
  "valedictorian_blackmail",
  "varsity_broke",
  "evicted_prom",
];

function inferGenre(themes: string[]): string {
  const first = (themes[0] || "").toLowerCase();
  if (first.includes("class")) return "Class Divide";
  if (first.includes("rumor") || first.includes("viral")) return "Campus Scandal";
  if (first.includes("substance")) return "Substance Spiral";
  if (first.includes("family")) return "Family Fallout";
  if (first.includes("academic")) return "Academic Blackmail";
  if (first.includes("mental")) return "Toxic Love";
  return "Betrayal";
}

export async function GET() {
  try {
    const series = await getAllSeriesSummaries();
    return NextResponse.json({ series });
  } catch (error) {
    console.error("GET /api/series failed:", error);
    return NextResponse.json({ series: memoryStore.getAllSeriesSummaries() });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const setting =
      typeof body.setting === "string" && body.setting.trim()
        ? body.setting.trim()
        : "Public High School";
    const seasonLength = body.seasonLength === 10 ? 10 : 5;
    const totalEpisodes =
      typeof body.totalEpisodes === "number" && body.totalEpisodes >= 10
        ? Math.min(40, Math.round(body.totalEpisodes))
        : 25;
    const themes = Array.isArray(body.themes)
      ? body.themes.filter((t: unknown): t is string => typeof t === "string")
      : ["Academic Pressure", "Class Divide", "Loyalty & Betrayal"];
    const title = typeof body.title === "string" ? body.title : undefined;
    const posterTheme: PosterThemeKey = POSTER_THEMES.includes(body.posterTheme)
      ? body.posterTheme
      : POSTER_THEMES[Math.floor(Math.random() * POSTER_THEMES.length)];

    const db = getPrismaClient();
    if (db) {
      try {
        const id = await createGeneratedSeries(db, {
          title,
          setting,
          seasonLength,
          themes,
        });

        const genreLabel =
          typeof body.genreLabel === "string" && body.genreLabel.trim()
            ? body.genreLabel.trim()
            : inferGenre(themes);

        await db.series.update({
          where: { id },
          data: {
            totalEpisodes,
            genreLabel,
            posterTheme,
            badgeTag: "NEW",
            categoriesJson: JSON.stringify([
              "Popular",
              "New",
              "School & Campus",
              "Scandals",
            ]),
            likesCount: 1200 + Math.floor(Math.random() * 8000),
          },
        });

        const created = await getFullSeriesById(id);
        return NextResponse.json({ series: created }, { status: 201 });
      } catch (dbErr) {
        console.warn("[POST /api/series] Postgres unavailable, using memory store:", dbErr);
      }
    }

    const memCreated = memoryStore.createProceduralSeries({
      title,
      setting,
      themes,
      posterTheme,
      totalEpisodes,
    });
    return NextResponse.json({ series: memCreated }, { status: 201 });
  } catch (error) {
    console.error("POST /api/series failed:", error);
    return NextResponse.json(
      { error: "Failed to generate new series" },
      { status: 500 }
    );
  }
}
