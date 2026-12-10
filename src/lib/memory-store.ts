import type {
  AvatarConfig,
  CharacterDTO,
  EpisodeDTO,
  PosterThemeKey,
  RelationshipDTO,
  SceneDTO,
  SeriesDTO,
  SeriesSummaryDTO,
} from "@/types/studio";
import { BLINK_CATALOG_SPECS } from "@/services/narrative/catalog-seed";

interface MemoryStoreState {
  catalog: SeriesDTO[];
}

const globalForMemory = globalThis as unknown as {
  __blinkDramaMemoryStore?: MemoryStoreState;
};

const DEFAULT_AVATARS: AvatarConfig[] = [
  {
    skinTone: "#C68B67",
    hairStyle: "WAVY_BOB",
    hairColor: "#1E1816",
    outfitStyle: "FLANNEL",
    outfitColor: "#8C2D23",
    accentColor: "#F5C518",
    glasses: true,
    freckles: false,
    earrings: true,
  },
  {
    skinTone: "#7A4B31",
    hairStyle: "SHORT_FADE",
    hairColor: "#151312",
    outfitStyle: "VARSITY",
    outfitColor: "#1F3B4D",
    accentColor: "#E11D48",
    glasses: false,
    freckles: false,
    earrings: false,
  },
  {
    skinTone: "#ECC8AC",
    hairStyle: "LONG_STRAIGHT",
    hairColor: "#17161B",
    outfitStyle: "BLAZER",
    outfitColor: "#2C303A",
    accentColor: "#38BDF8",
    glasses: false,
    freckles: false,
    earrings: true,
  },
  {
    skinTone: "#B67D58",
    hairStyle: "MESSY_PART",
    hairColor: "#181515",
    outfitStyle: "HOODIE",
    outfitColor: "#2C4A3E",
    accentColor: "#10B981",
    glasses: false,
    freckles: false,
    earrings: false,
  },
  {
    skinTone: "#F0D1B8",
    hairStyle: "PONYTAIL",
    hairColor: "#B37A3E",
    outfitStyle: "TRACK_JACKET",
    outfitColor: "#5C2626",
    accentColor: "#F59E0B",
    glasses: false,
    freckles: true,
    earrings: false,
  },
];

const CAST_NAMES_BY_INDEX = [
  ["Nadia Okafor", "Devon Brooks", "Claire Benoit", "Samir Haddad", "Chloe MacLeod"],
  ["Elena Vance", "Marcus Bell", "Sasha Chen", "Jonah Patel", "Tessa Kowalski"],
  ["Lena Mercer", "Cole Holloway", "Hannah Park", "Owen Gallagher", "Zara Mansour"],
  ["Maya Alvarez", "Devon Brooks", "Sasha Chen", "Jonah Patel", "Tessa Kowalski"],
  ["Sasha Chen", "Tessa Kowalski", "Leo Morales", "Nadia Okafor", "Samir Haddad"],
  ["Simone Laurent", "Eliot Vance", "Priya Subramanian", "Jules Romero", "Kieran Walsh"],
  ["Claire Benoit", "Samir Haddad", "Nadia Okafor", "Leo Morales", "Chloe MacLeod"],
  ["Chloe MacLeod", "Leo Morales", "Maya Alvarez", "Jonah Patel", "Tessa Kowalski"],
  ["Talia Reyes", "Owen Gallagher", "Hannah Park", "Marcus Bell", "Zara Mansour"],
];

const EP_TITLES = [
  "Nothing Left to Lose",
  "Glass Houses",
  "All That Remains",
  "Burn the Receipts",
  "No Way Back",
  "Static on the Line",
  "Paper Alibis",
  "After the Bell",
  "Fault Lines",
  "Nothing Stays Quiet",
];

