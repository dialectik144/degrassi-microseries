"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Film,
  Heart,
  Layers,
  Lock,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { CharacterDTO, EpisodeDTO, SeriesDTO } from "@/types/studio";
import { CinematicArtCanvas } from "@/components/CinematicArtCanvas";
import {
  computeEpisodeTimeline,
  formatTimecode,
  VIDEO_FPS,
} from "@/remotion/constants";

const GEMINI_TTS_VOICES = ["Zephyr", "Puck", "Kore", "Fenrir"] as const;

interface ShortsPlayerProps {
  series: SeriesDTO;
  episodeNumber: number;
  isLiked: boolean;
  isSaved: boolean;
  coins: number;
  isVip: boolean;
  unlockedKeys: string[]; // e.g. ["seriesId:6"]
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  onToggleLike: (seriesId: string) => void;
  onToggleSave: (seriesId: string) => void;
  onSelectEpisodeNumber: (epNum: number) => void;
  onUnlockEpisode: (seriesId: string, epNum: number, cost: number) => Promise<boolean>;
  onEarnAdCoins: () => void;
  onOpenVip: () => void;
  onOpenEditor: () => void;
  onSceneMediaUpdated: (
    seriesId: string,
    sceneId: string,
    patch: { videoUrl?: string | null; audioUrl?: string | null }
  ) => void;
  onBackHome: () => void;
  onNextSeries: () => void;
  onToast: (msg: string) => void;
}

const UNLOCK_COST = 30;

function formatCompact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

