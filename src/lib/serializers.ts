import type {
  AvatarConfig,
  BeatType,
  CameraMotion,
  CharacterDTO,
  ConsequenceLogDTO,
  DialogueLineDTO,
  EpisodeDTO,
  LineEmotion,
  LocationKey,
  RelationshipDTO,
  RelationshipStatus,
  SceneDTO,
  SceneMood,
  SeriesDTO,
  TimeOfDay,
} from "@/types/studio";

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  skinTone: "#D8A47F",
  hairStyle: "WAVY_BOB",
  hairColor: "#231F20",
  outfitStyle: "HOODIE",
  outfitColor: "#2E4057",
  accentColor: "#E03E2D",
  glasses: false,
  freckles: false,
  earrings: false,
};

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeCharacter(row: any): CharacterDTO {
  return {
    id: row.id,
    seriesId: row.seriesId,
    name: row.name,
    age: row.age ?? 17,
    gradeOrRole: row.gradeOrRole,
    socialCircle: row.socialCircle,
    flaw: row.flaw,
    familyPressure: row.familyPressure,
    baggage: row.baggage,
    visualDescription: row.visualDescription ?? "",
    portraitUrl: row.portraitUrl ?? null,
    voiceName: row.voiceName ?? "Zephyr",
    voicePitch: row.voicePitch ?? 1.0,
    voiceRate: row.voiceRate ?? 1.04,
    avatarConfig: safeJsonParse<AvatarConfig>(
      row.avatarConfigJson,
      DEFAULT_AVATAR_CONFIG
    ),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeRelationship(row: any): RelationshipDTO {
  return {
    id: row.id,
    seriesId: row.seriesId,
    fromCharId: row.fromCharId,
    toCharId: row.toCharId,
    fromCharName: row.fromChar?.name,
    toCharName: row.toChar?.name,
    status: row.status as RelationshipStatus,
    trustScore: row.trustScore,
    tensionLevel: row.tensionLevel,
    secretHolder: row.secretHolder ?? null,
    historyNote: row.historyNote,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeLine(row: any): DialogueLineDTO {
  return {
    id: row.id,
    sceneId: row.sceneId,
    lineOrder: row.lineOrder,
    characterId: row.characterId ?? null,
    speakerLabel: row.speakerLabel,
    text: row.text,
    emotion: row.emotion as LineEmotion,
    deliveryCue: row.deliveryCue,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeScene(row: any): SceneDTO {
  return {
    id: row.id,
    episodeId: row.episodeId,
    sceneOrder: row.sceneOrder,
    beatType: row.beatType as BeatType,
    locationKey: row.locationKey as LocationKey,
    locationTag: row.locationTag,
    timeOfDay: row.timeOfDay as TimeOfDay,
    cameraMotion: row.cameraMotion as CameraMotion,
    mood: row.mood as SceneMood,
    stageDirection: row.stageDirection,
    visualPrompt: row.visualPrompt ?? "",
    videoUrl: row.videoUrl ?? null,
    audioUrl: row.audioUrl ?? null,
    durationSeconds: row.durationSeconds,
    featuredCharIds: safeJsonParse<string[]>(row.featuredCharIdsJson, []),
    lines: Array.isArray(row.lines)
      ? [...row.lines]
          .sort((a, b) => a.lineOrder - b.lineOrder)
          .map(serializeLine)
      : [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeConsequence(row: any): ConsequenceLogDTO {
  return {
    id: row.id,
    episodeId: row.episodeId,
    relationshipId: row.relationshipId ?? null,
    fromCharName: row.fromCharName,
    toCharName: row.toCharName,
    trustDelta: row.trustDelta,
    previousStatus: row.previousStatus as RelationshipStatus,
    newStatus: row.newStatus as RelationshipStatus,
    summary: row.summary,
    carriedIntoEpisode: row.carriedIntoEpisode,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeEpisode(row: any): EpisodeDTO {
  return {
    id: row.id,
    seriesId: row.seriesId,
    episodeNumber: row.episodeNumber,
    title: row.title,
    logline: row.logline,
    aPlotTitle: row.aPlotTitle,
    aPlotSummary: row.aPlotSummary,
    aPlotTheme: row.aPlotTheme,
    bPlotTitle: row.bPlotTitle,
    bPlotSummary: row.bPlotSummary,
    coldOpenHook: row.coldOpenHook,
    cliffhanger: row.cliffhanger,
    nextEpisodeTease: row.nextEpisodeTease,
    durationSeconds: row.durationSeconds,
    status: row.status,
    scenes: Array.isArray(row.scenes)
      ? [...row.scenes]
          .sort((a, b) => a.sceneOrder - b.sceneOrder)
          .map(serializeScene)
      : [],
    consequences: Array.isArray(row.consequences)
      ? row.consequences.map(serializeConsequence)
      : [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeSeries(row: any): SeriesDTO {
  return {
    id: row.id,
    title: row.title,
    tagline: row.tagline,
    setting: row.setting,
    settingDetail: row.settingDetail,
    seasonLength: row.seasonLength,
    totalEpisodes: row.totalEpisodes ?? 25,
    genreLabel: row.genreLabel ?? "Campus Scandal",
    categories: safeJsonParse<string[]>(row.categoriesJson, ["Popular"]),
    posterTheme: (row.posterTheme ?? "group_chat") as SeriesDTO["posterTheme"],
    posterUrl: row.posterUrl ?? null,
    badgeTag: row.badgeTag ?? null,
    likesCount: row.likesCount ?? 14200,
    themes: safeJsonParse<string[]>(row.themesJson, []),
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : String(row.createdAt),
    updatedAt:
      row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : String(row.updatedAt),
    characters: Array.isArray(row.characters)
      ? row.characters.map(serializeCharacter)
      : [],
    relationships: Array.isArray(row.relationships)
      ? row.relationships.map(serializeRelationship)
      : [],
    episodes: Array.isArray(row.episodes)
      ? [...row.episodes]
          .sort((a, b) => a.episodeNumber - b.episodeNumber)
          .map(serializeEpisode)
      : [],
  };
}
