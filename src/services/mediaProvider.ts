import { getMediaServices } from "./media";
import type {
  LocationKey,
  PosterThemeKey,
  SceneMood,
} from "@/types/studio";

export interface CinematicGradePalette {
  id: PosterThemeKey;
  label: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  keyLight: string;
  rimLight: string;
  accentGlow: string;
  silhouetteTint: string;
  bokehColors: [string, string, string];
  atmosphere:
    | "phone_glow"
    | "prom_chandelier"
    | "rainy_street"
    | "sunset_corridor"
    | "desk_lamp"
    | "window_rain"
    | "library_arch"
    | "stadium_mist"
    | "rooftop_dusk";
  titleAccentWord?: string;
}

export const CINEMATIC_PALETTES: Record<PosterThemeKey, CinematicGradePalette> = {
  group_chat: {
    id: "group_chat",
    label: "Neon & Shadow Campus Scandal",
    bgTop: "#070B14",
    bgMid: "#131F36",
    bgBottom: "#060609",
    keyLight: "#38BDF8",
    rimLight: "#F5C518",
    accentGlow: "#EF4444",
    silhouetteTint: "#0A0E17",
    bokehColors: ["#38BDF8", "#F5C518", "#F43F5E"],
    atmosphere: "phone_glow",
  },
  scholarship_prom: {
    id: "scholarship_prom",
    label: "Warm Amber & Crimson Betrayal",
    bgTop: "#1A080C",
    bgMid: "#3B1119",
    bgBottom: "#090506",
    keyLight: "#F5C518",
    rimLight: "#FB7185",
    accentGlow: "#D97706",
    silhouetteTint: "#120608",
    bokehColors: ["#F5C518", "#FDE68A", "#E11D48"],
    atmosphere: "prom_chandelier",
  },
  stepbrother_secret: {
    id: "stepbrother_secret",
    label: "Cold Steel & Emerald Power Play",
    bgTop: "#050D0F",
    bgMid: "#0E2429",
    bgBottom: "#050708",
    keyLight: "#10B981",
    rimLight: "#F59E0B",
    accentGlow: "#34D399",
    silhouetteTint: "#071012",
    bokehColors: ["#F59E0B", "#10B981", "#94A3B8"],
    atmosphere: "rainy_street",
  },
  lakehurst_transfer: {
    id: "lakehurst_transfer",
    label: "Amber Dusk & Industrial Contrast",
    bgTop: "#160D09",
    bgMid: "#351E14",
    bgBottom: "#090706",
    keyLight: "#F59E0B",
    rimLight: "#EF4444",
    accentGlow: "#FBBF24",
    silhouetteTint: "#100A07",
    bokehColors: ["#F59E0B", "#EF4444", "#FDE68A"],
    atmosphere: "sunset_corridor",
  },
  midterm_pills: {
    id: "midterm_pills",
    label: "Clinical Cobalt & Late-Night Amber",
    bgTop: "#080D17",
    bgMid: "#132238",
    bgBottom: "#07080B",
    keyLight: "#FBBF24",
    rimLight: "#60A5FA",
    accentGlow: "#F97316",
    silhouetteTint: "#0B0F19",
    bokehColors: ["#FBBF24", "#60A5FA", "#FB923C"],
    atmosphere: "desk_lamp",
  },
  two_lines: {
    id: "two_lines",
    label: "Rosewood Dusk & Rainy Melancholy",
    bgTop: "#140A12",
    bgMid: "#2B1422",
    bgBottom: "#080608",
    keyLight: "#F472B6",
    rimLight: "#F5C518",
    accentGlow: "#E11D48",
    silhouetteTint: "#11080E",
    bokehColors: ["#F472B6", "#F5C518", "#93C5FD"],
    atmosphere: "window_rain",
  },
  valedictorian_blackmail: {
    id: "valedictorian_blackmail",
    label: "Noir Emerald & Gold Leverage",
    bgTop: "#060F0D",
    bgMid: "#112A24",
    bgBottom: "#050707",
    keyLight: "#F5C518",
    rimLight: "#2DD4BF",
    accentGlow: "#EAB308",
    silhouetteTint: "#070F0D",
    bokehColors: ["#F5C518", "#2DD4BF", "#FDE047"],
    atmosphere: "library_arch",
  },
  varsity_broke: {
    id: "varsity_broke",
    label: "Stadium Mist & Scarlet Spotlight",
    bgTop: "#13070A",
    bgMid: "#2E1017",
    bgBottom: "#080506",
    keyLight: "#F87171",
    rimLight: "#F5C518",
    accentGlow: "#EF4444",
    silhouetteTint: "#110608",
    bokehColors: ["#FFFFFF", "#F5C518", "#EF4444"],
    atmosphere: "stadium_mist",
  },
  evicted_prom: {
    id: "evicted_prom",
    label: "Violet Dusk & Gold Skyline",
    bgTop: "#0C0A17",
    bgMid: "#221933",
    bgBottom: "#07060A",
    keyLight: "#F5C518",
    rimLight: "#C084FC",
    accentGlow: "#F97316",
    silhouetteTint: "#0D0B14",
    bokehColors: ["#F5C518", "#FB923C", "#E2E8F0"],
    atmosphere: "rooftop_dusk",
  },
};

export interface MediaProviderConfig {
  mode: "procedural_canvas" | "external_api";
  imageEngine: string;
  voiceEngine: string;
  videoEngine: string;
  costPerEpisodeUsd: number;
}

export interface ExternalSceneRenderRequest {
  seriesTitle: string;
  posterTheme: PosterThemeKey;
  locationKey: LocationKey;
  mood: SceneMood;
  stageDirection: string;
  aspectRatio: "2:3" | "9:16";
}

/**
 * Clean Phase 1 -> Phase 2 Media Provider Abstraction Layer.
 *
 * Out-of-the-box: Uses our 100% original procedural HTML5 Canvas chiaroscuro
 * renderer + Web Speech API voiceover at $0 API cost.
 *
 * Phase 2: Replace `resolveSceneBackdropUrl` or `voice` delegates with
 * Flux / OpenAI image generation, ElevenLabs voices, or Runway / Veo video clips.
 */
export const mediaProvider = {
  getConfig(): MediaProviderConfig {
    return {
      mode: "procedural_canvas",
      imageEngine: "CinematicArtCanvas (Procedural Chiaroscuro · $0)",
      voiceEngine: "Web Speech API + Procedural Tension Synth ($0)",
      videoEngine: "Animated 9:16 Canvas & Remotion Pipeline ($0)",
      costPerEpisodeUsd: 0,
    };
  },

  getPalette(theme: PosterThemeKey): CinematicGradePalette {
    return CINEMATIC_PALETTES[theme] ?? CINEMATIC_PALETTES.group_chat;
  },

  /**
   * Phase 2 hook: return an external generated image/video URL when wired up.
   * Returns `null` in Phase 1 so CinematicArtCanvas renders procedurally.
   */
  resolveExternalMediaUrl(_req: ExternalSceneRenderRequest): string | null {
    return null;
  },

  getVoice() {
    return getMediaServices().voice;
  },

  getVideo() {
    return getMediaServices().video;
  },
};