function buildEpisodeMemory(
  seriesId: string,
  epNum: number,
  genreLabel: string,
  chars: CharacterDTO[]
): EpisodeDTO {
  const a = chars[(epNum - 1) % chars.length];
  const b = chars[epNum % chars.length];
  const c = chars[(epNum + 1) % chars.length];
  const d = chars[(epNum + 2) % chars.length];
  const aFirst = a.name.split(" ")[0];
  const bFirst = b.name.split(" ")[0];
  const cFirst = c.name.split(" ")[0];
  const dFirst = d.name.split(" ")[0];

  const epId = `${seriesId}-ep${epNum}`;
  const scenes: SceneDTO[] = [
    {
      id: `${epId}-s1`,
      episodeId: epId,
      sceneOrder: 1,
      beatType: "COLD_OPEN",
      locationKey: "GROUP_CHAT",
      locationTag: "#CAMPUS-LEAKS · 8:11 AM",
      timeOfDay: "MORNING",
      cameraMotion: "ZOOM_IN",
      mood: "GROUP_CHAT_GLOW",
      stageDirection:
        "Phones light up in unison down the locker bay before first bell.",
      visualPrompt: `Moody 9:16 vertical close-up of ${aFirst} staring shocked at glowing phone screen in dim hallway.`,
      videoUrl: null,
      durationSeconds: 4.5,
      featuredCharIds: [a.id],
      lines: [
        {
          id: `${epId}-l1`,
          sceneId: `${epId}-s1`,
          lineOrder: 1,
          characterId: null,
          speakerLabel: "GROUP CHAT · #CAMPUS-LEAKS",
          text: `EP ${epNum} LEAK: Ask ${bFirst} what they tried to bury before homeroom today.`,
          emotion: "SHOCKED",
          deliveryCue: "viral ping echoing down lockers",
        },
      ],
    },
    {
      id: `${epId}-s2`,
      episodeId: epId,
      sceneOrder: 2,
      beatType: "A_PLOT",
      locationKey: "HALLWAY",
      locationTag: "EAST CORRIDOR · 9:14 AM",
      timeOfDay: "MORNING",
      cameraMotion: "HANDHELD_PUSH",
      mood: "FLUORESCENT_TENSE",
      stageDirection: `${aFirst} blocks ${bFirst}'s locker door as whispering students pass behind them.`,
      visualPrompt: `Handheld push-in confrontation between ${aFirst} and ${bFirst} under harsh hallway fluorescents.`,
      videoUrl: null,
      durationSeconds: 9.0,
      featuredCharIds: [a.id, b.id],
      lines: [
        {
          id: `${epId}-l2`,
          sceneId: `${epId}-s2`,
          lineOrder: 1,
          characterId: a.id,
          speakerLabel: a.name,
          text: `Only two people had access to that folder, ${bFirst}—and I know I didn't upload it.`,
          emotion: "ANGRY",
          deliveryCue: "refusing to blink",
        },
        {
          id: `${epId}-l3`,
          sceneId: `${epId}-s2`,
          lineOrder: 2,
          characterId: b.id,
          speakerLabel: b.name,
          text: `Keep your voice down! If administration flags my file over ${genreLabel.toLowerCase()}, I lose everything.`,
          emotion: "DEFENSIVE",
          deliveryCue: "glancing nervously down the corridor",
        },
      ],
    },
    {
      id: `${epId}-s3`,
      episodeId: epId,
      sceneOrder: 3,
      beatType: "B_PLOT",
      locationKey: "CAFETERIA",
      locationTag: "COMMONS TABLE 4 · 12:12 PM",
      timeOfDay: "MIDDAY",
      cameraMotion: "PAN_RIGHT",
      mood: "WARM_AWKWARD",
      stageDirection: `${cFirst} slides a folded envelope across the lunch table toward ${dFirst}.`,
      visualPrompt: `Warm overcast cafeteria tension shot between ${cFirst} and ${dFirst}.`,
      videoUrl: null,
      durationSeconds: 8.5,
      featuredCharIds: [c.id, d.id],
      lines: [
        {
          id: `${epId}-l4`,
          sceneId: `${epId}-s3`,
          lineOrder: 1,
          characterId: c.id,
          speakerLabel: c.name,
          text: `Funny how loyal everyone pretends to be until their own scholarship is on the line.`,
          emotion: "SMUG",
          deliveryCue: "quiet half-smile",
        },
        {
          id: `${epId}-l5`,
          sceneId: `${epId}-s3`,
          lineOrder: 2,
          characterId: d.id,
          speakerLabel: d.name,
          text: `Leave ${aFirst} out of this, ${cFirst}. We both know who actually started the thread.`,
          emotion: "TENSE",
          deliveryCue: "lowering voice sharply",
        },
      ],
    },
    {
      id: `${epId}-s4`,
      episodeId: epId,
      sceneOrder: 4,
      beatType: "A_PLOT",
      locationKey: "MEDIA_LAB",
      locationTag: "MEDIA IMMERSION LAB · 2:15 PM",
      timeOfDay: "AFTERNOON",
      cameraMotion: "ZOOM_IN",
      mood: "COLD_EXPOSURE",
      stageDirection: `Blue monitor light washes over ${aFirst} and ${bFirst} as the raw upload timestamp loads.`,
      visualPrompt: `Cool dark editing bay illuminated by monitors as ${aFirst} and ${bFirst} face the truth.`,
      videoUrl: null,
      durationSeconds: 9.0,
      featuredCharIds: [b.id, a.id],
      lines: [
        {
          id: `${epId}-l6`,
          sceneId: `${epId}-s4`,
          lineOrder: 1,
          characterId: b.id,
          speakerLabel: b.name,
          text: `You think I wanted it to go this far? Nobody at my house even knows I'm barely holding on.`,
          emotion: "VULNERABLE",
          deliveryCue: "mask cracking completely",
        },
        {
          id: `${epId}-l7`,
          sceneId: `${epId}-s4`,
          lineOrder: 2,
          characterId: a.id,
          speakerLabel: a.name,
          text: `Then stop covering for them. Hand over the backup drive before fifth period ends.`,
          emotion: "TENSE",
          deliveryCue: "steady, unforgiving",
        },
      ],
    },
    {
      id: `${epId}-s5`,
      episodeId: epId,
      sceneOrder: 5,
      beatType: "CLIFFHANGER",
      locationKey: "STAIRWELL",
      locationTag: "LOCKED EAST STAIRWELL · 5:02 PM",
      timeOfDay: "NIGHT",
      cameraMotion: "STATIC_TENSION",
      mood: "CLIFFHANGER_RED",
      stageDirection: `Red exit light floods the landing. ${cFirst} steps out of the shadows holding a glowing phone.`,
      visualPrompt: `High-contrast crimson exit-sign stairwell confrontation ending on raw cliffhanger.`,
      videoUrl: null,
      durationSeconds: 9.0,
      featuredCharIds: [c.id, a.id],
      lines: [
        {
          id: `${epId}-l8`,
          sceneId: `${epId}-s5`,
          lineOrder: 1,
          characterId: c.id,
          speakerLabel: c.name,
          text: `Too late. The principal just opened the attachment—and it has your student ID on it, ${aFirst}.`,
          emotion: "SMUG",
          deliveryCue: "cold whisper before the door clicks shut",
        },
        {
          id: `${epId}-l9`,
          sceneId: `${epId}-s5`,
          lineOrder: 2,
          characterId: a.id,
          speakerLabel: a.name,
          text: `Wait... how did you get my password?!`,
          emotion: "SHOCKED",
          deliveryCue: "smash cut to black",
        },
      ],
    },
  ];

  return {
    id: epId,
    seriesId,
    episodeNumber: epNum,
    title: EP_TITLES[(epNum - 1) % EP_TITLES.length],
    logline: `${aFirst} and ${bFirst} collide over ${genreLabel.toLowerCase()} as ${cFirst} springs a trap with permanent fallout.`,
    aPlotTitle: `${genreLabel}: The Breaking Point`,
    aPlotSummary: `${aFirst} discovers ${bFirst}'s secret right before ${cFirst} weaponizes it against the whole group.`,
    aPlotTheme: genreLabel,
    bPlotTitle: "After-Hours Fallout",
    bPlotSummary: `${cFirst} and ${dFirst} split loyalties when the scandal spills into the commons.`,
    coldOpenHook: scenes[0].lines[0].text,
    cliffhanger: `${cFirst} frames ${aFirst}'s student login right as the principal opens the leak.`,
    nextEpisodeTease: `Episode ${epNum + 1}: ${aFirst} faces administration while ${bFirst} decides whether to confess or run.`,
    durationSeconds: 40,
    status: "READY",
    scenes,
    consequences: [
      {
        id: `${epId}-con1`,
        episodeId: epId,
        relationshipId: `${seriesId}-r1`,
        fromCharName: a.name,
        toCharName: b.name,
        trustDelta: epNum % 3 === 0 ? 25 : -35,
        previousStatus: "ALLIES",
        newStatus: epNum % 3 === 0 ? "COMPLICATED" : "FEUDING",
        summary: `Permanent trust fracture after Episode ${epNum}'s stairwell twist.`,
        carriedIntoEpisode: epNum + 1,
      },
    ],
  };
}

