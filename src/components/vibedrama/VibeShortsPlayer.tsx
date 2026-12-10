"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  ChevronLeft,
  Clapperboard,
  Flame,
  GitBranch,
  Heart,
  Layers,
  Pause,
  Play,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type {
  CharacterDTO,
  EpisodeDTO,
  RelationshipDTO,
  SeriesDTO,
} from "@/types/studio";
import { CinematicArtCanvas } from "@/components/CinematicArtCanvas";
import {
  computeEpisodeTimeline,
  formatTimecode,
  VIDEO_FPS,
} from "@/remotion/constants";

const GEMINI_TTS_VOICES = ["Zephyr", "Puck", "Kore", "Fenrir"] as const;

export interface CanonChoiceRecord {
  id: string;
  seriesId: string;
  seriesTitle: string;
  episodeNumber: number;
  choiceLabel: string;
  consequenceSummary: string;
  trustDelta: number;
  timestamp: string;
}

interface VibeShortsPlayerProps {
  series: SeriesDTO;
  episodeNumber: number;
  isLiked: boolean;
  isSaved: boolean;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  onToggleLike: (seriesId: string) => void;
  onToggleSave: (seriesId: string) => void;
  onSelectEpisodeNumber: (epNum: number) => void;
  onGenerateNextEpisode: (seriesId: string, epNum: number) => Promise<boolean>;
  onApplyBranchChoice: (
    seriesId: string,
    rel: RelationshipDTO | null,
    choice: {
      episodeNumber: number;
      label: string;
      consequenceSummary: string;
      trustDelta: number;
      nextStatus: RelationshipDTO["status"];
    }
  ) => void;
  onOpenInStudio: () => void;
  onSceneMediaUpdated: (
    seriesId: string,
    sceneId: string,
    patch: { videoUrl?: string | null; audioUrl?: string | null }
  ) => void;
  onBackHome: () => void;
  onNextSeries: () => void;
  onToast: (msg: string) => void;
}

function formatCompact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

