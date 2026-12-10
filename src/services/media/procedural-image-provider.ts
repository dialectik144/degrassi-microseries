import type {
  CharacterPortraitAsset,
  CharacterPortraitRequest,
  IImageProvider,
  StoryboardFrameAsset,
  StoryboardFrameRequest,
} from "./types";
import type { SceneMood, TimeOfDay } from "@/types/studio";

const MOOD_PALETTES: Record<
  SceneMood,
  StoryboardFrameAsset["palette"]
> = {
  FLUORESCENT_TENSE: {
    skyTop: "#15222B",
    skyBottom: "#253742",
    wallPrimary: "#2B3A40",
    wallSecondary: "#1B262B",
    accentLight: "#98D8C8",
    vignette: "rgba(9, 14, 18, 0.65)",
  },
  WARM_AWKWARD: {
    skyTop: "#3A281E",
    skyBottom: "#66432B",
    wallPrimary: "#4A3628",
    wallSecondary: "#2A1F18",
    accentLight: "#F0B96B",
    vignette: "rgba(22, 14, 9, 0.55)",
  },
  COLD_EXPOSURE: {
    skyTop: "#111A26",
    skyBottom: "#1E3044",
    wallPrimary: "#1D2A3A",
    wallSecondary: "#121A24",
    accentLight: "#76B4E8",
    vignette: "rgba(6, 11, 18, 0.72)",
  },
  LOCKER_SHADOW: {
    skyTop: "#1D1B1A",
    skyBottom: "#302A26",
    wallPrimary: "#2D2A27",
    wallSecondary: "#1A1816",
    accentLight: "#D99B26",
    vignette: "rgba(10, 9, 8, 0.72)",
  },
  GROUP_CHAT_GLOW: {
    skyTop: "#0B1117",
    skyBottom: "#16202A",
    wallPrimary: "#141D26",
    wallSecondary: "#0B1015",
    accentLight: "#4EA8DE",
    vignette: "rgba(5, 8, 12, 0.78)",
  },
  CLIFFHANGER_RED: {
    skyTop: "#1E0E10",
    skyBottom: "#3B1518",
    wallPrimary: "#2A1214",
    wallSecondary: "#14090A",
    accentLight: "#E03E2D",
    vignette: "rgba(18, 4, 5, 0.80)",
  },
};

function adjustForTimeOfDay(
  palette: StoryboardFrameAsset["palette"],
  timeOfDay: TimeOfDay
): StoryboardFrameAsset["palette"] {
  if (timeOfDay === "GOLDEN_HOUR") {
    return {
      ...palette,
      skyTop: "#3D211A",
      skyBottom: "#A0522D",
      accentLight: "#F4A261",
    };
  }
  if (timeOfDay === "NIGHT") {
    return {
      ...palette,
      skyTop: "#090D14",
      skyBottom: "#161E2B",
    };
  }
  return palette;
}

export class ProceduralImageProvider implements IImageProvider {
  readonly name = "Procedural SVG Storyboard Engine (Phase 1 · $0)";
  readonly isPaid = false;

  resolveStoryboardFrame(req: StoryboardFrameRequest): StoryboardFrameAsset {
    const basePalette = MOOD_PALETTES[req.mood] ?? MOOD_PALETTES.FLUORESCENT_TENSE;
    return {
      provider: this.name,
      costUsd: 0,
      kind: "procedural_svg",
      palette: adjustForTimeOfDay(basePalette, req.timeOfDay),
    };
  }

  resolveCharacterPortrait(
    req: CharacterPortraitRequest
  ): CharacterPortraitAsset {
    return {
      provider: this.name,
      costUsd: 0,
      kind: "procedural_svg",
      avatarConfig: req.character.avatarConfig,
    };
  }
}
