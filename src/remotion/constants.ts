import type { DialogueLineDTO, EpisodeDTO, SceneDTO } from "@/types/studio";

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_FPS = 30;
export const OUTRO_CARD_FRAMES = 75; // 2.5s cut-to-black cliffhanger card

export interface LineTimelineSlot {
  line: DialogueLineDTO;
  sceneId: string;
  sceneIndex: number;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
}

export interface SceneTimelineSlot {
  scene: SceneDTO;
  sceneIndex: number;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
  lineSlots: LineTimelineSlot[];
}

export interface EpisodeTimeline {
  totalFrames: number;
  outroStartFrame: number;
  scenes: SceneTimelineSlot[];
  allLines: LineTimelineSlot[];
}

export function computeEpisodeTimeline(episode: EpisodeDTO): EpisodeTimeline {
  const scenes: SceneTimelineSlot[] = [];
  const allLines: LineTimelineSlot[] = [];
  let cursor = 0;

  for (let i = 0; i < episode.scenes.length; i++) {
    const scene = episode.scenes[i];
    const durationInFrames = Math.max(
      VIDEO_FPS * 2,
      Math.round((scene.durationSeconds || 8) * VIDEO_FPS)
    );
    const startFrame = cursor;
    const endFrame = cursor + durationInFrames;

    const lineSlots: LineTimelineSlot[] = [];
    const lines = scene.lines.length > 0 ? scene.lines : [];

    if (lines.length > 0) {
      // Leave a short 10-frame breath at start of scene before first caption
      const leadIn = Math.min(10, Math.floor(durationInFrames * 0.1));
      const usableFrames = Math.max(20, durationInFrames - leadIn - 6);
      const weights = lines.map((l) =>
        Math.max(5, l.text.trim().split(/\s+/).filter(Boolean).length)
      );
      const totalWeight = weights.reduce((a, b) => a + b, 0);

      let lineCursor = startFrame + leadIn;
      for (let j = 0; j < lines.length; j++) {
        const isLast = j === lines.length - 1;
        const allocated = isLast
          ? endFrame - 6 - lineCursor
          : Math.max(18, Math.round((weights[j] / totalWeight) * usableFrames));
        const slot: LineTimelineSlot = {
          line: lines[j],
          sceneId: scene.id,
          sceneIndex: i,
          startFrame: lineCursor,
          endFrame: lineCursor + Math.max(15, allocated),
          durationInFrames: Math.max(15, allocated),
        };
        lineSlots.push(slot);
        allLines.push(slot);
        lineCursor = slot.endFrame;
      }
    }

    scenes.push({
      scene,
      sceneIndex: i,
      startFrame,
      endFrame,
      durationInFrames,
      lineSlots,
    });
    cursor = endFrame;
  }

  const outroStartFrame = cursor;
  const totalFrames = Math.max(VIDEO_FPS * 5, cursor + OUTRO_CARD_FRAMES);

  return {
    totalFrames,
    outroStartFrame,
    scenes,
    allLines,
  };
}

export function formatTimecode(frame: number, fps = VIDEO_FPS): string {
  const safe = Math.max(0, Math.floor(frame));
  const totalSeconds = Math.floor(safe / fps);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const remFrames = safe % fps;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(remFrames).padStart(2, "0")}`;
}