export const VibeShortsPlayer: React.FC<VibeShortsPlayerProps> = ({
  series,
  episodeNumber,
  isLiked,
  isSaved,
  voiceEnabled,
  onToggleVoice,
  onToggleLike,
  onToggleSave,
  onSelectEpisodeNumber,
  onGenerateNextEpisode,
  onApplyBranchChoice,
  onOpenInStudio,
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
  const [showEpisodes, setShowEpisodes] = useState(false);
  const [showChoiceCard, setShowChoiceCard] = useState(false);
  const [advancingNext, setAdvancingNext] = useState(false);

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
    if (sceneAudioRef.current) sceneAudioRef.current.pause();
  };

  useEffect(() => {
    stopSceneAudio();
    lastAudioSceneIdRef.current = null;
    setFrame(0);
    setShowChoiceCard(false);
    setPlaying(true);
    return () => stopSceneAudio();
  }, [series.id, episodeNumber]);

  useEffect(() => {
    if (!playing || !timeline) return;
    let rafId = 0;
    lastTickRef.current = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;
      setFrame((prev) => {
        const next = prev + dt * VIDEO_FPS;
        if (next >= timeline.outroStartFrame) {
          setPlaying(false);
          setShowChoiceCard(true);
          return timeline.outroStartFrame;
        }
        return next;
      });
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [playing, timeline]);

  const safeFrame = timeline
    ? Math.min(timeline.totalFrames - 1, Math.max(0, Math.floor(frame)))
    : 0;
  const activeSceneSlot = timeline
    ? timeline.scenes.find(
        (s) => safeFrame >= s.startFrame && safeFrame < s.endFrame
      ) ?? timeline.scenes[timeline.scenes.length - 1]
    : null;
  const currentScene = activeSceneSlot?.scene ?? null;

  // Sync Gemini 2.5 Flash Preview TTS WAV playback (muted automatically when an MP4 clip plays)
  useEffect(() => {
    const audioEl = sceneAudioRef.current;
    if (!audioEl) return;

    if (
      !playing ||
      !voiceEnabled ||
      showChoiceCard ||
      !currentScene ||
      currentScene.videoUrl
    ) {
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
      audioEl.play().catch(() => {});
      return;
    }

    audioEl.pause();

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
        return { speaker, voiceName, emotion: line.emotion, text: line.text };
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
    showChoiceCard,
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

  // Find live relationship between the two featured characters (or primary relationship)
  const activeRel =
    series.relationships.find(
      (r) =>
        featuredChars.length >= 2 &&
        ((r.fromCharId === featuredChars[0].id &&
          r.toCharId === featuredChars[1].id) ||
          (r.fromCharId === featuredChars[1].id &&
            r.toCharId === featuredChars[0].id))
    ) ??
    series.relationships[0] ??
    null;

  const leadA = featuredChars[0]?.name.split(" ")[0] ?? "Lead";
  const leadB = featuredChars[1]?.name.split(" ")[0] ?? "Rival";

  const choices = [
    {
      key: "escalate",
      badge: "ESCALATE · TRUST -30",
      label: `Expose ${leadB} in front of everyone`,
      detail: `${leadA} drops the proof publicly—fracturing the friend group permanently.`,
      trustDelta: -30,
      nextStatus: "FEUDING" as const,
      color: "border-[#FF4D3D]/50 bg-[#FF4D3D]/15 text-[#FFB4AC]",
    },
    {
      key: "confront",
      badge: "CONFRONT · TRUST +20",
      label: `Meet ${leadB} alone after fifth period`,
      detail: `${leadA} holds the leak back for 24 hours to hear the real reason behind it.`,
      trustDelta: 20,
      nextStatus: "COMPLICATED" as const,
      color: "border-[#C8FF2E]/50 bg-[#C8FF2E]/12 text-[#E4FF8E]",
    },
  ];

  const handleChooseBranch = async (choice: (typeof choices)[number]) => {
    stopSceneAudio();
    onApplyBranchChoice(series.id, activeRel, {
      episodeNumber,
      label: choice.label,
      consequenceSummary: choice.detail,
      trustDelta: choice.trustDelta,
      nextStatus: choice.nextStatus,
    });

    const nextEpNum = episodeNumber + 1;
    const exists = series.episodes.some((e) => e.episodeNumber === nextEpNum);
    if (exists) {
      setShowChoiceCard(false);
      onSelectEpisodeNumber(nextEpNum);
      return;
    }

    setAdvancingNext(true);
    try {
      const ok = await onGenerateNextEpisode(series.id, nextEpNum);
      if (ok) {
        setShowChoiceCard(false);
        onSelectEpisodeNumber(nextEpNum);
      }
    } finally {
      setAdvancingNext(false);
    }
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const targetFrame = Math.floor(ratio * timeline.outroStartFrame);
    stopSceneAudio();
    lastAudioSceneIdRef.current = null;
    setShowChoiceCard(false);
    setFrame(targetFrame);
  };

  const totalProgressPct =
    (safeFrame / Math.max(1, timeline.outroStartFrame)) * 100;

  return (
    <div className="w-full max-w-6xl mx-auto lg:py-6 lg:px-6 pb-20 lg:pb-8 grid lg:grid-cols-[410px_1fr] gap-6 items-start">
      <audio ref={sceneAudioRef} playsInline className="hidden" />

      {/* LEFT / MAIN: 9:16 VERTICAL INTERACTIVE STAGE */}
      <div className="relative w-full h-[calc(100dvh-64px)] lg:h-[740px] lg:rounded-3xl overflow-hidden bg-[#06060A] lg:border lg:border-white/12 shadow-[0_24px_80px_rgba(0,0,0,0.8)] select-none">
        <div
          onClick={() => {
            if (showChoiceCard) return;
            setPlaying((p) => {
              if (p) stopSceneAudio();
              return !p;
            });
          }}
          className="absolute inset-0 cursor-pointer"
        >
          {sc.videoUrl ? (
            <div className="relative w-full h-full bg-black">
              <video
                key={sc.videoUrl}
                src={sc.videoUrl}
                autoPlay={playing && !showChoiceCard}
                muted={!voiceEnabled}
                loop
                playsInline
                ref={(el) => {
                  if (!el) return;
                  el.muted = !voiceEnabled;
                  if (playing && !showChoiceCard) el.play().catch(() => {});
                  else el.pause();
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent via-55% to-black/92 pointer-events-none" />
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
              isTalking={playing && !showChoiceCard && Boolean(activeLine)}
              featuredCharacters={featuredChars}
            />
          )}

          {/* Viral Group Chat Overlay */}
          {sc.locationKey === "GROUP_CHAT" && !showChoiceCard && (
            <div className="absolute inset-x-5 top-28 z-10 space-y-2.5 pointer-events-none">
              <div className="inline-flex items-center gap-2 rounded-full bg-black/80 border border-[#C8FF2E]/40 px-3 py-1 backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-[#FF4D3D] animate-pulse" />
                <span className="font-mono-code text-[10px] font-bold tracking-wider text-[#F7F5F0]">
                  LEAKED THREAD · LIVE
                </span>
              </div>
              {activeSceneSlot.lineSlots
                .filter((ls) => safeFrame >= ls.startFrame - 5)
                .map((ls) => (
                  <div
                    key={ls.line.id}
                    className="rounded-2xl border border-white/15 bg-[#0E0D15]/92 backdrop-blur-md p-3.5 shadow-2xl max-w-[88%]"
                  >
                    <div className="font-mono-code text-[10px] font-bold text-[#C8FF2E] mb-1">
                      {ls.line.speakerLabel}
                    </div>
                    <p className="text-[13px] font-semibold text-[#F7F5F0] leading-snug">
                      {ls.line.text}
                    </p>
                  </div>
                ))}
            </div>
          )}

          {!playing && !showChoiceCard && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 pointer-events-none">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0B0A0F]/80 border border-[#C8FF2E]/50 text-[#C8FF2E]">
                <Play className="h-7 w-7 fill-current ml-1" />
              </div>
            </div>
          )}
        </div>

        {/* Top HUD: Back + Scene Tag + Live Cast Tension Pill */}
        <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-6 bg-gradient-to-b from-black/85 via-black/40 to-transparent pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Back to Now Airing"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="rounded-full bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1 truncate">
              <span className="font-mono-code text-[10px] font-semibold tracking-wider text-white/90 uppercase">
                {sc.locationTag}
              </span>
            </div>
          </div>

          {activeRel && (
            <div className="pointer-events-auto shrink-0 inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-md border border-[#FF4D3D]/45 px-2.5 py-1 text-[10px] font-bold text-[#FFB4AC]">
              <Flame className="h-3 w-3 text-[#FF4D3D]" />
              <span>
                Trust {activeRel.trustScore > 0 ? `+${activeRel.trustScore}` : activeRel.trustScore}
              </span>
            </div>
          )}
        </div>

        {/* Right Floating Stage Rail */}
        {!showChoiceCard && (
          <div className="absolute right-2.5 bottom-40 z-20 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleLike(series.id)}
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-white/15 ${
                  isLiked ? "text-[#FF4D3D]" : "text-white"
                }`}
              >
                <Heart className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
              </span>
              <span className="text-[10px] font-bold text-white drop-shadow">
                {formatCompact(series.likesCount + (isLiked ? 1 : 0))}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(series.id)}
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-white/15 ${
                  isSaved ? "text-[#C8FF2E]" : "text-white"
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`}
                />
              </span>
              <span className="text-[10px] font-bold text-white drop-shadow">
                {isSaved ? "Saved" : "Save"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                stopSceneAudio();
                setShowChoiceCard(true);
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8FF2E] text-[#0B0A0F] shadow-lg">
                <GitBranch className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-extrabold text-[#C8FF2E] drop-shadow">
                Decide
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowEpisodes(true)}
              className="flex flex-col items-center gap-0.5 cursor-pointer lg:hidden"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white">
                <Layers className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-bold text-white drop-shadow">
                EP {episodeNumber}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                stopSceneAudio();
                onOpenInStudio();
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white">
                <Clapperboard className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-bold text-white/90 drop-shadow">
                Room
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (voiceEnabled) stopSceneAudio();
                onToggleVoice();
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-white/15 cursor-pointer"
            >
              {voiceEnabled ? (
                <Volume2 className="h-4 w-4 text-[#C8FF2E]" />
              ) : (
                <VolumeX className="h-4 w-4 text-white/55" />
              )}
            </button>
          </div>
        )}

        {/* Synced Karaoke Captions & Bottom Controls */}
        {!showChoiceCard && (
          <div className="absolute inset-x-0 bottom-3 z-20 px-4 pr-14 pointer-events-none space-y-2.5">
            {activeLine && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#C8FF2E] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#0B0A0F]">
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
                    <span className="rounded bg-[#C8FF2E]/20 border border-[#C8FF2E]/40 px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-[#C8FF2E]">
                      GEMINI TTS
                    </span>
                  ) : null}
                </div>

                <div className="rounded-xl bg-[#0B0A0F]/80 backdrop-blur-md border border-white/12 px-3.5 py-2.5 shadow-2xl">
                  <p className="text-[14.5px] font-bold leading-snug tracking-tight flex flex-wrap gap-x-1 gap-y-0.5">
                    {words.map((word, wIdx) => {
                      const isCurrent = wIdx === activeWordIdx;
                      const isSpoken = wIdx < activeWordIdx;
                      return (
                        <span
                          key={`${activeLine.id}-${wIdx}`}
                          className={
                            isCurrent
                              ? "bg-[#C8FF2E] text-[#0B0A0F] px-1 rounded font-extrabold"
                              : isSpoken
                                ? "text-[#F7F5F0]"
                                : "text-white/50"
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

            <div className="pointer-events-auto flex items-center justify-between gap-2 pt-0.5">
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[#F7F5F0] truncate">
                  {series.title}
                </h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono-code text-[10px] text-[#C8FF2E] font-bold">
                    EP {episodeNumber}: {episode.title}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPlaying((p) => {
                    if (p) stopSceneAudio();
                    return !p;
                  });
                }}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-black/65 border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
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
            </div>

            {/* Scrubber */}
            <div
              onClick={handleScrub}
              className="pointer-events-auto h-2.5 flex items-center cursor-pointer"
            >
              <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-[#C8FF2E] transition-all duration-75"
                  style={{ width: `${totalProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* SIGNATURE UNIQUE OVERLAY: INTERACTIVE CLIFFHANGER CONSEQUENCE CHOICE */}
        {showChoiceCard && (
          <div className="absolute inset-0 z-30 bg-[#0B0A0F]/92 backdrop-blur-md p-5 flex flex-col justify-center space-y-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF2E]/15 border border-[#C8FF2E]/40 px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#C8FF2E]">
                <GitBranch className="h-3.5 w-3.5" />
                EPISODE {episodeNumber} CLIFFHANGER · YOUR CALL
              </div>
              <h3 className="font-serif-drama text-2xl font-bold text-[#F7F5F0] leading-tight">
                What happens next is permanent.
              </h3>
              <p className="text-xs text-[#A5A1B2] leading-relaxed">
                {episode.cliffhanger || episode.nextEpisodeTease}
              </p>
            </div>

            <div className="space-y-2.5">
              {choices.map((ch) => (
                <button
                  key={ch.key}
                  type="button"
                  disabled={advancingNext}
                  onClick={() => handleChooseBranch(ch)}
                  className={`w-full text-left rounded-2xl border p-3.5 space-y-1 transition hover:scale-[1.01] cursor-pointer disabled:opacity-50 ${ch.color}`}
                >
                  <div className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider">
                    {ch.badge}
                  </div>
                  <div className="text-sm font-extrabold text-[#F7F5F0]">
                    {advancingNext ? "Writing Episode Fallout..." : ch.label}
                  </div>
                  <p className="text-[11px] text-white/75 leading-snug">
                    {ch.detail}
                  </p>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowChoiceCard(false);
                  setFrame(0);
                  setPlaying(true);
                }}
                className="text-xs font-bold text-[#9A96A6] hover:text-white cursor-pointer"
              >
                ↺ Replay Episode {episodeNumber}
              </button>
              <button
                type="button"
                onClick={onNextSeries}
                className="text-xs font-bold text-[#C8FF2E] cursor-pointer"
              >
                Switch Series →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT PANE (DESKTOP) — LIVE STORYBOARD, SCENE JUMP & CONSEQUENCE HUD */}
      <div className="hidden lg:flex flex-col gap-4">
        <div className="rounded-3xl border border-white/10 bg-[#14131B] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#C8FF2E]">
                NOW PLAYING · {series.genreLabel}
              </span>
              <h1 className="font-serif-drama text-2xl font-bold text-[#F7F5F0] mt-1">
                {series.title}
              </h1>
              <p className="text-xs text-[#A5A1B2] mt-1 leading-relaxed">
                {series.tagline}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(
                      `Directing "${series.title}" EP ${episodeNumber} on VibeDrama`
                    );
                  }
                  onToast("Copied VibeDrama episode link!");
                }}
                className="rounded-full border border-white/15 bg-white/5 p-2 text-white/80 hover:text-white cursor-pointer"
                title="Share"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  stopSceneAudio();
                  onOpenInStudio();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF2E] px-4 py-2 text-xs font-extrabold text-[#0B0A0F] cursor-pointer"
              >
                <Clapperboard className="h-3.5 w-3.5" />
                Open Writers&apos; Room
              </button>
            </div>
          </div>

          {/* Season Episode Strip — Zero Paywalls */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#9A96A6]">
              <span>SEASON EPISODES (ALL UNLOCKED)</span>
              <span className="font-mono-code text-[#C8FF2E]">
                {series.episodes.length} WRITTEN
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {series.episodes.map((ep) => {
                const active = ep.episodeNumber === episodeNumber;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => onSelectEpisodeNumber(ep.episodeNumber)}
                    className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                      active
                        ? "border-[#C8FF2E] bg-[#C8FF2E]/15 text-[#F7F5F0]"
                        : "border-white/10 bg-[#0B0A0F] text-[#A5A1B2] hover:border-white/25"
                    }`}
                  >
                    <div className="font-mono-code text-[10px] font-bold text-[#C8FF2E]">
                      EP {ep.episodeNumber}
                    </div>
                    <div className="text-xs font-bold truncate max-w-[130px]">
                      {ep.title}
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                disabled={advancingNext}
                onClick={async () => {
                  setAdvancingNext(true);
                  const nextNum = series.episodes.length + 1;
                  const ok = await onGenerateNextEpisode(series.id, nextNum);
                  setAdvancingNext(false);
                  if (ok) onSelectEpisodeNumber(nextNum);
                }}
                className="rounded-xl border border-dashed border-[#C8FF2E]/40 bg-[#C8FF2E]/5 px-3.5 py-2 text-xs font-bold text-[#C8FF2E] hover:bg-[#C8FF2E]/15 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5 inline mr-1" />
                {advancingNext ? "Writing..." : `+ Write EP ${series.episodes.length + 1}`}
              </button>
            </div>
          </div>
        </div>

        {/* Live Scene Breakdown & Jump List */}
        <div className="rounded-3xl border border-white/10 bg-[#14131B] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#9A96A6]">
              Live Scene Breakdown · Click to Jump
            </h2>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                stopSceneAudio();
                setShowChoiceCard(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#C8FF2E]/40 bg-[#C8FF2E]/10 px-3 py-1 text-[11px] font-bold text-[#C8FF2E] cursor-pointer"
            >
              <GitBranch className="h-3 w-3" />
              Trigger Cliffhanger Choice
            </button>
          </div>
          <div className="space-y-2">
            {timeline.scenes.map((slot) => {
              const active = slot.scene.id === sc.id && !showChoiceCard;
              return (
                <button
                  key={slot.scene.id}
                  type="button"
                  onClick={() => {
                    stopSceneAudio();
                    lastAudioSceneIdRef.current = null;
                    setShowChoiceCard(false);
                    setFrame(slot.startFrame + 1);
                    setPlaying(true);
                  }}
                  className={`w-full text-left rounded-2xl border p-3 transition cursor-pointer flex items-start justify-between gap-3 ${
                    active
                      ? "border-[#C8FF2E] bg-[#C8FF2E]/10"
                      : "border-white/[0.07] bg-[#0B0A0F] hover:border-white/20"
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code text-[10px] font-bold text-[#C8FF2E]">
                        SC {slot.scene.sceneOrder}
                      </span>
                      <span className="font-mono-code text-[10px] text-[#9A96A6] uppercase">
                        {slot.scene.locationTag}
                      </span>
                    </div>
                    <p className="text-xs text-[#F7F5F0]/85 line-clamp-1">
                      {slot.scene.lines[0]?.speakerLabel}: &ldquo;
                      {slot.scene.lines[0]?.text}&rdquo;
                    </p>
                  </div>
                  <span className="shrink-0 font-mono-code text-[10px] text-[#9A96A6]">
                    {slot.scene.videoUrl ? "MP4" : `${slot.scene.durationSeconds}s`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Episodes Drawer (Zero Paywalls!) */}
      {showEpisodes && (
        <div
          onClick={() => setShowEpisodes(false)}
          className="fixed inset-0 z-40 bg-black/75 flex items-end justify-center lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl bg-[#14131B] border-t border-white/10 p-5 pb-8 space-y-4 max-h-[75dvh] flex flex-col"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#F7F5F0]">
                  {series.title}
                </h3>
                <p className="text-xs text-[#9A96A6]">
                  All episodes unlocked · Choices shape the next chapter
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEpisodes(false)}
                className="rounded-full bg-white/10 p-1.5 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 overflow-y-auto">
              {series.episodes.map((ep) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => {
                    setShowEpisodes(false);
                    onSelectEpisodeNumber(ep.episodeNumber);
                  }}
                  className={`rounded-xl border p-3 text-left cursor-pointer ${
                    ep.episodeNumber === episodeNumber
                      ? "border-[#C8FF2E] bg-[#C8FF2E]/15 text-white"
                      : "border-white/10 bg-[#0B0A0F] text-[#A5A1B2]"
                  }`}
                >
                  <div className="font-mono-code text-[10px] font-bold text-[#C8FF2E]">
                    EPISODE {ep.episodeNumber}
                  </div>
                  <div className="text-xs font-bold truncate mt-0.5">
                    {ep.title}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
