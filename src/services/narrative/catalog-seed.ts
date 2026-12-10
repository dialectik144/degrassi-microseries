import type { PrismaClient } from "@prisma/client";
import type { PosterThemeKey } from "@/types/studio";
import { seedLakehurstTransfer } from "./lakehurst-seed";
import {
  appendNextEpisodeForSeries,
  createGeneratedSeries,
} from "./generator";

interface CatalogSeriesSpec {
  title: string;
  tagline: string;
  setting: string;
  settingDetail: string;
  totalEpisodes: number;
  genreLabel: string;
  categories: string[];
  posterTheme: PosterThemeKey;
  badgeTag: string | null;
  likesCount: number;
  themes: string[];
}

export const BLINK_CATALOG_SPECS: CatalogSeriesSpec[] = [
  {
    title: "The Group Chat That Ruined Us",
    tagline:
      "One leaked screenshot in a senior group chat fractures five lifelong friends—and exposes who has been trading secrets for clout.",
    setting: "Public High School",
    settingDetail: "Broadview Secondary — East Toronto",
    totalEpisodes: 28,
    genreLabel: "Campus Scandal",
    categories: ["Popular", "Hot", "Scandals", "School & Campus"],
    posterTheme: "group_chat",
    badgeTag: "HOT",
    likesCount: 48600,
    themes: ["Rumors & Viral Leaks", "Loyalty & Betrayal", "Class Divide"],
  },
  {
    title: "Scholarship Lie: Exposed at Prom",
    tagline:
      "When a working-class scholarship student's forged residency address leaks on prom night, the wealthiest clique closes ranks.",
    setting: "Charter STEM Prep",
    settingDetail: "Bayside Academy — Waterfront",
    totalEpisodes: 32,
    genreLabel: "Class Divide",
    categories: ["Popular", "Hot", "School & Campus", "Exclusive"],
    posterTheme: "scholarship_prom",
    badgeTag: "EXCLUSIVE",
    likesCount: 62100,
    themes: ["Class Divide", "Academic Pressure", "Family Secrets"],
  },
  {
    title: "My Stepbrother's Double Life",
    tagline:
      "After her mom remarries into a quiet suburban house, Lena discovers her honor-roll stepbrother is running a dangerous midnight hustle.",
    setting: "Community College",
    settingDetail: "Metro North Commuter Campus",
    totalEpisodes: 25,
    genreLabel: "Family Fallout",
    categories: ["Popular", "New", "Family Secrets"],
    posterTheme: "stepbrother_secret",
    badgeTag: "NEW",
    likesCount: 39400,
    themes: ["Family Secrets", "Loyalty & Betrayal", "Substance Pressure"],
  },
  {
    title: "Lakehurst Transfer",
    tagline:
      "When Lakehurst Secondary shuts down and merges into East End High, forged clearance files, stolen drives, and old loyalties explode.",
    setting: "Public High School",
    settingDetail: "Degrassi East Composite — Merger Semester",
    totalEpisodes: 24,
    genreLabel: "Betrayal",
    categories: ["Popular", "School & Campus", "Scandals"],
    posterTheme: "lakehurst_transfer",
    badgeTag: "HOT",
    likesCount: 51900,
    themes: ["Class Divide", "Academic Pressure", "Loyalty & Betrayal"],
  },
  {
    title: "Pills Before Midterms",
    tagline:
      "A straight-A perfectionist hides a stimulant spiral to keep her early-admission scholarship—until her closest rival catches her in the stairwell.",
    setting: "Charter STEM Prep",
    settingDetail: "St. Jude Accelerated Collegiate",
    totalEpisodes: 26,
    genreLabel: "Substance Spiral",
    categories: ["Popular", "Hot", "School & Campus"],
    posterTheme: "midterm_pills",
    badgeTag: null,
    likesCount: 33800,
    themes: ["Substance Pressure", "Academic Pressure", "Mental Health & Burnout"],
  },
  {
    title: "Two Lines Before Graduation",
    tagline:
      "Six weeks from valedictorian speeches and conservatory auditions, a positive test forces two estranged exes into the hardest truth of their lives.",
    setting: "Performing Arts Academy",
    settingDetail: "Harbourfront Arts Conservatory",
    totalEpisodes: 30,
    genreLabel: "Family Crisis",
    categories: ["Popular", "New", "Family Secrets", "Exclusive"],
    posterTheme: "two_lines",
    badgeTag: "EXCLUSIVE",
    likesCount: 57200,
    themes: ["Family Secrets", "Mental Health & Burnout", "Identity & Belonging"],
  },
  {
    title: "Blackmailed by the Valedictorian",
    tagline:
      "The school's golden-child valedictorian stole an exam key—and now holds an incriminating video over the only student who can prove it.",
    setting: "Charter STEM Prep",
    settingDetail: "Northgate Honors Prep",
    totalEpisodes: 22,
    genreLabel: "Academic Blackmail",
    categories: ["Popular", "Scandals", "School & Campus"],
    posterTheme: "valedictorian_blackmail",
    badgeTag: null,
    likesCount: 29500,
    themes: ["Academic Pressure", "Rumors & Viral Leaks", "Loyalty & Betrayal"],
  },
  {
    title: "When the Varsity Captain Broke",
    tagline:
      "Behind championship banners and a picture-perfect couple, hidden bruises and a teammate's silence push everyone past the breaking point.",
    setting: "Public High School",
    settingDetail: "Westside Athletics Composite",
    totalEpisodes: 29,
    genreLabel: "Toxic Love",
    categories: ["Popular", "Hot", "Exclusive"],
    posterTheme: "varsity_broke",
    badgeTag: "HOT",
    likesCount: 44700,
    themes: ["Mental Health & Burnout", "Loyalty & Betrayal", "Identity & Belonging"],
  },
  {
    title: "Evicted by Friday, Prom on Saturday",
    tagline:
      "After her family loses their apartment overnight, Maya hides her eviction notice from her rich boyfriend while scrambling to survive senior week.",
    setting: "Community College",
    settingDetail: "East Harbour Senior Collegiate",
    totalEpisodes: 35,
    genreLabel: "Fall From Grace",
    categories: ["Popular", "New", "Family Secrets"],
    posterTheme: "evicted_prom",
    badgeTag: "NEW",
    likesCount: 41300,
    themes: ["Class Divide", "Family Secrets", "Identity & Belonging"],
  },
];

