"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Cpu,
  Film,
  GitBranch,
  Loader2,
  Mic,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  Volume2,
} from "lucide-react";
import {
  CORE_THEMES,
  LOCATION_LABELS,
  STUDIO_SETTINGS,
  type EpisodeDTO,
  type LocationKey,
  type PosterThemeKey,
  type RelationshipDTO,
  type SceneDTO,
  type SeriesDTO,
} from "@/types/studio";
import { CINEMATIC_PALETTES } from "@/services/mediaProvider";
import type { PipelineStepReport } from "@/services/aiPipeline";
import { RelationshipGraph } from "./RelationshipGraph";
import type { CanonChoiceRecord } from "./VibeShortsPlayer";

const GEMINI_TTS_VOICES = ["Zephyr", "Puck", "Kore", "Fenrir"] as const;
const PALETTE_KEYS = Object.keys(CINEMATIC_PALETTES) as PosterThemeKey[];

type StudioSubTab = "script" | "cast" | "create";

interface VibeStudioPanelProps {
  catalog: SeriesDTO[];
  activeSeries: SeriesDTO;
  activeEpisodeNum: number;
  initialSubTab?: StudioSubTab;
  canonChoices: CanonChoiceRecord[];
  onSelectSeries: (seriesId: string) => void;
  onSelectEpisodeNum: (epNum: number) => void;
  onWatchEpisode: (seriesId: string, epNum: number) => void;
  onSceneMediaUpdated: (
    seriesId: string,
    sceneId: string,
    patch: { videoUrl?: string | null; audioUrl?: string | null }
  ) => void;
  onEpisodeUpdated: (seriesId: string, updated: EpisodeDTO) => void;
  onRelationshipUpdated: (
    seriesId: string,
    relId: string,
    patch: Partial<RelationshipDTO>
  ) => void;
  onSeriesCreated: (series: SeriesDTO, report?: PipelineStepReport) => void;
  onToast: (msg: string) => void;
}

