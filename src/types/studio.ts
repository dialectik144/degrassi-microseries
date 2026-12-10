export type BeatType =
  | "COLD_OPEN"
  | "A_PLOT"
  | "B_PLOT"
  | "CONVERGENCE"
  | "CLIFFHANGER";

export type LocationKey =
  | "HALLWAY"
  | "BEDROOM"
  | "MEDIA_LAB"
  | "CAFETERIA"
  | "BLEACHERS"
  | "LOCKER_ROOM"
  | "STAIRWELL"
  | "GROUP_CHAT"
  | "BAND_ROOM"
  | "BUS_STOP"
  | "COUNSELOR_OFFICE";

export type TimeOfDay =
  | "MORNING"
  | "MIDDAY"
  | "AFTERNOON"
  | "GOLDEN_HOUR"
  | "NIGHT";

export type CameraMotion =
  | "PAN_LEFT"
  | "PAN_RIGHT"
  | "ZOOM_IN"
  | "ZOOM_OUT"
  | "HANDHELD_PUSH"
  | "STATIC_TENSION";

export type SceneMood =
  | "FLUORESCENT_TENSE"
  | "WARM_AWKWARD"
  | "COLD_EXPOSURE"
  | "LOCKER_SHADOW"
  | "GROUP_CHAT_GLOW"
  | "CLIFFHANGER_RED";

export type LineEmotion =
  | "TENSE"
  | "DEFENSIVE"
  | "VULNERABLE"
  | "ANGRY"
  | "SMUG"
  | "SHOCKED"
  | "WHISPER"
  | "AWKWARD";

export type RelationshipStatus =
  | "DATING"
  | "EXES"
  | "FEUDING"
  | "ALLIES"
  | "SECRET_CRUSH"
  | "FAMILY"
  | "BLACKMAIL"
  | "COMPLICATED";

export type HairStyle =
  | "SHORT_FADE"
  | "WAVY_BOB"
  | "LONG_STRAIGHT"
  | "CURLY_CROP"
  | "PONYTAIL"
  | "MESSY_PART"
  | "BRAIDS";

export type OutfitStyle =
  | "VARSITY"
  | "HOODIE"
  | "BLAZER"
  | "FLANNEL"
  | "TRACK_JACKET"
  | "GRAPHIC_TEE";

export interface AvatarConfig {
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitStyle: OutfitStyle;
  outfitColor: string;
  accentColor: string;
  glasses?: boolean;
  freckles?: boolean;
  earrings?: boolean;
}

export interface CharacterDTO {
  id: string;
  seriesId: string;
  name: string;
  age: number;
  gradeOrRole: string;
  socialCircle: string;
  flaw: string;
  familyPressure: string;
  baggage: string;
  visualDescription: string;
  portraitUrl: string | null;
  voiceName?: string;
  voicePitch: number;
  voiceRate: number;
  avatarConfig: AvatarConfig;
}

export interface RelationshipDTO {
  id: string;
  seriesId: string;
  fromCharId: string;
  toCharId: string;
  fromCharName?: string;
  toCharName?: string;
  status: RelationshipStatus;
  trustScore: number; // -100 to 100
  tensionLevel: number; // 0 to 100
  secretHolder: string | null;
  historyNote: string;
}

export interface DialogueLineDTO {
  id: string;
  sceneId?: string;
  lineOrder: number;
  characterId: string | null;
  speakerLabel: string;
  text: string;
  emotion: LineEmotion;
  deliveryCue: string;
}

export interface SceneDTO {
  id: string;
  episodeId?: string;
  sceneOrder: number;
  beatType: BeatType;
  locationKey: LocationKey;
  locationTag: string;
  timeOfDay: TimeOfDay;
  cameraMotion: CameraMotion;
  mood: SceneMood;
  stageDirection: string;
  visualPrompt: string;
  videoUrl: string | null;
  audioUrl?: string | null;
  durationSeconds: number;
  featuredCharIds: string[];
  lines: DialogueLineDTO[];
}

export interface ConsequenceLogDTO {
  id: string;
  episodeId?: string;
  relationshipId: string | null;
  fromCharName: string;
  toCharName: string;
  trustDelta: number;
  previousStatus: RelationshipStatus;
  newStatus: RelationshipStatus;
  summary: string;
  carriedIntoEpisode: number;
}

export interface EpisodeDTO {
  id: string;
  seriesId: string;
  episodeNumber: number;
  title: string;
  logline: string;
  aPlotTitle: string;
  aPlotSummary: string;
  aPlotTheme: string;
  bPlotTitle: string;
  bPlotSummary: string;
  coldOpenHook: string;
  cliffhanger: string;
  nextEpisodeTease: string;
  durationSeconds: number;
  status: string;
  scenes: SceneDTO[];
  consequences: ConsequenceLogDTO[];
}

export type PosterThemeKey =
  | "group_chat"
  | "scholarship_prom"
  | "stepbrother_secret"
  | "lakehurst_transfer"
  | "midterm_pills"
  | "two_lines"
  | "valedictorian_blackmail"
  | "varsity_broke"
  | "evicted_prom";

export const BLINK_CATEGORIES = [
  "Popular",
  "New",
  "Hot",
  "Scandals",
  "School & Campus",
  "Family Secrets",
  "Exclusive",
] as const;

export type BlinkCategory = (typeof BLINK_CATEGORIES)[number];

export interface SeriesDTO {
  id: string;
  title: string;
  tagline: string;
  setting: string;
  settingDetail: string;
  seasonLength: number;
  totalEpisodes: number;
  genreLabel: string;
  categories: string[];
  posterTheme: PosterThemeKey;
  posterUrl: string | null;
  badgeTag: string | null;
  likesCount: number;
  themes: string[];
  createdAt: string;
  updatedAt: string;
  characters: CharacterDTO[];
  relationships: RelationshipDTO[];
  episodes: EpisodeDTO[];
}