export async function seedBlinkDramaCatalog(
  prisma: PrismaClient,
  forceReset = false
) {
  if (forceReset) {
    await prisma.series.deleteMany();
  }

  for (const spec of BLINK_CATALOG_SPECS) {
    const existing = await prisma.series.findFirst({
      where: { title: spec.title },
      include: { _count: { select: { episodes: true } } },
    });

    if (spec.title === "Lakehurst Transfer") {
      const id = await seedLakehurstTransfer(prisma, false);
      // Ensure Lakehurst has 5 playable episodes and BlinkDrama catalog metadata
      const lakehurst = await prisma.series.findUnique({
        where: { id },
        include: { _count: { select: { episodes: true } } },
      });
      await prisma.series.update({
        where: { id },
        data: {
          totalEpisodes: spec.totalEpisodes,
          genreLabel: spec.genreLabel,
          categoriesJson: JSON.stringify(spec.categories),
          posterTheme: spec.posterTheme,
          badgeTag: spec.badgeTag,
          likesCount: spec.likesCount,
        },
      });
      const currentEps = lakehurst?._count.episodes ?? 0;
      for (let e = currentEps; e < 5; e++) {
        await appendNextEpisodeForSeries(prisma, id);
      }
      continue;
    }

    if (existing) {
      // Backfill catalog metadata if missing
      await prisma.series.update({
        where: { id: existing.id },
        data: {
          totalEpisodes: spec.totalEpisodes,
          genreLabel: spec.genreLabel,
          categoriesJson: JSON.stringify(spec.categories),
          posterTheme: spec.posterTheme,
          badgeTag: spec.badgeTag,
          likesCount: spec.likesCount,
        },
      });
      continue;
    }

    const createdId = await createGeneratedSeries(prisma, {
      title: spec.title,
      setting: spec.setting,
      seasonLength: 5,
      themes: spec.themes,
    });

    await prisma.series.update({
      where: { id: createdId },
      data: {
        tagline: spec.tagline,
        settingDetail: spec.settingDetail,
        totalEpisodes: spec.totalEpisodes,
        genreLabel: spec.genreLabel,
        categoriesJson: JSON.stringify(spec.categories),
        posterTheme: spec.posterTheme,
        badgeTag: spec.badgeTag,
        likesCount: spec.likesCount,
      },
    });
  }
}