export const VibeStudioPanel: React.FC<VibeStudioPanelProps> = ({
  catalog,
  activeSeries,
  activeEpisodeNum,
  initialSubTab = "script",
  canonChoices,
  onSelectSeries,
  onSelectEpisodeNum,
  onWatchEpisode,
  onSceneMediaUpdated,
  onEpisodeUpdated,
  onRelationshipUpdated,
  onSeriesCreated,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<StudioSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const sourceEpisode = useMemo(
    () =>
      activeSeries.episodes.find(
        (e) => e.episodeNumber === activeEpisodeNum
      ) ??
      activeSeries.episodes[0] ??
      null,
    [activeSeries.episodes, activeEpisodeNum]
  );

  const [draft, setDraft] = useState<EpisodeDTO | null>(sourceEpisode);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingSceneId, setUploadingSceneId] = useState<string | null>(null);
  const [ttsLoadingSceneId, setTtsLoadingSceneId] = useState<string | null>(
    null
  );
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Pitch New Series state ($0 Free Tier default)
  const [premise, setPremise] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [setting, setSetting] = useState<string>(STUDIO_SETTINGS[0].id);
  const [posterTheme, setPosterTheme] = useState<PosterThemeKey>("group_chat");
  const [themes, setThemes] = useState<string[]>([
    "Rumors & Viral Leaks",
    "Class Divide",
    "Loyalty & Betrayal",
  ]);
  const [generateVideos, setGenerateVideos] = useState(false);
  const [hasGeminiKey, setHasGeminiKey] = useState<boolean | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (sourceEpisode) {
      setDraft(JSON.parse(JSON.stringify(sourceEpisode)) as EpisodeDTO);
      setIsDirty(false);
    }
  }, [sourceEpisode]);

  useEffect(() => {
    fetch("/api/generate-series")
      .then((r) => r.json())
      .then((d) => setHasGeminiKey(Boolean(d.hasGeminiKey)))
      .catch(() => setHasGeminiKey(false));
    return () => {
      previewAudioRef.current?.pause();
    };
  }, []);

  const charVoiceMap = useMemo(() => {
    const map = new Map<string, string>();
    activeSeries.characters.forEach((c, idx) => {
      const v = c.voiceName || GEMINI_TTS_VOICES[idx % GEMINI_TTS_VOICES.length];
      map.set(c.id, v);
      map.set(c.name.toLowerCase(), v);
    });
    return map;
  }, [activeSeries.characters]);

  const seriesChoices = useMemo(
    () => canonChoices.filter((c) => c.seriesId === activeSeries.id),
    [canonChoices, activeSeries.id]
  );

  const patchLocalScene = (sceneId: string, patch: Partial<SceneDTO>) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            scenes: prev.scenes.map((sc) =>
              sc.id === sceneId ? { ...sc, ...patch } : sc
            ),
          }
        : prev
    );
  };

  const handleUploadClip = async (scene: SceneDTO, file: File) => {
    setUploadingSceneId(scene.id);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/scenes/${scene.id}/upload-clip`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.videoUrl) throw new Error(data.error || "Upload failed");
      patchLocalScene(scene.id, { videoUrl: data.videoUrl });
      onSceneMediaUpdated(activeSeries.id, scene.id, { videoUrl: data.videoUrl });
      onToast(`Attached MP4 clip to Scene ${scene.sceneOrder}!`);
    } catch {
      const objectUrl = URL.createObjectURL(file);
      patchLocalScene(scene.id, { videoUrl: objectUrl });
      onSceneMediaUpdated(activeSeries.id, scene.id, { videoUrl: objectUrl });
      onToast(`Attached local MP4 clip to Scene ${scene.sceneOrder}`);
    } finally {
      setUploadingSceneId(null);
    }
  };

  const handleRemoveClip = async (scene: SceneDTO) => {
    patchLocalScene(scene.id, { videoUrl: null });
    onSceneMediaUpdated(activeSeries.id, scene.id, { videoUrl: null });
    try {
      await fetch(`/api/scenes/${scene.id}/upload-clip`, { method: "DELETE" });
    } catch {
      // non-fatal
    }
    onToast(`Removed MP4 clip from Scene ${scene.sceneOrder}`);
  };

  const handleGenerateSceneTts = async (scene: SceneDTO) => {
    if (scene.lines.length === 0) {
      onToast("Add at least one dialogue line first.");
      return;
    }
    setTtsLoadingSceneId(scene.id);
    try {
      const turns = scene.lines.map((line, idx) => {
        const speaker = line.speakerLabel || "Character";
        const voiceName =
          (line.characterId ? charVoiceMap.get(line.characterId) : undefined) ??
          charVoiceMap.get(speaker.toLowerCase()) ??
          GEMINI_TTS_VOICES[idx % GEMINI_TTS_VOICES.length];
        return { speaker, voiceName, emotion: line.emotion, text: line.text };
      });
      const res = await fetch("/api/scenes/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sceneId: scene.id, turns }),
      });
      const data = await res.json();
      if (data.mode === "no_key") {
        onToast("Set GEMINI_API_KEY on the server to synthesize Free Tier TTS.");
        return;
      }
      if (!data.audioUrl) {
        onToast(data.error || "Gemini TTS returned no audio.");
        return;
      }
      patchLocalScene(scene.id, { audioUrl: data.audioUrl });
      onSceneMediaUpdated(activeSeries.id, scene.id, {
        audioUrl: data.audioUrl,
      });
      onToast(`Gemini 2.5 Flash TTS ready for Scene ${scene.sceneOrder}!`);
    } catch {
      onToast("Could not synthesize Gemini TTS right now.");
    } finally {
      setTtsLoadingSceneId(null);
    }
  };

  const handlePreviewAudio = (audioUrl: string) => {
    if (!previewAudioRef.current) previewAudioRef.current = new Audio();
    previewAudioRef.current.pause();
    previewAudioRef.current.src = audioUrl;
    previewAudioRef.current.play().catch(() => {});
  };

  const handleSaveScript = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/episodes/${draft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      onEpisodeUpdated(activeSeries.id, data.episode ?? draft);
      setIsDirty(false);
      onToast(`Saved EP ${draft.episodeNumber} edits!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not save edits");
    } finally {
      setSaving(false);
    }
  };

  const handleTrustChange = async (rel: RelationshipDTO, nextTrust: number) => {
    onRelationshipUpdated(activeSeries.id, rel.id, { trustScore: nextTrust });
    try {
      await fetch(`/api/relationships/${rel.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trustScore: nextTrust }),
      });
    } catch {
      // memory store fallback
    }
  };

  const toggleTheme = (th: string) => {
    setThemes((prev) =>
      prev.includes(th)
        ? prev.length > 1
          ? prev.filter((x) => x !== th)
          : prev
        : prev.length < 4
          ? [...prev, th]
          : prev
    );
  };

  const handleCreateShow = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/generate-series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          premise:
            premise.trim() ||
            (newTitle.trim()
              ? `A grounded teen micro-drama called "${newTitle.trim()}" about ${themes.join(", ")}.`
              : "A leaked voice memo exposes an academic cover-up right before midterms."),
          title: newTitle.trim() || undefined,
          setting,
          posterTheme,
          episodeCount: 3,
          totalEpisodes: 5,
          themes,
          fullAiVideoMode: Boolean(hasGeminiKey && generateVideos),
          generateVideos: Boolean(hasGeminiKey && generateVideos),
          maxVideoScenes: 4,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create show");
      setPremise("");
      setNewTitle("");
      onSeriesCreated(data.series, data.pipelineReport);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to pitch series");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 lg:px-6 pt-5 pb-28 lg:pb-12 space-y-6">
      {/* Writers' Room Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <span className="font-mono-code text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8FF2E]">
            VIBEDRAMA WRITERS&apos; ROOM
          </span>
          <h1 className="font-serif-drama text-2xl sm:text-3xl font-bold text-[#F7F5F0] mt-1">
            Direct, Branch &amp; Assemble
          </h1>
          <p className="text-xs text-[#9A96A6] mt-1">
            Shape cast relationships, attach external MP4 clips per scene, voice lines with Free Tier Gemini TTS, or pitch a brand-new season.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#14131B] p-1 border border-white/10">
            {(
              [
                { id: "script", label: "Scene Director & MP4s", icon: Film },
                { id: "cast", label: "Story Web & Cast", icon: Users },
                { id: "create", label: "Pitch New Series", icon: Plus },
              ] as Array<{
                id: StudioSubTab;
                label: string;
                icon: React.ComponentType<{ className?: string }>;
              }>
            ).map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-[#C8FF2E] text-[#0B0A0F]"
                      : "text-[#9A96A6] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onWatchEpisode(activeSeries.id, activeEpisodeNum)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C8FF2E]/45 bg-[#C8FF2E]/10 px-4 py-2 text-xs font-extrabold text-[#C8FF2E] hover:bg-[#C8FF2E]/20 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Play on Stage
          </button>
        </div>
      </div>

      {/* Active Series & Episode Bar */}
      {subTab !== "create" && (
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={activeSeries.id}
            onChange={(e) => {
              onSelectSeries(e.target.value);
              onSelectEpisodeNum(1);
            }}
            className="rounded-xl border border-white/12 bg-[#14131B] px-3.5 py-2 text-xs font-bold text-[#F7F5F0] min-w-[220px]"
          >
            {catalog.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeSeries.episodes.map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => onSelectEpisodeNum(ep.episodeNumber)}
                className={`rounded-lg px-3 py-1.5 font-mono-code text-xs font-bold border transition cursor-pointer ${
                  ep.episodeNumber === activeEpisodeNum
                    ? "border-[#C8FF2E] bg-[#C8FF2E] text-[#0B0A0F]"
                    : "border-white/10 bg-[#14131B] text-[#9A96A6] hover:text-white"
                }`}
              >
                EP {ep.episodeNumber}
              </button>
            ))}
          </div>

          {subTab === "script" && isDirty && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveScript}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-xs font-extrabold text-[#04130D] cursor-pointer disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Episode Script"}
            </button>
          )}
        </div>
      )}

      {/* ================= TAB 1: SCENE DIRECTOR & MP4 CLIPS ================= */}
      {subTab === "script" && draft && (
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/[0.08] bg-[#14131B] p-4 space-y-1">
              <span className="font-mono-code text-[10px] font-bold uppercase text-[#FF4D3D]">
                A-PLOT · REAL-LIFE STAKES
              </span>
              <div className="text-sm font-extrabold text-[#F7F5F0]">
                {draft.aPlotTitle}
              </div>
              <p className="text-xs text-[#9A96A6] leading-relaxed">
                {draft.aPlotSummary}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#14131B] p-4 space-y-1">
              <span className="font-mono-code text-[10px] font-bold uppercase text-[#818CF8]">
                B-PLOT · SOCIAL FALLOUT
              </span>
              <div className="text-sm font-extrabold text-[#F7F5F0]">
                {draft.bPlotTitle}
              </div>
              <p className="text-xs text-[#9A96A6] leading-relaxed">
                {draft.bPlotSummary}
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {draft.scenes.map((scene, sIdx) => {
              const isUploading = uploadingSceneId === scene.id;
              const isTtsLoading = ttsLoadingSceneId === scene.id;
              return (
                <div
                  key={scene.id}
                  className="rounded-2xl border border-white/10 bg-[#14131B] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="rounded bg-[#C8FF2E] px-2 py-0.5 font-mono-code text-[10px] font-black text-[#0B0A0F] shrink-0">
                        SC {scene.sceneOrder}
                      </span>
                      <span className="font-mono-code text-[10px] uppercase text-white/85 truncate">
                        {scene.beatType.replace(/_/g, " ")}
                      </span>
                    </div>
                    <span className="font-mono-code text-[10px] text-[#9A96A6]">
                      {scene.durationSeconds}s
                    </span>
                  </div>

                  {/* Upload MP4 Clip + Gemini TTS */}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={(el) => {
                        fileInputRefs.current[scene.id] = el;
                      }}
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadClip(scene, file);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => fileInputRefs.current[scene.id]?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF2E] px-3 py-1.5 text-[11px] font-extrabold text-[#0B0A0F] hover:bg-[#D8FF63] disabled:opacity-50 cursor-pointer"
                    >
                      {isUploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {isUploading
                        ? "Uploading..."
                        : scene.videoUrl
                          ? "Replace MP4 Clip"
                          : "Upload MP4 Clip"}
                    </button>

                    <button
                      type="button"
                      disabled={isTtsLoading}
                      onClick={() => handleGenerateSceneTts(scene)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-[#F7F5F0] hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                    >
                      {isTtsLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C8FF2E]" />
                      ) : (
                        <Mic className="h-3.5 w-3.5 text-[#C8FF2E]" />
                      )}
                      {isTtsLoading
                        ? "Voicing..."
                        : scene.audioUrl
                          ? "Re-Voice TTS"
                          : "Gemini TTS ($0)"}
                    </button>
                  </div>

                  {(scene.videoUrl || scene.audioUrl) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {scene.videoUrl && (
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 px-2.5 py-1 text-[10px] font-bold text-[#6EE7B7]">
                          <Video className="h-3 w-3" />
                          <span>MP4 Attached</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveClip(scene)}
                            title="Remove clip"
                            className="ml-1 text-white/60 hover:text-[#FCA5A5] cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                      {scene.audioUrl && (
                        <button
                          type="button"
                          onClick={() => handlePreviewAudio(scene.audioUrl!)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8FF2E]/35 bg-[#C8FF2E]/10 px-2.5 py-1 text-[10px] font-bold text-[#C8FF2E] cursor-pointer"
                        >
                          <Volume2 className="h-3 w-3" />
                          <span>Play Gemini TTS WAV</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={scene.locationKey}
                      onChange={(e) => {
                        patchLocalScene(scene.id, {
                          locationKey: e.target.value as LocationKey,
                        });
                        setIsDirty(true);
                      }}
                      className="rounded-lg border border-white/10 bg-[#0B0A0F] px-2.5 py-1.5 text-xs text-white"
                    >
                      {(Object.keys(LOCATION_LABELS) as LocationKey[]).map(
                        (lk) => (
                          <option key={lk} value={lk}>
                            {LOCATION_LABELS[lk]}
                          </option>
                        )
                      )}
                    </select>
                    <input
                      value={scene.locationTag}
                      onChange={(e) => {
                        patchLocalScene(scene.id, {
                          locationTag: e.target.value,
                        });
                        setIsDirty(true);
                      }}
                      className="rounded-lg border border-white/10 bg-[#0B0A0F] px-2.5 py-1.5 font-mono-code text-[11px] text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    {scene.lines.map((line, lIdx) => (
                      <div
                        key={line.id}
                        className="rounded-xl bg-[#0B0A0F] border border-white/[0.06] px-3 py-2 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-[#C8FF2E]">
                            {line.speakerLabel}
                          </span>
                          <span className="font-mono-code text-[#9A96A6]">
                            {line.emotion}
                          </span>
                        </div>
                        <textarea
                          rows={2}
                          value={line.text}
                          onChange={(e) => {
                            const nextText = e.target.value;
                            setDraft((prev) => {
                              if (!prev) return prev;
                              const scenes = [...prev.scenes];
                              const lines = [...scenes[sIdx].lines];
                              lines[lIdx] = { ...lines[lIdx], text: nextText };
                              scenes[sIdx] = { ...scenes[sIdx], lines };
                              return { ...prev, scenes };
                            });
                            setIsDirty(true);
                          }}
                          className="w-full bg-transparent text-xs text-[#F7F5F0] focus:outline-none resize-none leading-snug"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 2: INTERACTIVE STORY WEB & CAST BIBLE ================= */}
      {subTab === "cast" && (
        <div className="grid lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-4">
            <RelationshipGraph
              characters={activeSeries.characters}
              relationships={activeSeries.relationships}
              onTrustChange={handleTrustChange}
            />

            {/* Canon Decision Log for this Series */}
            <div className="rounded-2xl border border-white/10 bg-[#14131B] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-[#C8FF2E]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#F7F5F0]">
                  Your Canon Choices ({seriesChoices.length})
                </h3>
              </div>
              {seriesChoices.length === 0 ? (
                <p className="text-xs text-[#9A96A6] leading-relaxed">
                  Watch an episode on the Stage and make a cliffhanger choice to permanently bend this cast&apos;s trust web.
                </p>
              ) : (
                <div className="space-y-2">
                  {seriesChoices.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded-xl bg-[#0B0A0F] border border-white/[0.06] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono-code text-[10px]">
                        <span className="text-[#C8FF2E] font-bold">
                          EP {ch.episodeNumber} DECISION
                        </span>
                        <span
                          className={
                            ch.trustDelta >= 0
                              ? "text-[#C8FF2E]"
                              : "text-[#FF4D3D]"
                          }
                        >
                          Trust {ch.trustDelta >= 0 ? `+${ch.trustDelta}` : ch.trustDelta}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#F7F5F0]">
                        {ch.choiceLabel}
                      </div>
                      <p className="text-[11px] text-[#9A96A6]">
                        {ch.consequenceSummary}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Ensemble Cast Bible */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#9A96A6]">
                Ensemble Cast Bible ({activeSeries.characters.length})
              </h2>
              <span className="font-mono-code text-[10px] text-[#C8FF2E]">
                GEMINI TTS VOICES
              </span>
            </div>
            {activeSeries.characters.map((char, idx) => (
              <div
                key={char.id}
                className="rounded-2xl border border-white/10 bg-[#14131B] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 rounded-full flex items-center justify-center font-black text-xs text-white border border-white/15 shrink-0"
                      style={{
                        backgroundColor:
                          char.avatarConfig?.outfitColor || "#2A2438",
                      }}
                    >
                      {char.name
                        .split(" ")
                        .map((p) => p[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-[#F7F5F0]">
                        {char.name}{" "}
                        <span className="text-xs font-normal text-[#9A96A6]">
                          · {char.age}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#C8FF2E] font-semibold">
                        {char.gradeOrRole} · {char.socialCircle}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full border border-white/15 bg-[#0B0A0F] px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-[#F7F5F0]">
                    🎙 {char.voiceName || GEMINI_TTS_VOICES[idx % 4]}
                  </span>
                </div>
                <p className="text-xs text-[#D4D1DD] leading-relaxed">
                  {char.familyPressure}
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-[#0B0A0F] p-2.5">
                    <span className="font-mono-code text-[9px] text-[#FF4D3D] uppercase block font-bold">
                      FLAW
                    </span>
                    <span className="text-white/85">{char.flaw}</span>
                  </div>
                  <div className="rounded-xl bg-[#0B0A0F] p-2.5">
                    <span className="font-mono-code text-[9px] text-[#818CF8] uppercase block font-bold">
                      BAGGAGE / SECRET
                    </span>
                    <span className="text-white/85">{char.baggage}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 3: PITCH NEW SERIES ($0 FREE TIER) ================= */}
      {subTab === "create" && (
        <form
          onSubmit={handleCreateShow}
          className="max-w-2xl rounded-3xl border border-white/10 bg-[#14131B] p-6 space-y-5"
        >
          <div
            className={`rounded-2xl border px-4 py-3 flex items-center gap-2.5 text-xs ${
              hasGeminiKey
                ? "border-[#C8FF2E]/35 bg-[#C8FF2E]/10 text-[#E4FF8E]"
                : "border-white/12 bg-[#0B0A0F] text-[#D4D1DD]"
            }`}
          >
            <Cpu className="h-4 w-4 shrink-0 text-[#C8FF2E]" />
            <span className="font-semibold">
              {hasGeminiKey === null
                ? "Checking $0 Free Tier Gemini pipeline..."
                : hasGeminiKey
                  ? "$0 Free Tier Active: Gemini 2.5 Flash Script + Gemini 2.5 Flash Preview TTS WAV Audio"
                  : "$0 Illustrated Writers' Room Ready (Set GEMINI_API_KEY on server for Free Tier TTS)"}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#9A96A6] mb-1.5">
              Series Premise &amp; Central Dilemma
            </label>
            <textarea
              rows={3}
              value={premise}
              onChange={(e) => setPremise(e.target.value)}
              placeholder="e.g. When the student radio station accidentally airs an unmuted hallway argument, four seniors have 24 hours before the disciplinary board meets..."
              className="w-full rounded-xl border border-white/10 bg-[#0B0A0F] px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:border-[#C8FF2E] focus:outline-none leading-relaxed"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#9A96A6] mb-1.5">
                Working Title (Optional)
              </label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Dead Air"
                className="w-full rounded-xl border border-white/10 bg-[#0B0A0F] px-3.5 py-2 text-xs text-white focus:border-[#C8FF2E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#9A96A6] mb-1.5">
                Setting
              </label>
              <select
                value={setting}
                onChange={(e) => setSetting(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0A0F] px-3.5 py-2 text-xs text-white"
              >
                {STUDIO_SETTINGS.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold text-[#9A96A6] mb-1.5">
              Cinematography Grade
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PALETTE_KEYS.slice(0, 6).map((pk) => {
                const p = CINEMATIC_PALETTES[pk];
                const active = posterTheme === pk;
                return (
                  <button
                    key={pk}
                    type="button"
                    onClick={() => setPosterTheme(pk)}
                    className={`rounded-xl border p-2 text-left transition cursor-pointer ${
                      active
                        ? "border-[#C8FF2E] bg-[#C8FF2E]/10"
                        : "border-white/10 bg-[#0B0A0F]"
                    }`}
                  >
                    <div
                      className="h-3.5 w-full rounded mb-1"
                      style={{
                        background: `linear-gradient(90deg, ${p.bgMid}, ${p.keyLight}, ${p.rimLight})`,
                      }}
                    />
                    <div className="text-[10px] font-semibold text-white/90 truncate">
                      {p.label.split(" ").slice(0, 2).join(" ")}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold text-[#9A96A6] mb-1.5">
              Real-Life Drama Stakes
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CORE_THEMES.map((th) => {
                const picked = themes.includes(th);
                return (
                  <button
                    key={th}
                    type="button"
                    onClick={() => toggleTheme(th)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold border transition cursor-pointer ${
                      picked
                        ? "border-[#C8FF2E] bg-[#C8FF2E] text-[#0B0A0F]"
                        : "border-white/10 bg-[#0B0A0F] text-[#9A96A6]"
                    }`}
                  >
                    {th}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A96A6] cursor-pointer">
            <input
              type="checkbox"
              checked={generateVideos}
              disabled={!hasGeminiKey}
              onChange={(e) => setGenerateVideos(e.target.checked)}
              className="accent-[#C8FF2E]"
            />
            <span>Optional Paid Billing: Generate AI Video Clips</span>
          </label>

          <button
            type="submit"
            disabled={creating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C8FF2E] py-3.5 text-sm font-black text-[#0B0A0F] hover:bg-[#D8FF63] disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {creating
              ? "Writing Season & Synthesizing Gemini TTS..."
              : "Greenlight Series ($0 Free Tier)"}
          </button>
        </form>
      )}
    </div>
  );
};
