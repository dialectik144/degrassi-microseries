import type {
  AvatarConfig,
  CharacterDTO,
  EpisodeDTO,
  LineEmotion,
  LocationKey,
  SceneDTO,
  SceneMood,
  TimeOfDay,
} from "@/types/studio";

export interface StoryboardFrameRequest {
  locationKey: LocationKey;
  timeOfDay: TimeOfDay;
  mood: SceneMood;
  stageDirection: string;
  aspectRatio: "9:16";
}

export interface StoryboardFrameAsset {
  provider: string;
  costUsd: number;
  kind: "procedural_svg" | "remote_image";
  palette: {
    skyTop: string;
    skyBottom: string;
    wallPrimary: string;
    wallSecondary: string;
    accentLight: string;
    vignette: string;
  };
  imageUrl?: string;
}

export interface CharacterPortraitRequest {
  character: CharacterDTO;
  emotion: LineEmotion;
  isSpeaking: boolean;
}

export interface CharacterPortraitAsset {
  provider: string;
  costUsd: number;
  kind: "procedural_svg" | "remote_image";
  avatarConfig: AvatarConfig;
  imageUrl?: string;
}

export interface VoiceSynthesisRequest {
  lineId: string;
  speakerLabel: string;
  text: string;
  emotion: LineEmotion;
  pitch: number;
  rate: number;
}

export interface VoiceSynthesisResult {
  provider: string;
  costUsd: number;
  durationEstimateMs: number;
  audioUrl?: string;
}

export interface VideoExportBundle {
  provider: string;
  format: "remotion-json" | "fountain-script" | "webm-client";
  filename: string;
  mimeType: string;
  content: string | Blob;
}

/**
 * Phase 2 Swap Point:
 * Implement IImageProvider for Flux, Midjourney, or OpenAI gpt-image-1.
 */
export interface IImageProvider {
  readonly name: string;
  readonly isPaid: boolean;
  resolveStoryboardFrame(req: StoryboardFrameRequest): StoryboardFrameAsset;
  resolveCharacterPortrait(req: CharacterPortraitRequest): CharacterPortraitAsset;
}

/**
 * Phase 2 Swap Point:
 * Implement IVoiceProvider for ElevenLabs, Cartesia, or OpenAI Realtime TTS.
 */
export interface IVoiceProvider {
  readonly name: string;
  readonly isPaid: boolean;
  isSupported(): boolean;
  speakLine(req: VoiceSynthesisRequest): VoiceSynthesisResult;
  playSceneSting(beatType: SceneDTO["beatType"]): void;
  stopAll(): void;
}

/**
 * Phase 2 Swap Point:
 * Implement IVideoProvider for Remotion Lambda, Runway Gen-4, or Veo.
 */
export interface IVideoProvider {
  readonly name: string;
  readonly isPaid: boolean;
  buildRemotionRenderBundle(
    seriesTitle: string,
    episode: EpisodeDTO,
    characters: CharacterDTO[]
  ): VideoExportBundle;
  buildFountainScript(
    seriesTitle: string,
    episode: EpisodeDTO
  ): VideoExportBundle;
}