function buildInitialMemoryCatalog(): SeriesDTO[] {
  const nowIso = new Date().toISOString();
  return BLINK_CATALOG_SPECS.map((spec, idx) => {
    const sid = `mem-series-${idx + 1}`;
    const names = CAST_NAMES_BY_INDEX[idx % CAST_NAMES_BY_INDEX.length];

    const characters: CharacterDTO[] = names.map((name, cIdx) => ({
      id: `${sid}-c${cIdx + 1}`,
      seriesId: sid,
      name,
      age: 17 + (cIdx % 2),
      gradeOrRole: [
        "Grade 11 · Lead",
        "Grade 11 · Transfer",
        "Grade 12 · Honor Roll",
        "Grade 11 · AV / Indie",
        "Grade 12 · Varsity",
      ][cIdx],
      socialCircle: spec.genreLabel,
      flaw: "Keeps secrets to protect their pride until everything erupts.",
      familyPressure:
        "Carrying financial and family expectations nobody at school sees.",
      baggage: "Holding an unedited clip or receipt from last semester.",
      visualDescription: `${name}, moody teen drama character in dark layered streetwear under warm rim lighting.`,
      portraitUrl: null,
      voicePitch: [1.1, 0.9, 1.16, 0.95, 1.04][cIdx],
      voiceRate: 1.05,
      avatarConfig: DEFAULT_AVATARS[cIdx],
    }));

    const relationships: RelationshipDTO[] = [
      {
        id: `${sid}-r1`,
        seriesId: sid,
        fromCharId: characters[0].id,
        toCharId: characters[1].id,
        fromCharName: characters[0].name,
        toCharName: characters[1].name,
        status: "COMPLICATED",
        trustScore: -25,
        tensionLevel: 82,
        secretHolder: `${characters[0].name.split(" ")[0]} knows ${characters[1].name.split(" ")[0]}'s secret`,
        historyNote: "Fractured loyalty carrying permanent fallout across the season.",
      },
      {
        id: `${sid}-r2`,
        seriesId: sid,
        fromCharId: characters[1].id,
        toCharId: characters[2].id,
        fromCharName: characters[1].name,
        toCharName: characters[2].name,
        status: "FEUDING",
        trustScore: -60,
        tensionLevel: 90,
        secretHolder: `${characters[2].name.split(" ")[0]} holds leverage`,
        historyNote: "Open war over reputation and survival.",
      },
      {
        id: `${sid}-r3`,
        seriesId: sid,
        fromCharId: characters[2].id,
        toCharId: characters[3].id,
        fromCharName: characters[2].name,
        toCharName: characters[3].name,
        status: "DATING",
        trustScore: 20,
        tensionLevel: 68,
        secretHolder: null,
        historyNote: "Strained by class divide and public pressure.",
      },
    ];

    const episodes: EpisodeDTO[] = [1, 2, 3, 4, 5].map((epNum) =>
      buildEpisodeMemory(sid, epNum, spec.genreLabel, characters)
    );

    return {
      id: sid,
      title: spec.title,
      tagline: spec.tagline,
      setting: spec.setting,
      settingDetail: spec.settingDetail,
      seasonLength: 5,
      totalEpisodes: spec.totalEpisodes,
      genreLabel: spec.genreLabel,
      categories: spec.categories,
      posterTheme: spec.posterTheme,
      posterUrl: null,
      badgeTag: spec.badgeTag,
      likesCount: spec.likesCount,
      themes: spec.themes,
      createdAt: nowIso,
      updatedAt: nowIso,
      characters,
      relationships,
      episodes,
    };
  });
}