export const ShortsPlayer: React.FC<ShortsPlayerProps> = ({
  series,
  episodeNumber,
  isLiked,
  isSaved,
  coins,
  isVip,
  unlockedKeys,
  voiceEnabled,
  onToggleVoice,
  onToggleLike,
  onToggleSave,
  onSelectEpisodeNumber,
  onUnlockEpisode,
  onEarnAdCoins,
  onOpenVip,
  onOpenEditor,
  onSceneMediaUpdated,
  onBackHome,
  onNextSeries,
  onToast,
}) => {
  const episode: EpisodeDTO | undefined = useMemo(
    () =>
      series.episodes.find((e) => e.episodeNumber === episodeNumber) ??
      series.episodes[0],
    [series.episodes, episodeNumber]
  );

  const timeline = useMemo(
    () => (episode ? computeEpisodeTimeline(episode) : null),
    [episode]
  );

  const [playing, setPlaying] = useState(true);
  const [frame, setFrame] = useState(0);
  const [showDrawer, setShowDrawer] = useState(false);
  const [lockedPromptEp, setLockedPromptEp] = useState<number | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const lastTickRef = useRef<number>(0);
  const sceneAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastAudioSceneIdRef = useRef<string | null>(null);
  const attemptedTtsScenesRef = useRef<Set<string>>(new Set());
  const ttsKeyUnavailableRef = useRef<boolean>(false);

  const charMap = useMemo(
    () => new Map(series.characters.map((c) => [c.id, c])),
    [series.characters]
  );

  const charVoiceMap = useMemo(() => {
    const map = new Map<string, string>();
    series.characters.forEach((c, idx) => {
      const assigned =
        c.voiceName || GEMINI_TTS_VOICES[idx % GEMINI_TTS_VOICES.length];
      map.set(c.id, assigned);
      map.set(c.name.toLowerCase(), assigned);
    });
    return map;
  }, [series.characters]);

  const stopSceneAudio = () => {
    if (sceneAudioRef.current) {
      sceneAudioRef.current.pause();
    }
  };

  const isEpUnlocked = (epNum: number) => {
    if (epNum <= 5 || isVip) return true;
    return unlockedKeys.includes(`${series.id}:${epNum}`);
  };

  // Reset playback when series or episode changes
  useEffect(() => {
    stopSceneAudio();
    lastAudioSceneIdRef.current = null;
    setFrame(0);
    setPlaying(true);
    return () => {
      stopSceneAudio();
    };
  }, [series.id, episodeNumber]);

  // Smooth 30fps playback engine
  useEffect(() => {
    if (!playing || !timeline) return;
    let rafId = 0;
    lastTickRef.current = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;
      setFrame((prev) => {
        const next = prev + dt * VIDEO_FPS;
        if (next >= timeline.totalFrames) {
          const nextNum = episodeNumber + 1;
          if (nextNum <= series.totalEpisodes) {
            if (isEpUnlocked(nextNum)) {
              setTimeout(() => onSelectEpisodeNumber(nextNum), 120);
            } else {
              setPlaying(false);
              setLockedPromptEp(nextNum);
            }
          } else {
            setPlaying(false);
          }
          return timeline.totalFrames - 1;
        }
        return next;
      });
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, timeline, episodeNumber, series.id, series.totalEpisodes, isVip, unlockedKeys]);

  // Determine active scene / line for current frame
  const safeFrame = timeline
    ? Math.min(timeline.totalFrames - 1, Math.max(0, Math.floor(frame)))
    : 0;
  const isOutro = timeline ? safeFrame >= timeline.outroStartFrame : false;
  const activeSceneSlot = timeline
    ? timeline.scenes.find(
        (s) => safeFrame >= s.startFrame && safeFrame < s.endFrame
      ) ?? timeline.scenes[timeline.scenes.length - 1]
    : null;
  const currentScene = activeSceneSlot?.scene ?? null;

  // Sync Gemini 2.5 Flash Preview TTS WAV/MP3 audio playback (zero browser Web Speech API).
  // When an uploaded or generated MP4 clip (`videoUrl`) is playing, mute/pause TTS audio
  // so the video clip's native audio track plays cleanly.
  useEffect(() => {
    const audioEl = sceneAudioRef.current;
    if (!audioEl) return;

    if (!playing || !voiceEnabled || isOutro || !currentScene || currentScene.videoUrl) {
      audioEl.pause();
      return;
    }

    if (currentScene.audioUrl) {
      const needsLoad =
        lastAudioSceneIdRef.current !== currentScene.id ||
        audioEl.getAttribute("data-src") !== currentScene.audioUrl;
      if (needsLoad) {
        lastAudioSceneIdRef.current = currentScene.id;
        audioEl.setAttribute("data-src", currentScene.audioUrl);
        audioEl.src = currentScene.audioUrl;
        audioEl.currentTime = 0;
      }
      audioEl.muted = false;
      audioEl.play().catch(() => {
        // Autoplay may wait for first user gesture on mobile
      });
      return;
    }

    // Pause any previous scene's audio while this scene has no audioUrl yet
    audioEl.pause();

    // On-demand Free Tier Gemini TTS synthesis when GEMINI_API_KEY is available on server
    if (
      !ttsKeyUnavailableRef.current &&
      currentScene.lines.length > 0 &&
      !attemptedTtsScenesRef.current.has(currentScene.id)
    ) {
      attemptedTtsScenesRef.current.add(currentScene.id);
      const turns = currentScene.lines.map((line, idx) => {
        const speaker = line.speakerLabel || "Character";
        const voiceName =
          (line.characterId ? charVoiceMap.get(line.characterId) : undefined) ??
          charVoiceMap.get(speaker.toLowerCase()) ??
          GEMINI_TTS_VOICES[idx % GEMINI_TTS_VOICES.length];
        return {
          speaker,
          voiceName,
          emotion: line.emotion,
          text: line.text,
        };
      });

      fetch("/api/scenes/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sceneId: currentScene.id, turns }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.mode === "no_key") {
            ttsKeyUnavailableRef.current = true;
            return;
          }
          if (data.audioUrl) {
            onSceneMediaUpdated(series.id, currentScene.id, {
              audioUrl: data.audioUrl,
            });
          }
        })
        .catch(() => {});
    }
  }, [
    playing,
    voiceEnabled,
    isOutro,
    currentScene?.id,
    currentScene?.videoUrl,
    currentScene?.audioUrl,
    series.id,
    charVoiceMap,
    onSceneMediaUpdated,
  ]);

  if (!episode || !timeline || !activeSceneSlot || !currentScene) return null;

  const sc = currentScene;
  const sceneProgress =
    (safeFrame - activeSceneSlot.startFrame) /
    Math.max(1, activeSceneSlot.durationInFrames);
  const activeLineSlot =
    activeSceneSlot.lineSlots.find(
      (l) => safeFrame >= l.startFrame && safeFrame < l.endFrame
    ) ?? activeSceneSlot.lineSlots[0];
  const activeLine = activeLineSlot?.line;

  const words = activeLine ? activeLine.text.trim().split(/\s+/) : [];
  const lineProgress = activeLineSlot
    ? Math.min(
        1,
        Math.max(
          0,
          (safeFrame - activeLineSlot.startFrame) /
            Math.max(1, activeLineSlot.durationInFrames - 3)
        )
      )
    : 0;
  const activeWordIdx = Math.min(
    words.length - 1,
    Math.floor(lineProgress * words.length)
  );

  // Resolve up to 2 featured characters for the multi-layer illustrated 9:16 scene
  const featured = sc.featuredCharIds.slice(0, 2);
  const featuredChars: CharacterDTO[] = featured
    .map((id) => charMap.get(id))
    .filter((c): c is CharacterDTO => Boolean(c));
  if (featuredChars.length === 0 && series.characters.length > 0) {
    featuredChars.push(...series.characters.slice(0, 2));
  }

  let speakerSlot: 0 | 1 | -1 = -1;
  if (activeLine?.characterId) {
    const idx = featuredChars.findIndex((c) => c.id === activeLine.characterId);
    if (idx === 0) speakerSlot = 0;
    else if (idx === 1) speakerSlot = 1;
  } else if (activeLine && featuredChars.length > 0) {
    speakerSlot = 0;
  }

  const totalProgressPct = (safeFrame / Math.max(1, timeline.totalFrames)) * 100;

  const handleEpisodeClick = (epNum: number) => {
    if (isEpUnlocked(epNum)) {
      setShowDrawer(false);
      setLockedPromptEp(null);
      onSelectEpisodeNumber(epNum);
    } else {
      setPlaying(false);
      stopSceneAudio();
      setLockedPromptEp(epNum);
    }
  };

  const handleConfirmUnlock = async () => {
    if (!lockedPromptEp) return;
    if (!isVip && coins < UNLOCK_COST) {
      onToast("Not enough coins—watch a quick ad or claim Daily Rewards!");
      return;
    }
    setUnlocking(true);
    try {
      const ok = await onUnlockEpisode(
        series.id,
        lockedPromptEp,
        isVip ? 0 : UNLOCK_COST
      );
      if (ok) {
        const epToPlay = lockedPromptEp;
        setLockedPromptEp(null);
        setShowDrawer(false);
        onSelectEpisodeNumber(epToPlay);
      }
    } finally {
      setUnlocking(false);
    }
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const targetFrame = Math.floor(ratio * timeline.totalFrames);
    stopSceneAudio();
    lastAudioSceneIdRef.current = null;
    setFrame(targetFrame);
  };

  return (
    <div className="relative w-full h-dvh bg-[#060608] overflow-hidden select-none">
      {/* Hidden Gemini 2.5 Flash Preview TTS Audio Player */}
      <audio ref={sceneAudioRef} playsInline className="hidden" />

      {/* Tap stage to toggle play/pause */}
      <div
        onClick={() => {
          setPlaying((p) => {
            if (p) stopSceneAudio();
            return !p;
          });
        }}
        className="absolute inset-0 cursor-pointer"
      >
        {isOutro ? (
          <div className="w-full h-full bg-[#060608] flex flex-col items-center justify-center text-center px-8 pb-24 space-y-4">
            <span className="font-mono-code text-[11px] uppercase tracking-[0.32em] text-[#F5C518] font-bold">
              TO BE CONTINUED
            </span>
            <h2 className="font-serif-drama text-3xl font-bold text-white leading-tight">
              {series.title}
            </h2>
            <div className="h-0.5 w-20 bg-[#F5C518]" />
            <p className="text-xs text-white/75 max-w-[300px] leading-relaxed">
              {episode.nextEpisodeTease || episode.cliffhanger}
            </p>
            {episodeNumber < series.totalEpisodes && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEpisodeClick(episodeNumber + 1);
                }}
                className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#F5C518] px-5 py-2.5 text-xs font-extrabold text-[#0A0A0A] cursor-pointer"
              >
                {isEpUnlocked(episodeNumber + 1) ? (
                  <>Watch Episode {episodeNumber + 1} →</>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" /> Unlock Episode{" "}
                    {episodeNumber + 1} ({UNLOCK_COST} Coins)
                  </>
                )}
              </button>
            )}
          </div>
        ) : (
          <>
            {sc.videoUrl ? (
              <div className="relative w-full h-full bg-black">
                <video
                  key={sc.videoUrl}
                  src={sc.videoUrl}
                  autoPlay={playing}
                  muted={!voiceEnabled}
                  loop
                  playsInline
                  ref={(el) => {
                    if (!el) return;
                    el.muted = !voiceEnabled;
                    if (playing) {
                      el.play().catch(() => {});
                    } else {
                      el.pause();
                    }
                  }}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent via-55% to-black/90 pointer-events-none" />
              </div>
            ) : activeLine?.characterId &&
              charMap.get(activeLine.characterId)?.portraitUrl ? (
              <div className="relative w-full h-full overflow-hidden bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={charMap.get(activeLine.characterId)!.portraitUrl!}
                  alt={activeLine.speakerLabel}
                  style={{
                    transform: `scale(${(1.02 + sceneProgress * 0.08).toFixed(3)})`,
                  }}
                  className="w-full h-full object-cover transition-transform duration-100"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent via-55% to-black/92 pointer-events-none" />
              </div>
            ) : (
              <CinematicArtCanvas
                variant="scene"
                posterTheme={series.posterTheme}
                locationKey={sc.locationKey}
                mood={sc.mood}
                cameraMotion={sc.cameraMotion}
                emotion={activeLine?.emotion ?? "TENSE"}
                progress={sceneProgress}
                timeSec={safeFrame / VIDEO_FPS}
                speakerSlot={speakerSlot}
                duoShot={featuredChars.length >= 2}
                isTalking={playing && !isOutro && Boolean(activeLine)}
                featuredCharacters={featuredChars}
              />
            )}

            {/* Viral Group Chat Overlay when locationKey === GROUP_CHAT */}
            {sc.locationKey === "GROUP_CHAT" && (
              <div className="absolute inset-x-5 top-28 z-10 space-y-2.5 pointer-events-none">
                <div className="inline-flex items-center gap-2 rounded-full bg-black/75 border border-white/15 px-3 py-1 backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-[#EF4444] animate-pulse" />
                  <span className="font-mono-code text-[10px] font-bold tracking-wider text-white">
                    LIVE GROUP CHAT · 184 VIEWING
                  </span>
                </div>
                {activeSceneSlot.lineSlots
                  .filter((ls) => safeFrame >= ls.startFrame - 5)
                  .map((ls) => (
                    <div
                      key={ls.line.id}
                      className="rounded-2xl border border-[#F5C518]/40 bg-[#0D1119]/90 backdrop-blur-md p-3.5 shadow-2xl max-w-[88%]"
                    >
                      <div className="font-mono-code text-[10px] font-bold text-[#F5C518] mb-1">
                        {ls.line.speakerLabel}
                      </div>
                      <p className="text-[13px] font-semibold text-white leading-snug">
                        {ls.line.text}
                      </p>
                    </div>
                  ))}
              </div>
            )}

            {/* Center Play Indicator when paused */}
            {!playing && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 pointer-events-none">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/70 border border-white/20 backdrop-blur-md text-white">
                  <Play className="h-7 w-7 fill-current ml-1" />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Top Overlay Header (Back + Location/Scene Tag + Coin Pill) */}
      <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-3.5 pt-3.5 pb-6 bg-gradient-to-b from-black/80 via-black/35 to-transparent pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Back to Home"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 backdrop-blur-md border border-white/10 text-white cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="rounded-full bg-black/55 backdrop-blur-md border border-white/10 px-3 py-1">
            <div className="font-mono-code text-[10px] font-semibold tracking-wider text-white/90 uppercase">
              {sc.locationTag}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onNextSeries}
          className="pointer-events-auto rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-semibold text-[#F5C518] cursor-pointer"
        >
          Next Drama →
        </button>
      </div>

      {/* Right-Side BlinkDrama / TikTok Floating Action Rail */}
      <div className="absolute right-2.5 bottom-44 z-20 flex flex-col items-center gap-3">
        <button
          id="shorts-like-btn"
          type="button"
          onClick={() => onToggleLike(series.id)}
          className="flex flex-col items-center gap-1 cursor-pointer"
        >
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur-md border border-white/10 transition ${
              isLiked ? "text-[#F43F5E]" : "text-white"
            }`}
          >
            <Heart className={`h-5 w-5 ${isLiked ? "fill-current" : ""}`} />
          </span>
          <span className="text-[11px] font-semibold text-white drop-shadow">
            {formatCompact(series.likesCount + (isLiked ? 1 : 0))}
          </span>
        </button>

        <button
          id="shorts-save-btn"
          type="button"
          onClick={() => onToggleSave(series.id)}
          className="flex flex-col items-center gap-1 cursor-pointer"
        >
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur-md border border-white/10 transition ${
              isSaved ? "text-[#F5C518]" : "text-white"
            }`}
          >
            <Bookmark className={`h-5 w-5 ${isSaved ? "fill-current" : ""}`} />
          </span>
          <span className="text-[11px] font-semibold text-white drop-shadow">
            {isSaved ? "Saved" : "My List"}
          </span>
        </button>

        <button
          id="shorts-episodes-btn"
          type="button"
          onClick={() => setShowDrawer(true)}
          className="flex flex-col items-center gap-1 cursor-pointer"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-white">
            <Layers className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-semibold text-white drop-shadow">
            EP {episodeNumber}/{series.totalEpisodes}
          </span>
        </button>

        <button
          id="shorts-editor-btn"
          type="button"
          onClick={() => {
            setPlaying(false);
            stopSceneAudio();
            onOpenEditor();
          }}
          className="flex flex-col items-center gap-1 cursor-pointer"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur-md border border-[#F5C518]/35 text-[#F5C518]">
            <Film className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-semibold text-[#F5C518] drop-shadow">
            Clips
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (navigator.clipboard) {
              navigator.clipboard.writeText(
                `Watching "${series.title}" EP ${episodeNumber} on BlinkDrama!`
              );
            }
            onToast("Copied episode link to share!");
          }}
          className="flex flex-col items-center gap-1 cursor-pointer"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-white">
            <Share2 className="h-4 w-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (voiceEnabled) stopSceneAudio();
            onToggleVoice();
          }}
          className="flex flex-col items-center gap-1 cursor-pointer"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full bg-black/50 backdrop-blur-md border border-white/10 ${
              voiceEnabled ? "text-[#F5C518]" : "text-white/60"
            }`}
          >
            {voiceEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </span>
        </button>
      </div>

      {/* Synced Karaoke Subtitle / Caption Block + Bottom-Left Metadata */}
      <div className="absolute inset-x-0 bottom-16 z-20 px-4 pr-16 pb-3 pointer-events-none space-y-3">
        {/* Karaoke Captions */}
        {!isOutro && activeLine && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#F5C518] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0A0A0A]">
                {activeLine.speakerLabel}
              </span>
              <span className="font-mono-code text-[10px] uppercase text-white/75">
                {activeLine.emotion}
              </span>
              {sc.videoUrl ? (
                <span className="rounded bg-[#10B981]/20 border border-[#10B981]/40 px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-[#6EE7B7]">
                  MP4 CLIP
                </span>
              ) : sc.audioUrl ? (
                <span className="rounded bg-[#F5C518]/20 border border-[#F5C518]/40 px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-[#FDE68A]">
                  GEMINI TTS
                </span>
              ) : null}
            </div>

            <div className="rounded-xl bg-black/72 backdrop-blur-md border border-white/10 px-3.5 py-2.5 shadow-2xl">
              <p className="text-[15px] font-bold leading-snug tracking-tight flex flex-wrap gap-x-1 gap-y-0.5">
                {words.map((word, wIdx) => {
                  const isCurrent = wIdx === activeWordIdx;
                  const isSpoken = wIdx < activeWordIdx;
                  return (
                    <span
                      key={`${activeLine.id}-${wIdx}`}
                      className={
                        isCurrent
                          ? "bg-[#F5C518] text-[#0A0A0A] px-1 rounded font-extrabold"
                          : isSpoken
                            ? "text-white"
                            : "text-white/55"
                      }
                    >
                      {word}
                    </span>
                  );
                })}
              </p>
            </div>
          </div>
        )}

        {/* Bottom-Left Series Title + Episode Selector Pill */}
        <div className="pointer-events-auto space-y-1.5">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-extrabold text-white drop-shadow truncate">
              {series.title}
            </h2>
            <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white/90">
              {series.genreLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="shorts-ep-pill"
              type="button"
              onClick={() => setShowDrawer(true)}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
            >
              <span>
                EP {episodeNumber} / {series.totalEpisodes}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#F5C518]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying((p) => {
                  if (p) stopSceneAudio();
                  return !p;
                });
              }}
              className="inline-flex items-center gap-1 rounded-full bg-black/60 border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white/90 cursor-pointer"
            >
              {playing ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3 fill-current" />
              )}
              <span className="font-mono-code text-[10px]">
                {formatTimecode(safeFrame)}
              </span>
            </button>

            {episodeNumber < series.totalEpisodes && (
              <button
                type="button"
                onClick={() => handleEpisodeClick(episodeNumber + 1)}
                className="inline-flex items-center gap-0.5 rounded-full bg-[#F5C518]/20 border border-[#F5C518]/40 px-2.5 py-1 text-[11px] font-bold text-[#F5C518] cursor-pointer"
              >
                Next EP <ChevronRight className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Bottom Progress Scrubber Bar */}
      <div
        onClick={handleScrub}
        title="Click to scrub episode"
        className="absolute bottom-[62px] inset-x-0 z-30 h-3 flex items-end cursor-pointer"
      >
        <div className="w-full h-1 bg-white/20">
          <div
            className="h-full bg-[#F5C518] transition-all duration-75"
            style={{ width: `${totalProgressPct}%` }}
          />
        </div>
      </div>

      {/* Slide-Up Episode Drawer */}
      {showDrawer && (
        <div
          onClick={() => setShowDrawer(false)}
          className="fixed inset-0 z-40 bg-black/70 flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] rounded-t-3xl bg-[#161618] border-t border-white/10 p-5 pb-8 space-y-4 max-h-[75dvh] flex flex-col"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {series.title}
                </h3>
                <p className="text-xs text-[#8E8E93] mt-0.5">
                  {series.genreLabel} · {series.totalEpisodes} Episodes · EP 1–5 Free
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDrawer(false)}
                className="rounded-full bg-white/10 p-1.5 text-white/80 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-white/75 leading-relaxed flex-1">
                {series.tagline}
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowDrawer(false);
                  setPlaying(false);
                  stopSceneAudio();
                  onOpenEditor();
                }}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/40 px-3 py-1.5 text-[11px] font-bold text-[#F5C518] cursor-pointer"
              >
                <Film className="h-3.5 w-3.5" />
                Edit Scenes / MP4
              </button>
            </div>

            {/* Episode Number Grid */}
            <div className="grid grid-cols-5 gap-2 overflow-y-auto pr-1 py-1">
              {Array.from({ length: series.totalEpisodes }).map((_, idx) => {
                const num = idx + 1;
                const unlocked = isEpUnlocked(num);
                const active = num === episodeNumber;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleEpisodeClick(num)}
                    className={`relative flex flex-col items-center justify-center rounded-xl py-3 text-xs font-bold border transition cursor-pointer ${
                      active
                        ? "border-[#F5C518] bg-[#F5C518] text-[#0A0A0A]"
                        : unlocked
                          ? "border-white/10 bg-[#222226] text-white hover:border-white/30"
                          : "border-white/5 bg-[#1C1C1F] text-white/55 hover:border-[#F5C518]/40"
                    }`}
                  >
                    <span>{num}</span>
                    {!unlocked && (
                      <Lock className="h-2.5 w-2.5 text-[#F5C518] absolute top-1.5 right-1.5" />
                    )}
                    {active && (
                      <span className="text-[8px] font-black uppercase mt-0.5">
                        PLAYING
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Coin Unlock Prompt Modal (EP 6+) */}
      {lockedPromptEp !== null && (
        <div
          onClick={() => setLockedPromptEp(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] rounded-3xl bg-[#161618] border border-[#F5C518]/30 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518]/15 px-3 py-1 text-[11px] font-bold text-[#F5C518]">
                <Lock className="h-3.5 w-3.5" />
                LOCKED EPISODE {lockedPromptEp}
              </div>
              <button
                type="button"
                onClick={() => setLockedPromptEp(null)}
                className="rounded-full bg-white/10 p-1 text-white/70 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-white">
                Unlock Episode {lockedPromptEp} Now
              </h3>
              <p className="text-xs text-[#8E8E93] mt-1 leading-relaxed">
                Continue <span className="text-white font-semibold">{series.title}</span> with serialized consequences carried directly from Episode {lockedPromptEp - 1}.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#0E0E10] border border-white/10 px-4 py-3 text-xs">
              <span className="text-[#8E8E93]">Your Coin Balance</span>
              <span className="inline-flex items-center gap-1.5 font-extrabold text-[#F5C518] text-sm">
                <Coins className="h-4 w-4" /> {coins} Coins
              </span>
            </div>

            <div className="space-y-2.5">
              <button
                id="btn-confirm-coin-unlock"
                type="button"
                disabled={unlocking}
                onClick={handleConfirmUnlock}
                className="w-full rounded-full bg-[#F5C518] py-3 text-sm font-extrabold text-[#0A0A0A] hover:bg-[#EAB308] transition disabled:opacity-50 cursor-pointer"
              >
                {unlocking
                  ? `Generating & Unlocking EP ${lockedPromptEp}...`
                  : `Unlock Episode ${lockedPromptEp} · ${UNLOCK_COST} Coins`}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onEarnAdCoins();
                  }}
                  className="rounded-full border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white hover:bg-white/10 cursor-pointer"
                >
                  Watch Ad (+40 Coins)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLockedPromptEp(null);
                    onOpenVip();
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 py-2.5 text-xs font-bold text-[#F5C518] cursor-pointer"
                >
                  <Crown className="h-3.5 w-3.5" /> Get VIP
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
