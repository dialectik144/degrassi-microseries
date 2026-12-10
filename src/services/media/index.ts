import { ProceduralImageProvider } from "./procedural-image-provider";
import { RemotionVideoProvider } from "./remotion-video-provider";
import type { IImageProvider, IVideoProvider, IVoiceProvider } from "./types";
import { WebSpeechVoiceProvider } from "./webspeech-voice-provider";

export interface MediaServiceRegistry {
  image: IImageProvider;
  voice: IVoiceProvider;
  video: IVideoProvider;
}

let cachedRegistry: MediaServiceRegistry | null = null;

/**
 * Single entry point for all media providers across DegrassiGen.
 *
 * Phase 1 (Current): Zero-cost local/browser procedural SVG storyboards,
 * Web Speech API + Web Audio stings, and Remotion 9:16 player.
 *
 * Phase 2 Upgrade: Swap `image`, `voice`, or `video` here based on
 * environment variables (e.g., FluxImageProvider, ElevenLabsVoiceProvider,
 * RemotionLambdaVideoProvider) with zero changes to UI or Narrative Engine.
 */
export function getMediaServices(): MediaServiceRegistry {
  if (!cachedRegistry) {
    cachedRegistry = {
      image: new ProceduralImageProvider(),
      voice: new WebSpeechVoiceProvider(),
      video: new RemotionVideoProvider(),
    };
  }
  return cachedRegistry;
}

export * from "./types";
