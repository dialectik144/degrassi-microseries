"use client";

import React, { useEffect, useState } from "react";
import { Cpu, Film, Mic, Sparkles, Video, X } from "lucide-react";
import {
  CORE_THEMES,
  STUDIO_SETTINGS,
  type PosterThemeKey,
  type SeriesDTO,
} from "@/types/studio";
import { CINEMATIC_PALETTES } from "@/services/mediaProvider";
import type { PipelineStepReport } from "@/services/aiPipeline";

interface SeriesCreatorSheetProps {
  open: boolean;
  onClose: () => void;
  onCreated: (series: SeriesDTO, report?: PipelineStepReport) => void;
}

const PALETTE_KEYS = Object.keys(CINEMATIC_PALETTES) as PosterThemeKey[];

export const SeriesCreatorSheet: React.FC<SeriesCreatorSheetProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const [premise, setPremise] = useState("");
  const [title, setTitle] = useState("");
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
  const [submitting, setSubmitting] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/api/generate-series")
      .then((r) => r.json())
      .then((data) => {
        setHasGeminiKey(Boolean(data.hasGeminiKey));
      })
      .catch(() => setHasGeminiKey(false));
  }, [open]);

  // Animate visual step ticker while server pipeline executes sequentially
  useEffect(() => {
    if (!submitting) {
      setActiveStepIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setActiveStepIdx((prev) => (prev < 2 ? prev + 1 : prev));
    }, 3200);
    return () => clearInterval(timer);
  }, [submitting]);

  if (!open) return null;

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setActiveStepIdx(0);

    try {
      const res = await fetch("/api/generate-series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          premise:
            premise.trim() ||
            (title.trim()
              ? `A high-stakes Degrassi-style drama called "${title.trim()}" about ${themes.join(", ")}.`
              : "A leaked senior group chat exposes a scholarship secret right before prom."),
          title: title.trim() || undefined,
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
      if (!res.ok) throw new Error(data.error || "Failed to create drama");
      onCreated(data.series, data.pipelineReport);
      setPremise("");
      setTitle("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate drama");
    } finally {
      setSubmitting(false);
    }
  };

  const pipelineSteps = generateVideos
    ? [
        { label: "Gemini 2.5 Flash — Degrassi Script JSON", icon: Film },
        {
          label: "Gemini 2.5 Flash TTS — Multi-Speaker Voice Acting",
          icon: Mic,
        },
        {
          label: "Paid Billing Media — Imagen 3 & Gemini Omni 1.2 Video",
          icon: Video,
        },
      ]
    : [
        { label: "Gemini 2.5 Flash — Degrassi Script JSON ($0)", icon: Film },
        {
          label:
            "Gemini 2.5 Flash TTS — Zephyr, Puck, Kore, Fenrir WAV ($0)",
          icon: Mic,
        },
        {
          label: "Multi-Layer Illustrated 9:16 Drama Scenes + Ken Burns ($0)",
          icon: Sparkles,
        },
      ];

  return (
    <div
      onClick={() => !submitting && onClose()}
      className="fixed inset-0 z-50 bg-black/80 flex items-end justify-center"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-3xl bg-[#161618] border-t border-white/10 p-5 pb-8 space-y-4 max-h-[88dvh] overflow-y-auto"
      >
        <div className="flex items-start justify-between">
          <div>
            <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#F5C518]">
              $0 FREE TIER GOOGLE GEN AI STUDIO
            </span>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              Generate New Vertical Drama
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-full bg-white/10 p-1.5 text-white/75 cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Server-Side GEMINI_API_KEY Mode Indicator (Never exposes key) */}
        <div
          className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 text-[11px] ${
            hasGeminiKey
              ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#A7F3D0]"
              : "border-[#F5C518]/30 bg-[#F5C518]/10 text-[#FDE68A]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Cpu className="h-3.5 w-3.5 shrink-0" />
            {hasGeminiKey === null
              ? "Checking server AI pipeline..."
              : hasGeminiKey
                ? "$0 Free Tier Active — Gemini 2.5 Flash Script + Multi-Speaker TTS"
                : "Offline $0 Mode — Illustrated 9:16 Scenes (Add GEMINI_API_KEY for Free TTS)"}
          </span>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#8E8E93] mb-1.5">
            Series Premise / Dramatic Hook
          </label>
          <textarea
            rows={3}
            value={premise}
            onChange={(e) => setPremise(e.target.value)}
            placeholder="e.g. A working-class honor student catches the principal's son selling stolen exam keys—and gets framed in the school group chat..."
            className="w-full rounded-xl border border-white/10 bg-[#0D0D0F] px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:border-[#F5C518] focus:outline-none leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#8E8E93] mb-1.5">
              Title (Optional)
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Auto-titled by Gemini..."
              className="w-full rounded-xl border border-white/10 bg-[#0D0D0F] px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#F5C518] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#8E8E93] mb-1.5">
              Setting
            </label>
            <select
              value={setting}
              onChange={(e) => setSetting(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0D0D0F] px-3 py-2 text-xs text-white"
            >
              {STUDIO_SETTINGS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 items-center">
          <div>
            <label className="block text-[11px] font-semibold text-[#8E8E93] mb-1.5">
              Catalog Episodes
            </label>
            <select
              value={totalEpisodes}
              onChange={(e) => setTotalEpisodes(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-[#0D0D0F] px-3 py-2 text-xs text-white"
            >
              {[20, 25, 28, 32, 35].map((n) => (
                <option key={n} value={n}>
                  Total EP{n}
                </option>
              ))}
            </select>
          </div>

          <label className="mt-4 inline-flex items-center gap-2 text-[11px] font-semibold text-white/85 cursor-pointer">
            <input
              type="checkbox"
              checked={generateVideos}
              disabled={!hasGeminiKey}
              onChange={(e) => setGenerateVideos(e.target.checked)}
              className="accent-[#F5C518]"
            />
            <span>Full AI Video (Paid)</span>
          </label>
        </div>

        <div>
          <span className="block text-[11px] font-semibold text-[#8E8E93] mb-1.5">
            Illustrated Color Grade &amp; Mood
          </span>
          <div className="grid grid-cols-3 gap-1.5">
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
                      ? "border-[#F5C518] bg-[#F5C518]/10"
                      : "border-white/10 bg-[#0E0E10]"
                  }`}
                >
                  <div
                    className="h-3.5 w-full rounded mb-1"
                    style={{
                      background: `linear-gradient(90deg, ${p.bgMid}, ${p.keyLight}, ${p.rimLight})`,
                    }}
                  />
                  <div className="text-[10px] font-semibold text-white/90 truncate">
                    {p.label.split(" ")[0]} {p.label.split(" ")[1]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-[11px] font-semibold text-[#8E8E93] mb-1.5">
            Real-Life Drama Themes
          </span>
          <div className="flex flex-wrap gap-1.5">
            {CORE_THEMES.map((th) => {
              const picked = themes.includes(th);
              return (
                <button
                  key={th}
                  type="button"
                  onClick={() => toggleTheme(th)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                    picked
                      ? "border-[#F5C518] bg-[#F5C518] text-[#0A0A0A]"
                      : "border-white/10 bg-[#0D0D0F] text-[#A0A0A8]"
                  }`}
                >
                  {th}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live pipeline indicator while generating */}
        {submitting && (
          <div className="rounded-xl border border-[#F5C518]/30 bg-[#0D0D0F] p-3 space-y-2">
            {pipelineSteps.map((st, idx) => {
              const Icon = st.icon;
              const active = idx === activeStepIdx;
              const done = idx < activeStepIdx;
              return (
                <div
                  key={st.label}
                  className={`flex items-center gap-2 text-[11px] ${
                    active
                      ? "text-[#F5C518] font-bold"
                      : done
                        ? "text-[#10B981]"
                        : "text-white/40"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{st.label}</span>
                </div>
              );
            })}
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/30 px-3 py-2 text-xs text-[#FCA5A5]">
            {error}
          </p>
        )}

        <button
          id="btn-creator-submit"
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F5C518] py-3 text-sm font-extrabold text-[#0A0A0A] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
          {submitting
            ? "Generating Script & Gemini TTS..."
            : hasGeminiKey
              ? generateVideos
                ? "Generate with Paid Video Mode"
                : "Generate Drama ($0 Free Tier + TTS)"
              : "Generate Drama ($0 Illustrated Mode)"}
        </button>
      </form>
    </div>
  );
};
