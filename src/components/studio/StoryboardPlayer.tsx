"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import {
  Clapperboard,
  Cpu,
  Download,
  FileCode2,
  FileText,
  Film,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { EpisodeDTO, SeriesDTO } from "@/types/studio";
import { EpisodeComposition } from "@/remotion/EpisodeComposition";
import {
  computeEpisodeTimeline,
  formatTimecode,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "@/remotion/constants";
import { getMediaServices } from "@/services/media";
import { exportEpisodeToWebM } from "@/remotion/canvas-exporter";

interface StoryboardPlayerProps {
  series: SeriesDTO;
  activeEpisodeId: string;
  onSelectEpisode: (epId: string) => void;
  onEditScript: (epId: string) => void;
  onToast: (msg: string) => void;
}

function triggerDownload(filename: string, content: string | Blob, mimeType: string) {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export const StoryboardPlayer: React.FC<StoryboardPlayerProps> = ({
  series,
  activeEpisodeId,
  onSelectEpisode,
  onEditScript,
  onToast,
}) => {
  const episode: EpisodeDTO | undefined = useMemo(
    () =>
      series.episodes.find((e) => e.id === activeEpisodeId) ??
      series.episodes[0],
    [series.episodes, activeEpisodeId]
  );

  const playerRef = useRef<PlayerRef>(null);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const lastSpokenLineIdRef = useRef<string | null>(null);
  const lastStingSceneIdRef = useRef<string | null>(null);

  const media = useMemo(() => getMediaServices(), []);
  const timeline = useMemo(
    () => (episode ? computeEpisodeTimeline(episode) : null),
    [episode]
  );

  const charMap = useMemo(
    () => new Map(series.characters.map((c) => [c.id, c])),
    [series.characters]
  );

  // Reset voice state when switching episodes
  useEffect(() => {
    media.voice.stopAll();
    lastSpokenLineIdRef.current = null;
    lastStingSceneIdRef.current = null;
    setCurrentFrame(0);
    setIsPlaying(false);
    playerRef.current?.seekTo(0);
    return () => {
      media.voice.stopAll();
    };
  }, [episode?.id, media.voice]);

  // Attach Remotion Player frame & play/pause listeners
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !timeline) return;

    const onFrameUpdate = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      setCurrentFrame(f);

      if (!voiceEnabled) return;

      // Trigger subtle scene stings on scene boundary
      const activeScene = timeline.scenes.find(
        (s) => f >= s.startFrame && f < s.endFrame
      );
      if (activeScene && activeScene.scene.id !== lastStingSceneIdRef.current) {
        lastStingSceneIdRef.current = activeScene.scene.id;
        media.voice.playSceneSting(activeScene.scene.beatType);
      }

      // Trigger Web Speech API dialogue voiceover when crossing line start
      const activeLine = timeline.allLines.find(
        (l) => f >= l.startFrame && f < l.endFrame
      );
      if (activeLine && activeLine.line.id !== lastSpokenLineIdRef.current) {
        lastSpokenLineIdRef.current = activeLine.line.id;
        const ch = activeLine.line.characterId
          ? charMap.get(activeLine.line.characterId)
          : null;
        media.voice.speakLine({
          lineId: activeLine.line.id,
          speakerLabel: activeLine.line.speakerLabel,
          text: activeLine.line.text,
          emotion: activeLine.line.emotion,
          pitch: ch?.voicePitch ?? 0.92,
          rate: ch?.voiceRate ?? 1.08,
        });
      }
    };

    const onPlay = () => setIsPlaying(true);
    const onPause = () => {
      setIsPlaying(false);
      media.voice.stopAll();
    };
    const onEnded = () => {
      setIsPlaying(false);
      media.voice.stopAll();
    };

    player.addEventListener("frameupdate", onFrameUpdate);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    player.addEventListener("ended", onEnded);

    return () => {
      player.removeEventListener("frameupdate", onFrameUpdate);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
      player.removeEventListener("ended", onEnded);
    };
  }, [timeline, voiceEnabled, media.voice, charMap]);

  if (!episode || !timeline) {
    return (
      <div className="studio-card rounded-xl p-8 text-center text-sm text-[#A5A096]">
        No episode selected to preview.
      </div>
    );
  }

  const activeSceneSlot =
    timeline.scenes.find(
      (s) => currentFrame >= s.startFrame && currentFrame < s.endFrame
    ) ?? timeline.scenes[0];

  const handleTogglePlay = () => {
    const p = playerRef.current;
    if (!p) return;
    if (isPlaying) {
      p.pause();
    } else {
      lastSpokenLineIdRef.current = null;
      p.play();
    }
  };

  const handleRestart = () => {
    const p = playerRef.current;
    if (!p) return;
    media.voice.stopAll();
    lastSpokenLineIdRef.current = null;
    lastStingSceneIdRef.current = null;
    p.seekTo(0);
    p.play();
  };

  const jumpToScene = (startFrame: number) => {
    media.voice.stopAll();
    lastSpokenLineIdRef.current = null;
    lastStingSceneIdRef.current = null;
    playerRef.current?.seekTo(startFrame);
    setCurrentFrame(startFrame);
  };

  const handleExportRemotionJson = () => {
    const bundle = media.video.buildRemotionRenderBundle(
      series.title,
      episode,
      series.characters
    );
    triggerDownload(bundle.filename, bundle.content, bundle.mimeType);
    onToast(`Downloaded ${bundle.filename}`);
  };

  const handleExportFountain = () => {
    const bundle = media.video.buildFountainScript(series.title, episode);
    triggerDownload(bundle.filename, bundle.content, bundle.mimeType);
    onToast(`Downloaded ${bundle.filename}`);
  };

  const handleExportWebM = async () => {
    setExportProgress(0);
    media.voice.stopAll();
    playerRef.current?.pause();
    try {
      const blob = await exportEpisodeToWebM(
        series.title,
        episode,
        series.characters,
        (pct) => setExportProgress(pct)
      );
      const slug = `${series.title}-ep${episode.episodeNumber}-${episode.title}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
      triggerDownload(`${slug}-9x16.webm`, blob, "video/webm");
      onToast(`Exported 9:16 WebM video for Episode ${episode.episodeNumber}!`);
    } catch (err) {
      onToast(
        err instanceof Error
          ? err.message
          : "WebM export unavailable in this browser—use Remotion JSON bundle instead."
      );
    } finally {
      setExportProgress(null);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#2E2C28] pb-4">
        <div>
          <p className="font-mono-script text-[11px] uppercase tracking-[0.22em] text-[#E03E2D]">
            LIVE REMOTION 9:16 VERTICAL PLAYER · 1080×1920 @ 30FPS
          </p>
          <h1 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F1EA]">
            Ep {episode.episodeNumber}: &ldquo;{episode.title}&rdquo;
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEditScript(episode.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#383530] bg-[#22211E] px-3 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#2E2C28] cursor-pointer"
          >
            <Clapperboard className="h-3.5 w-3.5 text-[#E5A93B]" />
            Edit Script
          </button>
          <button
            id="btn-export-episode"
            type="button"
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E03E2D] px-4 py-2 text-xs font-bold text-white hover:bg-[#C93323] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export / Render Episode
          </button>
        </div>
      </div>

      {/* Main Responsive Stage: 9:16 Phone Preview + Director's Telemetry Rail */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* 9:16 Vertical Remotion Player Stage */}
        <div className="lg:col-span-6 xl:col-span-5 flex flex-col items-center">
          <div className="w-full max-w-[360px] rounded-[28px] border-[6px] border-[#262420] bg-[#0B0B0A] p-2 shadow-2xl">
            <div className="relative overflow-hidden rounded-[20px] bg-black aspect-[9/16]">
              <Player
                ref={playerRef}
                component={EpisodeComposition}
                inputProps={{
                  seriesTitle: series.title,
                  episode,
                  characters: series.characters,
                }}
                durationInFrames={timeline.totalFrames}
                fps={VIDEO_FPS}
                compositionWidth={VIDEO_WIDTH}
                compositionHeight={VIDEO_HEIGHT}
                style={{ width: "100%", height: "100%" }}
                controls={false}
                loop={false}
                clickToPlay
              />
            </div>

            {/* Custom TikTok/Reels Transport Controls */}
            <div className="mt-2.5 flex items-center justify-between px-2 py-1.5">
              <div className="flex items-center gap-2">
                <button
                  id="btn-player-toggle"
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#E03E2D] text-white hover:bg-[#C93323] cursor-pointer"
                  title={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#34312C] bg-[#1C1B19] text-[#CFCAC0] hover:text-white cursor-pointer"
                  title="Restart Episode"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !voiceEnabled;
                    setVoiceEnabled(next);
                    if (!next) media.voice.stopAll();
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 font-mono-script text-[10px] font-semibold cursor-pointer ${
                    voiceEnabled
                      ? "border-[#3BA56D]/50 bg-[#3BA56D]/15 text-[#6FD6A0]"
                      : "border-[#34312C] bg-[#1C1B19] text-[#8E8980]"
                  }`}
                  title="Toggle Web Speech API Voiceover"
                >
                  {voiceEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  {voiceEnabled ? "VO ON" : "MUTED"}
                </button>
              </div>

              <span className="font-mono-script text-xs text-[#CFCAC0]">
                {formatTimecode(currentFrame)} /{" "}
                {formatTimecode(timeline.totalFrames)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Studio Telemetry, Episode Switcher & Scene Jump Sheet */}
        <div className="lg:col-span-6 xl:col-span-7 space-y-4">
          {/* Episode Switcher */}
          <div className="studio-card rounded-xl p-4 space-y-2.5">
            <span className="block font-mono-script text-[10px] uppercase tracking-wider text-[#9E9A90]">
              SWITCH EPISODE ({series.episodes.length} IN SEASON)
            </span>
            <div className="flex flex-wrap gap-2">
              {series.episodes.map((ep) => {
                const active = ep.id === episode.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => onSelectEpisode(ep.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "border-[#E03E2D] bg-[#E03E2D]/18 text-[#F4F1EA]"
                        : "border-[#322F2B] bg-[#141312] text-[#A5A096] hover:text-[#F4F1EA]"
                    }`}
                  >
                    Ep {ep.episodeNumber}: {ep.title}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Scene Cue Scrubber */}
          <div className="studio-card rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#F4F1EA]">
                Scene Cue Sheet (Click to Jump)
              </h2>
              <span className="font-mono-script text-[11px] text-[#E5A93B]">
                {activeSceneSlot
                  ? `NOW: SC ${activeSceneSlot.sceneIndex + 1}`
                  : "OUTRO"}
              </span>
            </div>

            <div className="space-y-1.5">
              {timeline.scenes.map((slot) => {
                const isCurrent =
                  currentFrame >= slot.startFrame &&
                  currentFrame < slot.endFrame;
                return (
                  <button
                    key={slot.scene.id}
                    type="button"
                    onClick={() => jumpToScene(slot.startFrame)}
                    className={`w-full flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition cursor-pointer ${
                      isCurrent
                        ? "border-[#E03E2D] bg-[#241D1C]"
                        : "border-[#2B2925] bg-[#141312] hover:border-[#423F3A]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-mono-script text-[10px]">
                        <span className="font-bold text-[#F4F1EA]">
                          SC {slot.sceneIndex + 1}
                        </span>
                        <span className="text-[#E5A93B]">
                          {slot.scene.beatType}
                        </span>
                        <span className="text-[#8A857C] truncate">
                          {slot.scene.locationTag}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#C7C2B7] truncate">
                        {slot.scene.lines[0]?.text || slot.scene.stageDirection}
                      </p>
                    </div>
                    <span className="font-mono-script text-[11px] text-[#8E8980] shrink-0">
                      {(slot.startFrame / VIDEO_FPS).toFixed(1)}s
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Phase 1 Media Pipeline Status Card */}
          <div className="studio-card rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#3BA56D]" />
                <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2">
                  <span>Media Service Pipeline</span>
                  <code className="rounded bg-[#242320] px-1.5 py-0.5 font-mono-script text-[10px] font-normal text-[#A5A096]">
                    src/services/media/
                  </code>
                </h3>
              </div>
              <span className="font-mono-script rounded bg-[#3BA56D]/20 px-2 py-0.5 text-[10px] font-bold text-[#6BD39B]">
                PHASE 1 · $0.00
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3 text-[11px]">
              <div className="rounded-lg border border-[#2B2925] bg-[#141312] p-2.5">
                <div className="font-mono-script text-[10px] text-[#8E8980]">
                  IMAGE PROVIDER
                </div>
                <div className="mt-0.5 font-medium text-[#F4F1EA]">
                  Procedural SVG Cards
                </div>
                <div className="text-[10px] text-[#7D7870]">
                  Phase 2: Flux / OpenAI
                </div>
              </div>
              <div className="rounded-lg border border-[#2B2925] bg-[#141312] p-2.5">
                <div className="font-mono-script text-[10px] text-[#8E8980]">
                  VOICE PROVIDER
                </div>
                <div className="mt-0.5 font-medium text-[#F4F1EA]">
                  Web Speech + Synth
                </div>
                <div className="text-[10px] text-[#7D7870]">
                  Phase 2: ElevenLabs
                </div>
              </div>
              <div className="rounded-lg border border-[#2B2925] bg-[#141312] p-2.5">
                <div className="font-mono-script text-[10px] text-[#8E8980]">
                  VIDEO ASSEMBLY
                </div>
                <div className="mt-0.5 font-medium text-[#F4F1EA]">
                  Remotion 9:16 (30fps)
                </div>
                <div className="text-[10px] text-[#7D7870]">
                  Phase 2: Lambda / Veo
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Export / Render Episode Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="studio-card-elevated w-full max-w-lg rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-[#34312C] pb-3.5">
              <div>
                <span className="font-mono-script text-[10px] uppercase tracking-wider text-[#E03E2D]">
                  ZERO-COST PHASE 1 RENDER SUITE
                </span>
                <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
                  Export Episode {episode.episodeNumber}: &ldquo;{episode.title}&rdquo;
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="rounded-lg p-1.5 text-[#9E9A90] hover:bg-[#2E2C28] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Option 1: Direct Client-Side WebM 9:16 Video Render */}
              <div className="rounded-xl border border-[#383530] bg-[#161514] p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-[#F4F1EA]">
                      <Film className="h-4 w-4 text-[#E03E2D]" />
                      Render 9:16 Storyboard Video (.webm)
                    </div>
                    <p className="mt-1 text-xs text-[#A5A096]">
                      Renders every scene, character portrait, location palette, and caption directly in your browser at $0 server cost.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={exportProgress !== null}
                    onClick={handleExportWebM}
                    className="shrink-0 rounded-lg bg-[#E03E2D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#C93323] disabled:opacity-50 cursor-pointer"
                  >
                    {exportProgress !== null
                      ? `Rendering ${exportProgress}%`
                      : "Render WebM"}
                  </button>
                </div>
                {exportProgress !== null && (
                  <div className="h-2 w-full rounded-full bg-[#2A2824] overflow-hidden">
                    <div
                      className="h-full bg-[#E03E2D] transition-all"
                      style={{ width: `${exportProgress}%` }}
                    />
                  </div>
                )}
              </div>

              {/* Option 2: Remotion Render Bundle JSON */}
              <div className="rounded-xl border border-[#34312C] bg-[#161514] p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#F4F1EA]">
                    <FileCode2 className="h-4 w-4 text-[#E5A93B]" />
                    Remotion Composition Bundle (.json)
                  </div>
                  <p className="mt-1 text-xs text-[#A5A096]">
                    Full 1080×1920 @ 30fps inputProps + Phase 2 media provider hook manifest.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportRemotionJson}
                  className="shrink-0 rounded-lg border border-[#3E3B35] bg-[#242320] px-3.5 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#302E2A] cursor-pointer"
                >
                  Download JSON
                </button>
              </div>

              {/* Option 3: Fountain Screenplay */}
              <div className="rounded-xl border border-[#34312C] bg-[#161514] p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#F4F1EA]">
                    <FileText className="h-4 w-4 text-[#3BA56D]" />
                    Production Screenplay (.fountain)
                  </div>
                  <p className="mt-1 text-xs text-[#A5A096]">
                    Industry-standard writers&apos; room script with sluglines, cues, and consequence ledger.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportFountain}
                  className="shrink-0 rounded-lg border border-[#3E3B35] bg-[#242320] px-3.5 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#302E2A] cursor-pointer"
                >
                  Download Script
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
