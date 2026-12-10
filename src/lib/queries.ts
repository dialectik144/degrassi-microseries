import { getPrismaClient } from "./prisma";
import { safeJsonParse, serializeSeries } from "./serializers";
import { memoryStore } from "./memory-store";
import type { PosterThemeKey, SeriesDTO, SeriesSummaryDTO } from "@/types/studio";
import { seedBlinkDramaCatalog } from "@/services/narrative/catalog-seed";

export async function ensureDefaultSeed() {
  const db = getPrismaClient();
  if (!db) return;
  const count = await db.series.count();
  if (count < 9) {
    await seedBlinkDramaCatalog(db, false);
  }
}

export async function getAllSeriesSummaries(): Promise<SeriesSummaryDTO[]> {
  const db = getPrismaClient();
  if (!db) {
    return memoryStore.getAllSeriesSummaries();
  }

  try {
    await ensureDefaultSeed();
    const rows = await db.series.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: { characters: true, episodes: true },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      tagline: row.tagline,
      setting: row.setting,
      settingDetail: row.settingDetail,
      seasonLength: row.seasonLength,
      totalEpisodes: row.totalEpisodes ?? 25,
      genreLabel: row.genreLabel ?? "Campus Scandal",
      categories: safeJsonParse<string[]>(row.categoriesJson, ["Popular"]),
      posterTheme: (row.posterTheme ?? "group_chat") as PosterThemeKey,
      posterUrl: row.posterUrl ?? null,
      badgeTag: row.badgeTag ?? null,
      likesCount: row.likesCount ?? 14200,
      themes: safeJsonParse<string[]>(row.themesJson, []),
      characterCount: row._count.characters,
      episodeCount: row._count.episodes,
      updatedAt: row.updatedAt.toISOString(),
    }));
  } catch (err) {
    console.warn(
      "[BlinkDrama] PostgreSQL unavailable — falling back to in-memory catalog:",
      err instanceof Error ? err.message : err
    );
    return memoryStore.getAllSeriesSummaries();
  }
}

export async function getAllFullSeries(): Promise<SeriesDTO[]> {
  const db = getPrismaClient();
  if (!db) {
    return memoryStore.getAllFullSeries();
  }

  try {
    await ensureDefaultSeed();
    const rows = await db.series.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        characters: { orderBy: { createdAt: "asc" } },
        relationships: {
          include: { fromChar: true, toChar: true },
          orderBy: { updatedAt: "desc" },
        },
        episodes: {
          orderBy: { episodeNumber: "asc" },
          include: {
            consequences: true,
            scenes: {
              orderBy: { sceneOrder: "asc" },
              include: {
                lines: { orderBy: { lineOrder: "asc" } },
              },
            },
          },
        },
      },
    });

    return rows.map(serializeSeries);
  } catch (err) {
    console.warn(
      "[BlinkDrama] PostgreSQL unavailable — falling back to in-memory catalog:",
      err instanceof Error ? err.message : err
    );
    return memoryStore.getAllFullSeries();
  }
}

export async function getFullSeriesById(id: string): Promise<SeriesDTO | null> {
  const db = getPrismaClient();
  if (!db) {
    return memoryStore.getSeriesById(id);
  }

  try {
    const row = await db.series.findUnique({
      where: { id },
      include: {
        characters: { orderBy: { createdAt: "asc" } },
        relationships: {
          include: { fromChar: true, toChar: true },
          orderBy: { updatedAt: "desc" },
        },
        episodes: {
          orderBy: { episodeNumber: "asc" },
          include: {
            consequences: true,
            scenes: {
              orderBy: { sceneOrder: "asc" },
              include: {
                lines: { orderBy: { lineOrder: "asc" } },
              },
            },
          },
        },
      },
    });

    if (!row) return memoryStore.getSeriesById(id);
    return serializeSeries(row);
  } catch (err) {
    console.warn(
      "[BlinkDrama] PostgreSQL query failed — falling back to memory store:",
      err instanceof Error ? err.message : err
    );
    return memoryStore.getSeriesById(id);
  }
}
