"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Cpu,
  Film,
  Flame,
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

const GEMINI_TTS_VOICES = ["Zephyr", "Puck", "Kore", "Fenrir"] as const;
const PALETTE_KEYS = Object.keys(CINEMATIC_PALETTES) as PosterThemeKey[];

type StudioSubTab = "script" | "cast" | "create";

interface VibeStudioPanelProps {
  catalog: SeriesDTO[];
  activeSeries: SeriesDTO;
  activeEpisodeNum: number;
  initialSubTab?: StudioSubTab;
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

const STATUS_BADGE: Record<string, string> = {
  DATING: "bg-[#FF3B6B]/20 text-[#FF7A9C] border-[#FF3B6B]/40",
  FEUDING: "bg-[#EF4444]/20 text-[#FCA5A5] border-[#EF4444]/40",
  HIDING_SECRET: "bg-[#8B5CF6]/20 text-[#C4B5FD] border-[#8B5CF6]/40",
  BLACKMAILING: "bg-[#F59E0B]/20 text-[#FDE68A] border-[#F59E0B]/40",
  EXES: "bg-[#F43F5E]/20 text-[#FDA4AF] border-[#F43F5E]/40",
  BEST_FRIENDS: "bg-[#22D3EE]/20 text-[#67E8F9] border-[#22D3EE]/40",
};

export const VibeStudioPanel: React.FC<VibeStudioPanelProps> = ({
  catalog,
  activeSeries,
  activeEpisodeNum,
  initialSubTab = "script",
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

  // Script & MP4 Editor state
  const [draft, setDraft] = useState<EpisodeDTO | null>(sourceEpisode);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingSceneId, setUploadingSceneId] = useState<string | null>(null);
  const [ttsLoadingSceneId, setTtsLoadingSceneId] = useState<string | null>(
    null
  );
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Create New Show state ($0 Free Tier default)
  const [premise, setPremise] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [setting, setSetting] = useState<string>(STUDIO_SETTINGS[0].id);
  const [posterTheme, setPosterTheme] = useState<PosterThemeKey>("group_chat");
  const [totalEpisodes, setTotalEpisodes] = useState(25);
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

  const charNameMap = useMemo(
    () => new Map(activeSeries.characters.map((c) => [c.id, c.name])),
    [activeSeries.characters]
  );

  const patchLocalScene = (sceneId: string, patch: Partial<SceneDTO>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        scenes: prev.scenes.map((sc) =>
          sc.id === sceneId ? { ...sc, ...patch } : sc
        ),
      };
    });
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
      onToast(`Uploaded MP4 clip for Scene ${scene.sceneOrder}!`);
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
        onToast("Add GEMINI_API_KEY in Vercel/env to synthesize Free Tier TTS.");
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
      onToast(`Saved EP ${draft.episodeNumber} script!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not save script");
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
      // non-fatal for memory-store sessions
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
              : "A leaked senior voice memo exposes a scholarship betrayal right before finals."),
          title: newTitle.trim() || undefined,
          setting,
          posterTheme,
          episodeCount: 3,
          totalEpisodes,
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
      onToast(err instanceof Error ? err.message : "Failed to generate show");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex-1 pb-24">
      {/* Sticky Studio Header */}
      <header className="sticky top-0 z-20 bg-[#07070B]/95 backdrop-blur-md border-b border-white/[0.07] px-4 pt-4 pb-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#FF3B6B]">
              VIBEDRAMA SHOWRUNNER STUDIO
            </span>
            <h1 className="text-lg font-extrabold text-white leading-tight">
              Create &amp; Direct
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onWatchEpisode(activeSeries.id, activeEpisodeNum)}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF3B6B] to-[#8B5CF6] px-3.5 py-1.5 text-xs font-extrabold text-white shadow cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Watch 9:16
          </button>
        </div>

        {/* 3 Studio Sub-Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#12121A] p-1 border border-white/[0.06]">
          {(
            [
              { id: "script", label: "Script & MP4s", icon: Film },
              { id: "cast", label: "Cast & Web", icon: Users },
              { id: "create", label: "New Show", icon: Plus },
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
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-[#FF3B6B] to-[#8B5CF6] text-white shadow"
                    : "text-[#9494A8] hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Active Show & Episode Selector (when editing existing series) */}
        {subTab !== "create" && (
          <div className="grid grid-cols-3 gap-2">
            <select
              value={activeSeries.id}
              onChange={(e) => {
                onSelectSeries(e.target.value);
                onSelectEpisodeNum(1);
              }}
              className="col-span-2 rounded-xl border border-white/10 bg-[#12121A] px-3 py-2 text-xs font-semibold text-white truncate"
            >
              {catalog.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <select
              value={activeEpisodeNum}
              onChange={(e) => onSelectEpisodeNum(Number(e.target.value))}
              className="rounded-xl border border-white/10 bg-[#12121A] px-2.5 py-2 text-xs font-bold text-[#FF7A9C]"
            >
              {activeSeries.episodes.map((ep) => (
                <option key={ep.id} value={ep.episodeNumber}>
                  EP {ep.episodeNumber}
                </option>
              ))}
            </select>
          </div>
        )}
      </header>

      {/* ================= SUB-TAB 1: SCRIPT & MP4 CLIPS ================= */}
      {subTab === "script" && draft && (
        <div className="px-4 pt-4 space-y-3.5">
          {/* Episode A/B Plot Card + Save Button */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#12121A] p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono-code text-[10px] font-bold text-[#22D3EE] uppercase">
                  EPISODE {draft.episodeNumber} · {draft.scenes.length} SCENES
                </div>
                <h2 className="text-sm font-extrabold text-white mt-0.5">
                  {draft.title}
                </h2>
              </div>
              {isDirty && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveScript}
                  className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#10B981] px-3 py-1.5 text-[11px] font-extrabold text-[#04130D] cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save"}
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-2.5">
                <div className="font-mono-code text-[9px] font-bold text-[#FF3B6B] uppercase">
                  A-PLOT
                </div>
                <div className="text-white/90 font-semibold line-clamp-2 mt-0.5">
                  {draft.aPlotTitle}
                </div>
              </div>
              <div className="rounded-xl bg-[#0B0B12] border border-white/[0.06] p-2.5">
                <div className="font-mono-code text-[9px] font-bold text-[#8B5CF6] uppercase">
                  B-PLOT
                </div>
                <div className="text-white/90 font-semibold line-clamp-2 mt-0.5">
                  {draft.bPlotTitle}
                </div>
              </div>
            </div>
          </div>

          {/* Scene Cards with Upload MP4 Clip + Gemini TTS */}
          {draft.scenes.map((scene, sIdx) => {
            const isUploading = uploadingSceneId === scene.id;
            const isTtsLoading = ttsLoadingSceneId === scene.id;
            return (
              <div
                key={scene.id}
                className="rounded-2xl border border-white/[0.08] bg-[#12121A] p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded bg-gradient-to-r from-[#FF3B6B] to-[#8B5CF6] px-1.5 py-0.5 font-mono-code text-[10px] font-black text-white shrink-0">
                      SC {scene.sceneOrder}
                    </span>
                    <span className="font-mono-code text-[10px] uppercase text-white/85 truncate">
                      {scene.beatType.replace(/_/g, " ")}
                    </span>
                  </div>
                  <span className="font-mono-code text-[10px] text-[#9494A8] shrink-0">
                    {scene.durationSeconds}s
                  </span>
                </div>

                {/* Upload MP4 Clip & Free Tier Gemini TTS buttons */}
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
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FF3B6B] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#E11D48] disabled:opacity-50 cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-3 py-1.5 text-[11px] font-bold text-[#DDD6FE] hover:bg-[#8B5CF6]/25 disabled:opacity-50 cursor-pointer"
                  >
                    {isTtsLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" />
                    )}
                    {isTtsLoading
                      ? "Voicing..."
                      : scene.audioUrl
                        ? "Re-Voice TTS"
                        : "Gemini TTS ($0)"}
                  </button>
                </div>

                {/* Attached Media Badges */}
                {(scene.videoUrl || scene.audioUrl) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {scene.videoUrl && (
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 px-2.5 py-1 text-[10px] font-bold text-[#6EE7B7]">
                        <Video className="h-3 w-3" />
                        <span>MP4 Attached</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveClip(scene)}
                          title="Remove MP4"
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
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2.5 py-1 text-[10px] font-bold text-[#67E8F9] cursor-pointer"
                      >
                        <Volume2 className="h-3 w-3" />
                        <span>Play Gemini TTS WAV</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Set Backdrop & Location Tag */}
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={scene.locationKey}
                    onChange={(e) => {
                      patchLocalScene(scene.id, {
                        locationKey: e.target.value as LocationKey,
                      });
                      setIsDirty(true);
                    }}
                    className="rounded-lg border border-white/10 bg-[#0B0B12] px-2.5 py-1.5 text-[11px] text-white"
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
                      patchLocalScene(scene.id, { locationTag: e.target.value });
                      setIsDirty(true);
                    }}
                    className="rounded-lg border border-white/10 bg-[#0B0B12] px-2.5 py-1.5 font-mono-code text-[10px] text-white"
                  />
                </div>

                {/* Dialogue Lines */}
                <div className="space-y-1.5">
                  {scene.lines.map((line, lIdx) => (
                    <div
                      key={line.id}
                      className="rounded-xl bg-[#0B0B12] border border-white/[0.06] px-2.5 py-2 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-[#FF7A9C]">
                          {line.speakerLabel}
                        </span>
                        <span className="font-mono-code text-[9px] text-[#9494A8]">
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
                        className="w-full bg-transparent text-xs text-white/95 focus:outline-none resize-none leading-snug"
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= SUB-TAB 2: ENSEMBLE CAST & TENSION WEB ================= */}
      {subTab === "cast" && (
        <div className="px-4 pt-4 space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#9494A8]">
                Ensemble Cast Bible ({activeSeries.characters.length})
              </h2>
              <span className="font-mono-code text-[10px] text-[#22D3EE]">
                GEMINI TTS VOICES
              </span>
            </div>
            {activeSeries.characters.map((char, idx) => (
              <div
                key={char.id}
                className="rounded-2xl border border-white/[0.08] bg-[#12121A] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-9 w-9 rounded-full flex items-center justify-center font-black text-xs text-white border border-white/15 shrink-0"
                      style={{
                        backgroundColor: char.avatarConfig?.outfitColor || "#3B1F3A",
                      }}
                    >
                      {char.name
                        .split(" ")
                        .map((p) => p[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-white">
                        {char.name}{" "}
                        <span className="text-xs font-medium text-[#9494A8]">
                          · {char.age}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#C084FC] font-semibold">
                        {char.gradeOrRole} · {char.socialCircle}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-[#67E8F9]">
                    🎙 {char.voiceName || GEMINI_TTS_VOICES[idx % 4]}
                  </span>
                </div>
                <p className="text-xs text-white/80 leading-relaxed">
                  {char.familyPressure}
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-[#0B0B12] p-2">
                    <span className="font-mono-code text-[9px] text-[#FF3B6B] uppercase block">
                      CORE FLAW
                    </span>
                    <span className="text-white/85">{char.flaw}</span>
                  </div>
                  <div className="rounded-xl bg-[#0B0B12] p-2">
                    <span className="font-mono-code text-[9px] text-[#8B5CF6] uppercase block">
                      BAGGAGE / SECRET
                    </span>
                    <span className="text-white/85">{char.baggage}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Relationship & Tension Web */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-[#FF3B6B]" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#9494A8]">
                Serialized Relationship &amp; Tension Web
              </h2>
            </div>
            {activeSeries.relationships.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#12121A] p-4 text-xs text-[#9494A8]">
                No relationship edges mapped yet for this series.
              </div>
            ) : (
              activeSeries.relationships.map((rel) => {
                const fromName =
                  rel.fromCharName ??
                  charNameMap.get(rel.fromCharId) ??
                  "Character A";
                const toName =
                  rel.toCharName ??
                  charNameMap.get(rel.toCharId) ??
                  "Character B";
                const badgeCls =
                  STATUS_BADGE[rel.status] ??
                  "bg-white/10 text-white border-white/20";
                return (
                  <div
                    key={rel.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#12121A] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-white">
                        {fromName.split(" ")[0]}{" "}
                        <span className="text-[#FF3B6B]">↔</span>{" "}
                        {toName.split(" ")[0]}
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono-code text-[9px] font-bold uppercase ${badgeCls}`}
                      >
                        {rel.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9494A8] leading-snug">
                      {rel.historyNote}
                    </p>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-code text-[10px] text-[#9494A8] w-16">
                        Trust {rel.trustScore}
                      </span>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        value={rel.trustScore}
                        onChange={(e) =>
                          handleTrustChange(rel, Number(e.target.value))
                        }
                        className="flex-1 accent-[#FF3B6B]"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 3: CREATE NEW SERIES ($0 FREE TIER) ================= */}
      {subTab === "create" && (
        <form onSubmit={handleCreateShow} className="px-4 pt-4 space-y-4">
          <div
            className={`rounded-2xl border px-3.5 py-2.5 flex items-center gap-2 text-xs ${
              hasGeminiKey
                ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#A7F3D0]"
                : "border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#DDD6FE]"
            }`}
          >
            <Cpu className="h-4 w-4 shrink-0" />
            <span className="font-semibold">
              {hasGeminiKey === null
                ? "Checking $0 Free Tier Gemini pipeline..."
                : hasGeminiKey
                  ? "$0 Free Tier Active: Gemini 2.5 Flash Script + Multi-Speaker TTS"
                  : "$0 Offline Illustrated Engine (Add GEMINI_API_KEY for Free TTS)"}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9494A8] mb-1.5">
              Drama Premise / Cold Open Hook
            </label>
            <textarea
              rows={3}
              value={premise}
              onChange={(e) => setPremise(e.target.value)}
              placeholder="e.g. A working-class sophomore finds the dean's daughter selling AP exam keys—and wakes up framed in the school group chat..."
              className="w-full rounded-xl border border-white/10 bg-[#12121A] px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:border-[#FF3B6B] focus:outline-none leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9494A8] mb-1.5">
                Title (Optional)
              </label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Auto-titled by Gemini..."
                className="w-full rounded-xl border border-white/10 bg-[#12121A] px-3 py-2 text-xs text-white focus:border-[#FF3B6B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9494A8] mb-1.5">
                Setting
              </label>
              <select
                value={setting}
                onChange={(e) => setSetting(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#12121A] px-3 py-2 text-xs text-white"
              >
                {STUDIO_SETTINGS.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-semibold text-[#9494A8] mb-1.5">
                Season Length
              </label>
              <select
                value={totalEpisodes}
                onChange={(e) => setTotalEpisodes(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-[#12121A] px-3 py-2 text-xs text-white"
              >
                {[20, 25, 28, 32, 35].map((n) => (
                  <option key={n} value={n}>
                    {n} Episodes
                  </option>
                ))}
              </select>
            </div>
            <label className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-white/85 cursor-pointer">
              <input
                type="checkbox"
                checked={generateVideos}
                disabled={!hasGeminiKey}
                onChange={(e) => setGenerateVideos(e.target.checked)}
                className="accent-[#FF3B6B]"
              />
              <span>Paid AI Video Mode</span>
            </label>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#9494A8] mb-1.5">
              Visual Color Grade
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
                        ? "border-[#FF3B6B] bg-[#FF3B6B]/15"
                        : "border-white/10 bg-[#12121A]"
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
            <span className="block text-xs font-semibold text-[#9494A8] mb-1.5">
              Core Real-Life Stakes
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CORE_THEMES.map((th) => {
                const picked = themes.includes(th);
                return (
                  <button
                    key={th}
                    type="button"
                    onClick={() => toggleTheme(th)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                      picked
                        ? "border-[#FF3B6B] bg-[#FF3B6B] text-white"
                        : "border-white/10 bg-[#12121A] text-[#9494A8]"
                    }`}
                  >
                    {th}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF3B6B] to-[#8B5CF6] py-3.5 text-sm font-extrabold text-white shadow-lg disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {creating
              ? "Writing Script & Synthesizing Gemini TTS..."
              : hasGeminiKey
                ? "Launch New VibeDrama Show ($0 Free Tier)"
                : "Launch New VibeDrama Show ($0 Studio)"}
          </button>
        </form>
      )}
    </div>
  );
};
