"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Braces,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Flame,
  Play,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import {
  BEAT_LABELS,
  CAMERA_MOTION_OPTIONS,
  EMOTION_OPTIONS,
  LOCATION_LABELS,
  MOOD_OPTIONS,
  type BeatType,
  type CameraMotion,
  type EpisodeDTO,
  type LineEmotion,
  type LocationKey,
  type SceneDTO,
  type SceneMood,
  type SeriesDTO,
  type TimeOfDay,
} from "@/types/studio";

interface ScriptEditorProps {
  series: SeriesDTO;
  activeEpisodeId: string;
  onSelectEpisode: (epId: string) => void;
  onSeriesUpdated: () => Promise<void>;
  onOpenPlayer: (epId: string) => void;
  onToast: (msg: string) => void;
}

const BEAT_COLORS: Record<BeatType, string> = {
  COLD_OPEN: "#E03E2D",
  A_PLOT: "#D9822B",
  B_PLOT: "#3BA56D",
  CONVERGENCE: "#E5A93B",
  CLIFFHANGER: "#C92A2A",
};

const TIME_OPTIONS: TimeOfDay[] = [
  "MORNING",
  "MIDDAY",
  "AFTERNOON",
  "GOLDEN_HOUR",
  "NIGHT",
];

export const ScriptEditor: React.FC<ScriptEditorProps> = ({
  series,
  activeEpisodeId,
  onSelectEpisode,
  onSeriesUpdated,
  onOpenPlayer,
  onToast,
}) => {
  const sourceEpisode = useMemo(
    () =>
      series.episodes.find((e) => e.id === activeEpisodeId) ??
      series.episodes[0] ??
      null,
    [series.episodes, activeEpisodeId]
  );

  const [draft, setDraft] = useState<EpisodeDTO | null>(sourceEpisode);
  const [viewMode, setViewMode] = useState<"editor" | "json">("editor");
  const [expandedSceneIds, setExpandedSceneIds] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [uploadingSceneId, setUploadingSceneId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const clipInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (sourceEpisode) {
      setDraft(JSON.parse(JSON.stringify(sourceEpisode)) as EpisodeDTO);
      setIsDirty(false);
      // Expand first 2 scenes by default for clean ergonomics
      const initialExpand: Record<string, boolean> = {};
      sourceEpisode.scenes.forEach((sc, idx) => {
        initialExpand[sc.id] = idx < 3;
      });
      setExpandedSceneIds(initialExpand);
    }
  }, [sourceEpisode]);

  const totalSeconds = useMemo(() => {
    if (!draft) return 0;
    return draft.scenes.reduce(
      (sum, s) => sum + (Number(s.durationSeconds) || 0),
      0
    );
  }, [draft]);

  const seasonOutlineJson = useMemo(() => {
    return JSON.stringify(
      {
        series: series.title,
        setting: series.settingDetail,
        themes: series.themes,
        episodes: series.episodes.map((ep) => ({
          episodeNumber: ep.episodeNumber,
          title: ep.title,
          durationSeconds: ep.durationSeconds,
          aPlot: {
            title: ep.aPlotTitle,
            theme: ep.aPlotTheme,
            summary: ep.aPlotSummary,
          },
          bPlot: {
            title: ep.bPlotTitle,
            summary: ep.bPlotSummary,
          },
          coldOpenHook: ep.coldOpenHook,
          cliffhanger: ep.cliffhanger,
          serializedConsequences: ep.consequences.map((c) => ({
            pair: `${c.fromCharName} -> ${c.toCharName}`,
            trustDelta: c.trustDelta,
            statusShift: `${c.previousStatus} -> ${c.newStatus}`,
            carriedIntoEpisode: c.carriedIntoEpisode,
            summary: c.summary,
          })),
          scenes: ep.scenes.map((sc) => ({
            order: sc.sceneOrder,
            beat: sc.beatType,
            locationKey: sc.locationKey,
            locationTag: sc.locationTag,
            camera: sc.cameraMotion,
            durationSeconds: sc.durationSeconds,
            stageDirection: sc.stageDirection,
            lines: sc.lines.map((l) => ({
              speaker: l.speakerLabel,
              emotion: l.emotion,
              cue: l.deliveryCue,
              text: l.text,
            })),
          })),
        })),
      },
      null,
      2
    );
  }, [series]);

  if (!draft) {
    return (
      <div className="studio-card rounded-xl p-8 text-center text-sm text-[#A5A096]">
        No episodes found for this series.
      </div>
    );
  }

  const updateDraft = (updater: (prev: EpisodeDTO) => EpisodeDTO) => {
    setDraft((prev) => (prev ? updater(prev) : prev));
    setIsDirty(true);
  };

  const updateScene = (sceneIdx: number, patch: Partial<SceneDTO>) => {
    updateDraft((prev) => {
      const scenes = [...prev.scenes];
      scenes[sceneIdx] = { ...scenes[sceneIdx], ...patch };
      return { ...prev, scenes };
    });
  };

  const toggleFeaturedChar = (sceneIdx: number, charId: string) => {
    updateDraft((prev) => {
      const scenes = [...prev.scenes];
      const current = scenes[sceneIdx].featuredCharIds;
      const next = current.includes(charId)
        ? current.filter((id) => id !== charId)
        : [...current.slice(-1), charId]; // keep up to 2 on-screen characters cleanly
      scenes[sceneIdx] = { ...scenes[sceneIdx], featuredCharIds: next };
      return { ...prev, scenes };
    });
  };

  const addScene = () => {
    const newId = `temp-scene-${Date.now()}`;
    const firstChar = series.characters[0];
    updateDraft((prev) => ({
      ...prev,
      scenes: [
        ...prev.scenes,
        {
          id: newId,
          sceneOrder: prev.scenes.length + 1,
          beatType: "A_PLOT",
          locationKey: "HALLWAY",
          locationTag: "MAIN HALLWAY · 3:15 PM",
          timeOfDay: "AFTERNOON",
          cameraMotion: "HANDHELD_PUSH",
          mood: "FLUORESCENT_TENSE",
          stageDirection: "Bell echoes down the hallway as tension boils over.",
          visualPrompt: "",
          videoUrl: null,
          durationSeconds: 8,
          featuredCharIds: firstChar ? [firstChar.id] : [],
          lines: [
            {
              id: `temp-line-${Date.now()}`,
              lineOrder: 1,
              characterId: firstChar?.id ?? null,
              speakerLabel: firstChar?.name ?? "SPEAKER",
              text: "We need to talk before fifth period starts.",
              emotion: "TENSE",
              deliveryCue: "keeping their voice low",
            },
          ],
        },
      ],
    }));
    setExpandedSceneIds((prev) => ({ ...prev, [newId]: true }));
  };

  const deleteScene = (sceneIdx: number) => {
    if (draft.scenes.length <= 1) {
      onToast("An episode needs at least one scene.");
      return;
    }
    updateDraft((prev) => ({
      ...prev,
      scenes: prev.scenes
        .filter((_, idx) => idx !== sceneIdx)
        .map((sc, idx) => ({ ...sc, sceneOrder: idx + 1 })),
    }));
  };

  const addLine = (sceneIdx: number) => {
    const firstChar = series.characters[0];
    updateDraft((prev) => {
      const scenes = [...prev.scenes];
      const sc = scenes[sceneIdx];
      scenes[sceneIdx] = {
        ...sc,
        lines: [
          ...sc.lines,
          {
            id: `temp-line-${Date.now()}-${Math.random()}`,
            lineOrder: sc.lines.length + 1,
            characterId: firstChar?.id ?? null,
            speakerLabel: firstChar?.name ?? "GROUP CHAT",
            text: "",
            emotion: "TENSE",
            deliveryCue: "",
          },
        ],
      };
      return { ...prev, scenes };
    });
  };

  const deleteLine = (sceneIdx: number, lineIdx: number) => {
    updateDraft((prev) => {
      const scenes = [...prev.scenes];
      const sc = scenes[sceneIdx];
      scenes[sceneIdx] = {
        ...sc,
        lines: sc.lines
          .filter((_, idx) => idx !== lineIdx)
          .map((l, idx) => ({ ...l, lineOrder: idx + 1 })),
      };
      return { ...prev, scenes };
    });
  };

  const handleSaveEpisode = async (andPreview = false) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/episodes/${draft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!res.ok) throw new Error("Failed to save episode script");
      await onSeriesUpdated();
      setIsDirty(false);
      onToast(`Saved Ep ${draft.episodeNumber}: "${draft.title}"`);
      if (andPreview) {
        onOpenPlayer(draft.id);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleGenerate = async (mode: "next" | "regenerate_season") => {
    if (
      mode === "regenerate_season" &&
      !window.confirm(
        `Regenerate a fresh 5-episode serialized season outline for "${series.title}" using your current cast & tension web? Existing episode scripts will be replaced.`
      )
    ) {
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch(`/api/series/${series.id}/episodes/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, episodeCount: 5 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      await onSeriesUpdated();
      const targetEp =
        mode === "next"
          ? data.series.episodes[data.series.episodes.length - 1]
          : data.series.episodes[0];
      if (targetEp) onSelectEpisode(targetEp.id);
      onToast(
        mode === "next"
          ? `Generated serialized Episode ${targetEp?.episodeNumber} carrying forward all consequences!`
          : "Regenerated fresh 5-episode serialized season outline!"
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between border-b border-[#2E2C28] pb-5">
        <div>
          <p className="font-mono-script text-[11px] uppercase tracking-[0.22em] text-[#E5A93B]">
            SEASON ARC &amp; 60-SECOND SCRIPT EDITOR
          </p>
          <h1 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F1EA]">
            {series.title} — Episode Scripts
          </h1>
          <p className="mt-1 text-sm text-[#A5A096]">
            Edit any character line, stage direction, camera move, or location tag before rendering in 9:16.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={generating}
            onClick={() => handleGenerate("next")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#383530] bg-[#22211E] px-3 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#2E2C28] cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#E5A93B]" />
            {generating ? "Writing..." : `+ Generate Ep ${series.episodes.length + 1}`}
          </button>
          <button
            type="button"
            disabled={generating}
            onClick={() => handleGenerate("regenerate_season")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#383530] bg-[#1A1917] px-3 py-2 text-xs font-medium text-[#BDB8AE] hover:text-[#F4F1EA] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Rebuild 5-Ep Season
          </button>
          <div className="flex rounded-lg border border-[#34312C] bg-[#141312] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("editor")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                viewMode === "editor"
                  ? "bg-[#2C2A26] text-[#F4F1EA]"
                  : "text-[#8E8A81]"
              }`}
            >
              <FileText className="h-3.5 w-3.5" /> Script
            </button>
            <button
              type="button"
              onClick={() => setViewMode("json")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                viewMode === "json"
                  ? "bg-[#2C2A26] text-[#F4F1EA]"
                  : "text-[#8E8A81]"
              }`}
            >
              <Braces className="h-3.5 w-3.5" /> Season JSON
            </button>
          </div>
        </div>
      </div>

      {/* Episode Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {series.episodes.map((ep) => {
          const active = ep.id === draft.id;
          return (
            <button
              key={ep.id}
              type="button"
              onClick={() => onSelectEpisode(ep.id)}
              className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer min-w-[185px] ${
                active
                  ? "border-[#E03E2D] bg-[#211E1C]"
                  : "border-[#2D2B27] bg-[#171615] hover:border-[#45413B]"
              }`}
            >
              <div className="flex items-center justify-between font-mono-script text-[10px]">
                <span className={active ? "text-[#E03E2D] font-bold" : "text-[#9E9A90]"}>
                  EPISODE {String(ep.episodeNumber).padStart(2, "0")}
                </span>
                <span className="text-[#78746C]">{ep.scenes.length} sc</span>
              </div>
              <div className="font-display mt-0.5 text-sm font-bold text-[#F4F1EA] truncate">
                {ep.title}
              </div>
              <div className="mt-1 truncate text-[11px] text-[#9E9A90]">
                A: {ep.aPlotTitle}
              </div>
            </button>
          );
        })}
      </div>

      {viewMode === "json" ? (
        <div className="studio-card rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#F4F1EA]">
                Structured Season Outline JSON
              </h2>
              <p className="text-xs text-[#9E9A90]">
                Complete serialized A/B plot bible, scene metadata, and dialogue JSON ready for Phase 2 pipelines.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(seasonOutlineJson);
                onToast("Copied Season Outline JSON to clipboard");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2A2824] px-3 py-1.5 text-xs font-semibold text-[#F4F1EA] hover:bg-[#383530] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" /> Copy JSON
            </button>
          </div>
          <pre className="max-h-[560px] overflow-auto rounded-lg border border-[#2C2A26] bg-[#111110] p-4 font-mono-script text-xs leading-relaxed text-[#D8D3C8]">
            {seasonOutlineJson}
          </pre>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Sticky Save / Preview Action Bar + 60s Proportional Pacing Timeline */}
          <div className="studio-card-elevated rounded-xl p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono-script rounded bg-[#E03E2D]/20 px-2 py-0.5 text-xs font-bold text-[#FF8478]">
                  EP {String(draft.episodeNumber).padStart(2, "0")}
                </span>
                <input
                  value={draft.title}
                  onChange={(e) =>
                    updateDraft((p) => ({ ...p, title: e.target.value }))
                  }
                  className="font-display bg-transparent text-lg sm:text-xl font-bold text-[#F4F1EA] border-b border-transparent hover:border-[#3E3B35] focus:border-[#E03E2D] focus:outline-none px-1"
                />
                <span
                  className={`font-mono-script text-xs px-2 py-0.5 rounded ${
                    totalSeconds >= 54 && totalSeconds <= 66
                      ? "bg-[#3BA56D]/20 text-[#66D198]"
                      : "bg-[#E5A93B]/20 text-[#F5C669]"
                  }`}
                >
                  {totalSeconds.toFixed(1)}s / 60s target
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="btn-save-script"
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveEpisode(false)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    isDirty
                      ? "bg-[#3BA56D] text-[#0D1712] hover:bg-[#49BA7E]"
                      : "border border-[#3A3732] bg-[#22211E] text-[#CFCAC0] hover:bg-[#2E2C28]"
                  }`}
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : isDirty ? "Save Changes*" : "Saved"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    isDirty ? handleSaveEpisode(true) : onOpenPlayer(draft.id)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E03E2D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#C93323] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {isDirty ? "Save & Preview 9:16" : "Preview in 9:16"}
                </button>
              </div>
            </div>

            {/* Proportional 60s Beat Pacing Bar */}
            <div>
              <div className="flex justify-between font-mono-script text-[10px] text-[#8E8A81] mb-1">
                <span>0:00 COLD OPEN HOOK</span>
                <span>A-PLOT / B-PLOT ESCALATION</span>
                <span>CLIFFHANGER ({totalSeconds.toFixed(0)}s)</span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#121110] gap-0.5">
                {draft.scenes.map((sc) => {
                  const pct =
                    totalSeconds > 0
                      ? (sc.durationSeconds / totalSeconds) * 100
                      : 100 / Math.max(1, draft.scenes.length);
                  return (
                    <div
                      key={sc.id}
                      title={`SC ${sc.sceneOrder}: ${sc.beatType} (${sc.durationSeconds}s)`}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: BEAT_COLORS[sc.beatType] ?? "#888",
                      }}
                      className="h-full transition-all"
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* A-Plot, B-Plot & Cliffhanger Summary Cards */}
          <div className="grid gap-3.5 md:grid-cols-2">
            <div className="studio-card rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-script text-[10px] font-bold uppercase tracking-wider text-[#E5A93B]">
                  A-PLOT (HIGH-STAKES REALISM)
                </span>
                <span className="font-mono-script text-[10px] text-[#9E9A90]">
                  {draft.aPlotTheme}
                </span>
              </div>
              <input
                value={draft.aPlotTitle}
                onChange={(e) =>
                  updateDraft((p) => ({ ...p, aPlotTitle: e.target.value }))
                }
                className="w-full rounded border border-[#2F2D29] bg-[#141312] px-2.5 py-1.5 text-sm font-semibold text-[#F4F1EA]"
              />
              <textarea
                rows={3}
                value={draft.aPlotSummary}
                onChange={(e) =>
                  updateDraft((p) => ({ ...p, aPlotSummary: e.target.value }))
                }
                className="w-full rounded border border-[#2F2D29] bg-[#141312] px-2.5 py-2 text-xs leading-relaxed text-[#C7C2B7]"
              />
            </div>

            <div className="studio-card rounded-xl p-4 space-y-2">
              <span className="block font-mono-script text-[10px] font-bold uppercase tracking-wider text-[#3BA56D]">
                B-PLOT (SOCIAL / CONTRAST FALLOUT)
              </span>
              <input
                value={draft.bPlotTitle}
                onChange={(e) =>
                  updateDraft((p) => ({ ...p, bPlotTitle: e.target.value }))
                }
                className="w-full rounded border border-[#2F2D29] bg-[#141312] px-2.5 py-1.5 text-sm font-semibold text-[#F4F1EA]"
              />
              <textarea
                rows={3}
                value={draft.bPlotSummary}
                onChange={(e) =>
                  updateDraft((p) => ({ ...p, bPlotSummary: e.target.value }))
                }
                className="w-full rounded border border-[#2F2D29] bg-[#141312] px-2.5 py-2 text-xs leading-relaxed text-[#C7C2B7]"
              />
            </div>
          </div>

          {/* Serialized Consequences Carried Out of This Episode */}
          {draft.consequences.length > 0 && (
            <div className="rounded-xl border border-[#E03E2D]/30 bg-[#1B1615] p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 font-mono-script text-[10px] font-bold uppercase tracking-wider text-[#FF877B]">
                <Flame className="h-3.5 w-3.5" />
                PERMANENT CONSEQUENCES LOCKED AFTER EPISODE {draft.episodeNumber}
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {draft.consequences.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-[#342624] bg-[#141110] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono-script text-[10px]">
                      <span className="text-[#F4F1EA] font-semibold">
                        {c.fromCharName.split(" ")[0]} →{" "}
                        {c.toCharName.split(" ")[0]}
                      </span>
                      <span
                        className={
                          c.trustDelta >= 0 ? "text-[#3BA56D]" : "text-[#E03E2D]"
                        }
                      >
                        {c.trustDelta >= 0 ? `+${c.trustDelta}` : c.trustDelta}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#B3AEA3] leading-snug">
                      {c.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Scene-by-Scene Script & Storyboard Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#F4F1EA]">
                Scene Breakdown ({draft.scenes.length} Scenes)
              </h2>
              <button
                type="button"
                onClick={addScene}
                className="inline-flex items-center gap-1 rounded-lg border border-[#383530] bg-[#22211E] px-3 py-1.5 text-xs font-semibold text-[#F4F1EA] hover:bg-[#2E2C28] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[#E03E2D]" /> Add Scene
              </button>
            </div>

            {draft.scenes.map((scene, sIdx) => {
              const isOpen = expandedSceneIds[scene.id] ?? true;
              const startSec = draft.scenes
                .slice(0, sIdx)
                .reduce((acc, s) => acc + s.durationSeconds, 0);
              const endSec = startSec + scene.durationSeconds;

              return (
                <div
                  key={scene.id}
                  className="studio-card rounded-xl overflow-hidden"
                >
                  {/* Scene Header Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#161514] px-4 py-3 border-b border-[#2A2824]">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSceneIds((prev) => ({
                          ...prev,
                          [scene.id]: !isOpen,
                        }))
                      }
                      className="flex flex-wrap items-center gap-2.5 text-left cursor-pointer flex-1"
                    >
                      <span
                        className="h-3 w-3 rounded-sm shrink-0"
                        style={{
                          backgroundColor: BEAT_COLORS[scene.beatType] ?? "#888",
                        }}
                      />
                      <span className="font-mono-script text-xs font-bold text-[#F4F1EA]">
                        SC {scene.sceneOrder}
                      </span>
                      <span className="font-mono-script text-[11px] uppercase text-[#E5A93B]">
                        {scene.locationTag}
                      </span>
                      <span className="font-mono-script text-[10px] text-[#8A857C]">
                        {startSec.toFixed(1)}s–{endSec.toFixed(1)}s ·{" "}
                        {scene.lines.length} lines
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <input
                        ref={(el) => {
                          clipInputRefs.current[scene.id] = el;
                        }}
                        type="file"
                        accept="video/mp4,video/webm"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          setUploadingSceneId(scene.id);
                          try {
                            const fd = new FormData();
                            fd.append("file", file);
                            const res = await fetch(
                              `/api/scenes/${scene.id}/upload-clip`,
                              { method: "POST", body: fd }
                            );
                            const data = await res.json();
                            if (!res.ok || !data.videoUrl) {
                              throw new Error(data.error || "Upload failed");
                            }
                            updateScene(sIdx, { videoUrl: data.videoUrl });
                            onToast(
                              `Uploaded MP4 clip for Scene ${scene.sceneOrder}!`
                            );
                          } catch {
                            const localUrl = URL.createObjectURL(file);
                            updateScene(sIdx, { videoUrl: localUrl });
                            onToast(
                              `Attached local MP4 clip to Scene ${scene.sceneOrder}`
                            );
                          } finally {
                            setUploadingSceneId(null);
                          }
                        }}
                      />
                      {scene.videoUrl && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#3BA56D]/20 px-2 py-1 font-mono-script text-[10px] font-bold text-[#66D198]">
                          <Video className="h-3 w-3" /> MP4
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={uploadingSceneId === scene.id}
                        onClick={() => clipInputRefs.current[scene.id]?.click()}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E5A93B]/40 bg-[#E5A93B]/10 px-2.5 py-1 text-[11px] font-semibold text-[#F5C669] hover:bg-[#E5A93B]/20 cursor-pointer disabled:opacity-50"
                      >
                        <Upload className="h-3 w-3" />
                        {uploadingSceneId === scene.id
                          ? "Uploading..."
                          : scene.videoUrl
                            ? "Replace MP4"
                            : "Upload MP4 Clip"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteScene(sIdx)}
                        className="rounded p-1.5 text-[#706C64] hover:text-[#E03E2D] cursor-pointer"
                        title="Delete scene"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSceneIds((prev) => ({
                            ...prev,
                            [scene.id]: !isOpen,
                          }))
                        }
                        className="rounded p-1.5 text-[#A5A096] hover:text-[#F4F1EA] cursor-pointer"
                      >
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="p-4 space-y-4">
                      {/* Scene Controls Grid */}
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <label className="block font-mono-script text-[10px] uppercase text-[#8E8980] mb-1">
                            Beat Type
                          </label>
                          <select
                            value={scene.beatType}
                            onChange={(e) =>
                              updateScene(sIdx, {
                                beatType: e.target.value as BeatType,
                              })
                            }
                            className="w-full rounded border border-[#322F2B] bg-[#131211] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                          >
                            {(Object.keys(BEAT_LABELS) as BeatType[]).map((bt) => (
                              <option key={bt} value={bt}>
                                {BEAT_LABELS[bt]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-mono-script text-[10px] uppercase text-[#8E8980] mb-1">
                            Backdrop Set
                          </label>
                          <select
                            value={scene.locationKey}
                            onChange={(e) =>
                              updateScene(sIdx, {
                                locationKey: e.target.value as LocationKey,
                              })
                            }
                            className="w-full rounded border border-[#322F2B] bg-[#131211] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                          >
                            {(
                              Object.keys(LOCATION_LABELS) as LocationKey[]
                            ).map((lk) => (
                              <option key={lk} value={lk}>
                                {LOCATION_LABELS[lk]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-mono-script text-[10px] uppercase text-[#8E8980] mb-1">
                            Location &amp; Time Tag
                          </label>
                          <input
                            value={scene.locationTag}
                            onChange={(e) =>
                              updateScene(sIdx, { locationTag: e.target.value })
                            }
                            className="w-full rounded border border-[#322F2B] bg-[#131211] px-2.5 py-1.5 font-mono-script text-xs text-[#F4F1EA]"
                          />
                        </div>

                        <div>
                          <label className="block font-mono-script text-[10px] uppercase text-[#8E8980] mb-1">
                            Camera Motion
                          </label>
                          <select
                            value={scene.cameraMotion}
                            onChange={(e) =>
                              updateScene(sIdx, {
                                cameraMotion: e.target.value as CameraMotion,
                              })
                            }
                            className="w-full rounded border border-[#322F2B] bg-[#131211] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                          >
                            {CAMERA_MOTION_OPTIONS.map((cm) => (
                              <option key={cm} value={cm}>
                                {cm.replace(/_/g, " ")}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-mono-script text-[10px] uppercase text-[#8E8980] mb-1">
                            Lighting &amp; Mood
                          </label>
                          <select
                            value={scene.mood}
                            onChange={(e) =>
                              updateScene(sIdx, {
                                mood: e.target.value as SceneMood,
                              })
                            }
                            className="w-full rounded border border-[#322F2B] bg-[#131211] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                          >
                            {MOOD_OPTIONS.map((m) => (
                              <option key={m} value={m}>
                                {m.replace(/_/g, " ")}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-mono-script text-[10px] uppercase text-[#8E8980] mb-1">
                            Duration (sec) &amp; Time of Day
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="number"
                              min={2}
                              max={20}
                              step={0.5}
                              value={scene.durationSeconds}
                              onChange={(e) =>
                                updateScene(sIdx, {
                                  durationSeconds: Number(e.target.value) || 4,
                                })
                              }
                              className="rounded border border-[#322F2B] bg-[#131211] px-2.5 py-1.5 font-mono-script text-xs text-[#F4F1EA]"
                            />
                            <select
                              value={scene.timeOfDay}
                              onChange={(e) =>
                                updateScene(sIdx, {
                                  timeOfDay: e.target.value as TimeOfDay,
                                })
                              }
                              className="rounded border border-[#322F2B] bg-[#131211] px-2 py-1.5 text-xs text-[#F4F1EA]"
                            >
                              {TIME_OPTIONS.map((t) => (
                                <option key={t} value={t}>
                                  {t.replace(/_/g, " ")}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Stage Direction + On-Screen Characters */}
                      <div className="grid gap-3 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                          <label className="block font-mono-script text-[10px] uppercase text-[#8E8980] mb-1">
                            Stage Direction / Action Beat
                          </label>
                          <input
                            value={scene.stageDirection}
                            onChange={(e) =>
                              updateScene(sIdx, {
                                stageDirection: e.target.value,
                              })
                            }
                            className="w-full rounded border border-[#322F2B] bg-[#131211] px-3 py-2 text-xs italic text-[#D9D4CA]"
                          />
                        </div>
                        <div className="lg:col-span-5">
                          <span className="block font-mono-script text-[10px] uppercase text-[#8E8980] mb-1">
                            On-Screen Cast (Max 2 Portraits)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {series.characters.map((ch) => {
                              const picked = scene.featuredCharIds.includes(
                                ch.id
                              );
                              return (
                                <button
                                  key={ch.id}
                                  type="button"
                                  onClick={() => toggleFeaturedChar(sIdx, ch.id)}
                                  className={`rounded px-2 py-1 font-mono-script text-[10px] border transition cursor-pointer ${
                                    picked
                                      ? "border-[#E5A93B] bg-[#E5A93B]/20 text-[#F8DFAA]"
                                      : "border-[#2F2D29] bg-[#141312] text-[#8F8B82]"
                                  }`}
                                >
                                  {ch.name.split(" ")[0]}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Dialogue Lines */}
                      <div className="space-y-2.5 border-t border-[#2A2824] pt-3">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-script text-[10px] uppercase tracking-wider text-[#9E9A90]">
                            DIALOGUE &amp; KARAOKE CAPTIONS
                          </span>
                          <button
                            type="button"
                            onClick={() => addLine(sIdx)}
                            className="inline-flex items-center gap-1 font-mono-script text-[11px] text-[#3BA56D] hover:underline cursor-pointer"
                          >
                            <Plus className="h-3 w-3" /> Add Line
                          </button>
                        </div>

                        {scene.lines.map((line, lIdx) => (
                          <div
                            key={line.id}
                            className="rounded-lg border border-[#2C2A26] bg-[#131211] p-3 space-y-2"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value={line.characterId ?? "__SYSTEM__"}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const found = series.characters.find(
                                    (c) => c.id === val
                                  );
                                  updateDraft((prev) => {
                                    const scenes = [...prev.scenes];
                                    const lines = [...scenes[sIdx].lines];
                                    lines[lIdx] = {
                                      ...lines[lIdx],
                                      characterId: found ? found.id : null,
                                      speakerLabel: found
                                        ? found.name
                                        : "GROUP CHAT · ALERT",
                                    };
                                    scenes[sIdx] = { ...scenes[sIdx], lines };
                                    return { ...prev, scenes };
                                  });
                                }}
                                className="rounded border border-[#34312C] bg-[#1C1B19] px-2.5 py-1 font-mono-script text-xs font-semibold text-[#F4F1EA]"
                              >
                                <option value="__SYSTEM__">
                                  GROUP CHAT / SYSTEM OVERLAY
                                </option>
                                {series.characters.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>

                              <select
                                value={line.emotion}
                                onChange={(e) => {
                                  updateDraft((prev) => {
                                    const scenes = [...prev.scenes];
                                    const lines = [...scenes[sIdx].lines];
                                    lines[lIdx] = {
                                      ...lines[lIdx],
                                      emotion: e.target.value as LineEmotion,
                                    };
                                    scenes[sIdx] = { ...scenes[sIdx], lines };
                                    return { ...prev, scenes };
                                  });
                                }}
                                className="rounded border border-[#34312C] bg-[#1C1B19] px-2 py-1 font-mono-script text-[11px] text-[#E5A93B]"
                              >
                                {EMOTION_OPTIONS.map((em) => (
                                  <option key={em} value={em}>
                                    {em}
                                  </option>
                                ))}
                              </select>

                              <input
                                value={line.deliveryCue}
                                onChange={(e) => {
                                  updateDraft((prev) => {
                                    const scenes = [...prev.scenes];
                                    const lines = [...scenes[sIdx].lines];
                                    lines[lIdx] = {
                                      ...lines[lIdx],
                                      deliveryCue: e.target.value,
                                    };
                                    scenes[sIdx] = { ...scenes[sIdx], lines };
                                    return { ...prev, scenes };
                                  });
                                }}
                                placeholder="Delivery cue (e.g. lowers voice)..."
                                className="flex-1 min-w-[140px] rounded border border-[#2C2A26] bg-[#191816] px-2.5 py-1 font-mono-script text-[11px] text-[#A5A096]"
                              />

                              <button
                                type="button"
                                onClick={() => deleteLine(sIdx, lIdx)}
                                className="rounded p-1 text-[#706C64] hover:text-[#E03E2D] cursor-pointer"
                                title="Delete line"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <textarea
                              rows={2}
                              value={line.text}
                              onChange={(e) => {
                                updateDraft((prev) => {
                                  const scenes = [...prev.scenes];
                                  const lines = [...scenes[sIdx].lines];
                                  lines[lIdx] = {
                                    ...lines[lIdx],
                                    text: e.target.value,
                                  };
                                  scenes[sIdx] = { ...scenes[sIdx], lines };
                                  return { ...prev, scenes };
                                });
                              }}
                              className="w-full rounded border border-[#2C2A26] bg-[#191816] px-3 py-2 text-sm text-[#F4F1EA] focus:border-[#E03E2D] focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Cliffhanger & Next Episode Tease Footer Editor */}
          <div className="studio-card rounded-xl p-4 space-y-2.5">
            <span className="block font-mono-script text-[10px] font-bold uppercase tracking-wider text-[#E03E2D]">
              CUT-TO-BLACK CLIFFHANGER &amp; NEXT EPISODE TEASE
            </span>
            <input
              value={draft.nextEpisodeTease}
              onChange={(e) =>
                updateDraft((p) => ({ ...p, nextEpisodeTease: e.target.value }))
              }
              className="w-full rounded border border-[#322F2B] bg-[#141312] px-3 py-2 text-sm text-[#F4F1EA]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