function getStore(): MemoryStoreState {
  if (!globalForMemory.__blinkDramaMemoryStore) {
    globalForMemory.__blinkDramaMemoryStore = {
      catalog: buildInitialMemoryCatalog(),
    };
  }
  return globalForMemory.__blinkDramaMemoryStore;
}

export const memoryStore = {
  getAllFullSeries(): SeriesDTO[] {
    return getStore().catalog;
  },

  getAllSeriesSummaries(): SeriesSummaryDTO[] {
    return getStore().catalog.map((s) => ({
      id: s.id,
      title: s.title,
      tagline: s.tagline,
      setting: s.setting,
      settingDetail: s.settingDetail,
      seasonLength: s.seasonLength,
      totalEpisodes: s.totalEpisodes,
      genreLabel: s.genreLabel,
      categories: s.categories,
      posterTheme: s.posterTheme,
      posterUrl: s.posterUrl,
      badgeTag: s.badgeTag,
      likesCount: s.likesCount,
      themes: s.themes,
      characterCount: s.characters.length,
      episodeCount: s.episodes.length,
      updatedAt: s.updatedAt,
    }));
  },

  getSeriesById(id: string): SeriesDTO | null {
    return getStore().catalog.find((s) => s.id === id) ?? null;
  },

  addSeries(series: SeriesDTO): SeriesDTO {
    getStore().catalog.unshift(series);
    return series;
  },

  createProceduralSeries(input: {
    title?: string;
    premise?: string;
    setting?: string;
    themes?: string[];
    posterTheme?: PosterThemeKey;
    totalEpisodes?: number;
  }): SeriesDTO {
    const nowIso = new Date().toISOString();
    const sid = `mem-gen-${Date.now().toString(36)}`;
    const themes =
      input.themes && input.themes.length > 0
        ? input.themes
        : ["Rumors & Viral Leaks", "Class Divide", "Loyalty & Betrayal"];
    const genreLabel = themes[0].split("&")[0].trim() || "Campus Scandal";
    const title =
      input.title?.trim() ||
      (input.premise?.trim().slice(0, 42) || "Caught After Fourth Period");

    const names = ["Maya Alvarez", "Devon Brooks", "Sasha Chen", "Jonah Patel", "Tessa Kowalski"];
    const characters: CharacterDTO[] = names.map((name, cIdx) => ({
      id: `${sid}-c${cIdx + 1}`,
      seriesId: sid,
      name,
      age: 17,
      gradeOrRole: "Lead Cast",
      socialCircle: genreLabel,
      flaw: "Keeps secrets until cornered.",
      familyPressure: "High stakes at home.",
      baggage: "Connected to the opening leak.",
      visualDescription: `${name}, cinematic realistic teen drama lead.`,
      portraitUrl: null,
      voicePitch: [1.1, 0.9, 1.15, 0.94, 1.03][cIdx],
      voiceRate: 1.05,
      avatarConfig: DEFAULT_AVATARS[cIdx],
    }));

    const episodes = [1, 2, 3, 4, 5].map((n) =>
      buildEpisodeMemory(sid, n, genreLabel, characters)
    );

    const created: SeriesDTO = {
      id: sid,
      title,
      tagline:
        input.premise?.trim() ||
        `Serialized vertical drama exploring ${themes.join(", ")}.`,
      setting: input.setting || "Public High School",
      settingDetail: `${input.setting || "Public High School"} · BlinkDrama Original`,
      seasonLength: 5,
      totalEpisodes: input.totalEpisodes ?? 25,
      genreLabel,
      categories: ["Popular", "New", "Scandals", "School & Campus"],
      posterTheme: input.posterTheme ?? "group_chat",
      posterUrl: null,
      badgeTag: "NEW",
      likesCount: 1640,
      themes,
      createdAt: nowIso,
      updatedAt: nowIso,
      characters,
      relationships: [],
      episodes,
    };

    getStore().catalog.unshift(created);
    return created;
  },

  unlockEpisode(seriesId: string, targetEpNum: number): SeriesDTO | null {
    const series = getStore().catalog.find((s) => s.id === seriesId);
    if (!series) return null;

    let highest =
      series.episodes.length > 0
        ? series.episodes[series.episodes.length - 1].episodeNumber
        : 0;
    const cap = Math.min(Math.max(1, targetEpNum), highest + 5);
    while (highest < cap) {
      highest++;
      series.episodes.push(
        buildEpisodeMemory(series.id, highest, series.genreLabel, series.characters)
      );
    }
    series.seasonLength = Math.max(series.seasonLength, highest);
    return series;
  },

  deleteSeries(id: string): boolean {
    const store = getStore();
    const before = store.catalog.length;
    store.catalog = store.catalog.filter((s) => s.id !== id);
    return store.catalog.length < before;
  },

  updateSceneMedia(
    sceneId: string,
    patch: { videoUrl?: string | null; audioUrl?: string | null }
  ): SceneDTO | null {
    for (const s of getStore().catalog) {
      for (const ep of s.episodes) {
        const sc = ep.scenes.find((item) => item.id === sceneId);
        if (sc) {
          if (patch.videoUrl !== undefined) sc.videoUrl = patch.videoUrl;
          if (patch.audioUrl !== undefined) sc.audioUrl = patch.audioUrl;
          return sc;
        }
      }
    }
    return null;
  },

  updateEpisode(episodeId: string, updated: EpisodeDTO): EpisodeDTO | null {
    for (const s of getStore().catalog) {
      const idx = s.episodes.findIndex((e) => e.id === episodeId);
      if (idx >= 0) {
        s.episodes[idx] = updated;
        return s.episodes[idx];
      }
    }
    return null;
  },

  reset(): SeriesDTO[] {
    globalForMemory.__blinkDramaMemoryStore = {
      catalog: buildInitialMemoryCatalog(),
    };
    return globalForMemory.__blinkDramaMemoryStore.catalog;
  },
};