export interface SeriesSummaryDTO {
  id: string;
  title: string;
  tagline: string;
  setting: string;
  settingDetail: string;
  seasonLength: number;
  totalEpisodes: number;
  genreLabel: string;
  categories: string[];
  posterTheme: PosterThemeKey;
  posterUrl: string | null;
  badgeTag: string | null;
  likesCount: number;
  themes: string[];
  characterCount: number;
  episodeCount: number;
  updatedAt: string;
}

export const LOCATION_LABELS: Record<LocationKey, string> = {
  HALLWAY: "Main Hallway & Lockers",
  BEDROOM: "Late-Night Bedroom",
  MEDIA_LAB: "Media Immersion Lab",
  CAFETERIA: "Cafeteria / Commons",
  BLEACHERS: "Football Bleachers",
  LOCKER_ROOM: "Varsity Locker Room",
  STAIRWELL: "East Stairwell",
  GROUP_CHAT: "Viral Group Chat",
  BAND_ROOM: "Basement Band Room",
  BUS_STOP: "TTC Bus Stop (Rain)",
  COUNSELOR_OFFICE: "Guidance / Principal Office",
};

export const BEAT_LABELS: Record<BeatType, string> = {
  COLD_OPEN: "Cold Open (0–4s)",
  A_PLOT: "A-Plot (High Stakes)",
  B_PLOT: "B-Plot (Social/Contrast)",
  CONVERGENCE: "A/B Convergence",
  CLIFFHANGER: "Cliffhanger (50–60s)",
};

export const RELATIONSHIP_STATUS_META: Record<
  RelationshipStatus,
  { label: string; color: string; bg: string }
> = {
  DATING: { label: "Dating", color: "#E86F8A", bg: "rgba(232,111,138,0.16)" },
  EXES: { label: "Exes", color: "#D9822B", bg: "rgba(217,130,43,0.16)" },
  FEUDING: { label: "Feuding", color: "#E03E2D", bg: "rgba(224,62,45,0.18)" },
  ALLIES: { label: "Allies", color: "#3BA56D", bg: "rgba(59,165,109,0.16)" },
  SECRET_CRUSH: {
    label: "Secret Crush",
    color: "#E5A93B",
    bg: "rgba(229,169,59,0.16)",
  },
  FAMILY: { label: "Like Family", color: "#4E9CD3", bg: "rgba(78,156,211,0.16)" },
  BLACKMAIL: { label: "Blackmail", color: "#FF4D4D", bg: "rgba(255,77,77,0.22)" },
  COMPLICATED: {
    label: "Complicated",
    color: "#C4A882",
    bg: "rgba(196,168,130,0.16)",
  },
};

export const EMOTION_OPTIONS: LineEmotion[] = [
  "TENSE",
  "DEFENSIVE",
  "VULNERABLE",
  "ANGRY",
  "SMUG",
  "SHOCKED",
  "WHISPER",
  "AWKWARD",
];

export const CAMERA_MOTION_OPTIONS: CameraMotion[] = [
  "HANDHELD_PUSH",
  "ZOOM_IN",
  "ZOOM_OUT",
  "PAN_LEFT",
  "PAN_RIGHT",
  "STATIC_TENSION",
];

export const MOOD_OPTIONS: SceneMood[] = [
  "FLUORESCENT_TENSE",
  "WARM_AWKWARD",
  "COLD_EXPOSURE",
  "LOCKER_SHADOW",
  "GROUP_CHAT_GLOW",
  "CLIFFHANGER_RED",
];

export const STUDIO_SETTINGS = [
  {
    id: "Public High School",
    name: "Public High School",
    detail: "East End Composite Secondary — Toronto",
    locations: ["HALLWAY", "MEDIA_LAB", "CAFETERIA", "BLEACHERS", "LOCKER_ROOM", "BUS_STOP"] as LocationKey[],
    vibe: "Overcrowded lockers, school board budget cuts, merger tensions, and Friday night gym rivalries.",
  },
  {
    id: "Community College",
    name: "Community College",
    detail: "Metro North Polytech & Commuter Campus",
    locations: ["MEDIA_LAB", "CAFETERIA", "STAIRWELL", "BUS_STOP", "GROUP_CHAT", "COUNSELOR_OFFICE"] as LocationKey[],
    vibe: "Night-shift jobs, financial aid deadlines, cramped commuter buses, and adult stakes at 19.",
  },
  {
    id: "Performing Arts Academy",
    name: "Performing Arts Academy",
    detail: "Harbourfront Conservatory for Arts & Media",
    locations: ["BAND_ROOM", "STAIRWELL", "HALLWAY", "MEDIA_LAB", "GROUP_CHAT", "COUNSELOR_OFFICE"] as LocationKey[],
    vibe: "Cutthroat conservatory showcases, viral audition tapes, scholarship envy, and backstage sabotage.",
  },
  {
    id: "Charter STEM Prep",
    name: "Charter STEM Prep",
    detail: "Bayside Accelerated Science Collegiate",
    locations: ["MEDIA_LAB", "HALLWAY", "COUNSELOR_OFFICE", "STAIRWELL", "CAFETERIA", "GROUP_CHAT"] as LocationKey[],
    vibe: "Hyper-competitive GPA rankings, leaked exam keys, stimulant pressure, and legacy donor politics.",
  },
] as const;

export const CORE_THEMES = [
  "Academic Pressure",
  "Class Divide",
  "Rumors & Viral Leaks",
  "Family Secrets",
  "Mental Health & Burnout",
  "Substance Pressure",
  "Loyalty & Betrayal",
  "Identity & Belonging",
] as const;
