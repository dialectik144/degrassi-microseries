"use client";

import React, { useState } from "react";
import {
  Clapperboard,
  Film,
  Flame,
  Layers,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Users,
  ArrowRight,
  Check,
} from "lucide-react";
import {
  CORE_THEMES,
  STUDIO_SETTINGS,
  type SeriesDTO,
  type SeriesSummaryDTO,
} from "@/types/studio";
import { CharacterPortraitSVG } from "@/remotion/CharacterPortraitSVG";

interface ShowrunnerDashboardProps {
  seriesList: SeriesSummaryDTO[];
  activeSeries: SeriesDTO;
  onSelectSeries: (id: string) => void;
  onSeriesCreated: (series: SeriesDTO) => void;
  onSeriesDeleted: (id: string) => void;
  onRestoreSample: () => Promise<void>;
  onNavigateTab: (tab: "dashboard" | "cast" | "scripts" | "player", episodeId?: string) => void;
}

export const ShowrunnerDashboard: React.FC<ShowrunnerDashboardProps> = ({
  seriesList,
  activeSeries,
  onSelectSeries,
  onSeriesCreated,
  onSeriesDeleted,
  onRestoreSample,
  onNavigateTab,
}) => {
  const [showCreator, setShowCreator] = useState(false);
  const [title, setTitle] = useState("");
  const [setting, setSetting] = useState<string>(STUDIO_SETTINGS[0].id);
  const [seasonLength, setSeasonLength] = useState<5 | 10>(5);
  const [selectedThemes, setSelectedThemes] = useState<string[]>([
    "Academic Pressure",
    "Class Divide",
    "Loyalty & Betrayal",
  ]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleTheme = (theme: string) => {
    setSelectedThemes((prev) =>
      prev.includes(theme)
        ? prev.length > 1
          ? prev.filter((t) => t !== theme)
          : prev
        : prev.length < 5
          ? [...prev, theme]
          : prev
    );
  };

  const handleGreenlight = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          setting,
          seasonLength,
          themes: selectedThemes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create series");
      onSeriesCreated(data.series);
      setTitle("");
      setShowCreator(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate series");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (seriesList.length <= 1) return;
    if (!window.confirm(`Delete series "${name}" and all its episodes?`)) return;
    const res = await fetch(`/api/series/${id}`, { method: "DELETE" });
    if (res.ok) onSeriesDeleted(id);
  };

  const totalConsequences = activeSeries.episodes.reduce(
    (sum, ep) => sum + ep.consequences.length,
    0
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Studio Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#2E2C28] pb-5">
        <div>
          <p className="font-mono-script text-[11px] uppercase tracking-[0.22em] text-[#E03E2D]">
            SHOWRUNNER CONTROL ROOM · PHASE 1 ($0 MEDIA ENGINE)
          </p>
          <h1 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F1EA]">
            Writers&apos; Room &amp; Series Slate
          </h1>
          <p className="mt-1 text-sm text-[#A5A096] max-w-2xl">
            Greenlight serialized 60-second vertical teen dramas with persistent cast consequences,
            A/B plot escalation, and zero-cost Remotion 9:16 storyboard assembly.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            id="btn-new-series"
            type="button"
            onClick={() => setShowCreator((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#E03E2D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C93323] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {showCreator ? "Close Pitch Form" : "Greenlight New Series"}
          </button>
        </div>
      </div>

      {/* New Series Generator Panel */}
      {showCreator && (
        <form
          onSubmit={handleGreenlight}
          className="studio-card-elevated rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#34312C] pb-3.5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F4F1EA]">
                Pitch &amp; Generate Serialized Season
              </h2>
              <p className="text-xs text-[#A5A096]">
                Automatically generates a 5-character ensemble cast, interconnected relationship web,
                and full serialized 60s episode arc.
              </p>
            </div>
            <span className="font-mono-script hidden sm:inline-block rounded bg-[#2A2824] px-2.5 py-1 text-[11px] text-[#E5A93B]">
              DEGRASSI ENGINE v1
            </span>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Series Title + Season Length */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="input-series-title"
                  className="block font-mono-script text-[11px] uppercase tracking-wider text-[#A5A096] mb-1.5"
                >
                  Series Working Title (Optional)
                </label>
                <input
                  id="input-series-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Broadview Nights, Night Bus 504, Curtain Call..."
                  className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#66625B] focus:border-[#E03E2D] focus:outline-none"
                />
              </div>

              <div>
                <span className="block font-mono-script text-[11px] uppercase tracking-wider text-[#A5A096] mb-1.5">
                  Season Order Length
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {([5, 10] as const).map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setSeasonLength(len)}
                      className={`rounded-lg border px-4 py-3 text-left transition cursor-pointer ${
                        seasonLength === len
                          ? "border-[#E03E2D] bg-[#E03E2D]/12 text-[#F4F1EA]"
                          : "border-[#34312C] bg-[#161514] text-[#A5A096] hover:border-[#4A463F]"
                      }`}
                    >
                      <div className="font-display text-base font-bold">
                        {len} Episodes
                      </div>
                      <div className="text-xs text-[#9E9A90]">
                        {len === 5
                          ? "Tight 5-min vertical micro-arc"
                          : "Full 10-ep serialized half-season"}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Setting Picker */}
            <div>
              <span className="block font-mono-script text-[11px] uppercase tracking-wider text-[#A5A096] mb-1.5">
                Campus / Institutional Setting
              </span>
              <div className="grid gap-2 sm:grid-cols-2">
                {STUDIO_SETTINGS.map((item) => {
                  const active = setting === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSetting(item.id)}
                      className={`rounded-lg border p-3 text-left transition cursor-pointer ${
                        active
                          ? "border-[#E03E2D] bg-[#E03E2D]/12"
                          : "border-[#34312C] bg-[#161514] hover:border-[#4B4740]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#F4F1EA]">
                          {item.name}
                        </span>
                        {active && <Check className="h-3.5 w-3.5 text-[#E03E2D]" />}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#9E9A90]">
                        {item.vibe}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Core Real-Life Themes */}
          <div>
            <span className="block font-mono-script text-[11px] uppercase tracking-wider text-[#A5A096] mb-2">
              Core Real-Life A-Plot Themes (Select 1–5)
            </span>
            <div className="flex flex-wrap gap-2">
              {CORE_THEMES.map((theme) => {
                const picked = selectedThemes.includes(theme);
                return (
                  <button
                    key={theme}
                    type="button"
                    onClick={() => toggleTheme(theme)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      picked
                        ? "border-[#E5A93B] bg-[#E5A93B]/18 text-[#F8DFAA]"
                        : "border-[#34312C] bg-[#161514] text-[#9E9A90] hover:text-[#F4F1EA]"
                    }`}
                  >
                    {theme}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-[#E03E2D]/40 bg-[#E03E2D]/10 px-3 py-2 text-xs text-[#FF8C80]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#34312C]">
            <span className="font-mono-script text-xs text-[#8D8980]">
              Zero API cost · Saved straight to local SQLite
            </span>
            <button
              id="btn-submit-greenlight"
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-lg bg-[#F4F1EA] px-5 py-2.5 text-sm font-bold text-[#111110] transition hover:bg-white disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-[#E03E2D]" />
              {isGenerating
                ? `Generating ${seasonLength}-Episode Bible...`
                : `Generate Cast & ${seasonLength}-Ep Season`}
            </button>
          </div>
        </form>
      )}

      {/* Active Series Hero Showcase */}
      <section className="studio-card rounded-xl overflow-hidden">
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-script rounded bg-[#E03E2D]/20 px-2 py-0.5 text-[11px] font-semibold text-[#FF7D6E]">
                  ACTIVE PRODUCTION
                </span>
                <span className="font-mono-script text-[11px] uppercase tracking-wider text-[#9E9A90]">
                  {activeSeries.setting} · {activeSeries.episodes.length} EPISODES
                </span>
              </div>
              <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F1EA]">
                {activeSeries.title}
              </h2>
              <p className="mt-1.5 text-xs font-mono-script text-[#E5A93B]">
                {activeSeries.settingDetail}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#C2BDB2]">
                {activeSeries.tagline}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activeSeries.themes.map((t) => (
                <span
                  key={t}
                  className="rounded border border-[#322F2B] bg-[#141312] px-2.5 py-1 font-mono-script text-[11px] text-[#B8B3A8]"
                >
                  {t}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onNavigateTab("player", activeSeries.episodes[0]?.id)
                }
                className="inline-flex items-center gap-2 rounded-lg bg-[#E03E2D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C93323] cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Watch Ep 1 in 9:16 Player
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("scripts")}
                className="inline-flex items-center gap-2 rounded-lg border border-[#383530] bg-[#22211E] px-4 py-2.5 text-sm font-medium text-[#F4F1EA] transition hover:bg-[#2C2A26] cursor-pointer"
              >
                <Clapperboard className="h-4 w-4 text-[#E5A93B]" />
                Edit Scripts
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("cast")}
                className="inline-flex items-center gap-2 rounded-lg border border-[#383530] bg-[#22211E] px-4 py-2.5 text-sm font-medium text-[#F4F1EA] transition hover:bg-[#2C2A26] cursor-pointer"
              >
                <Users className="h-4 w-4 text-[#3BA56D]" />
                Cast &amp; Tension Web
              </button>
            </div>
          </div>

          {/* Ensemble Cast Portrait Strip + Key Serialized Metrics */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-xl border border-[#2D2B27] bg-[#141312] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono-script text-[11px] uppercase tracking-wider text-[#9E9A90]">
                ENSEMBLE CAST ({activeSeries.characters.length})
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab("cast")}
                className="text-xs font-medium text-[#E5A93B] hover:underline cursor-pointer"
              >
                Open Bible →
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {activeSeries.characters.slice(0, 5).map((char) => (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onNavigateTab("cast")}
                  className="group flex flex-col items-center rounded-lg border border-[#282622] bg-[#1B1A18] pt-2 overflow-hidden transition hover:border-[#49453E] cursor-pointer"
                >
                  <CharacterPortraitSVG
                    config={char.avatarConfig}
                    emotion="TENSE"
                    size={64}
                    className="h-16 w-16 transition group-hover:scale-105"
                  />
                  <span className="w-full truncate bg-[#121110] px-1 py-1 text-center font-mono-script text-[10px] text-[#CFCAC0]">
                    {char.name.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-[#262420] pt-3">
              <div>
                <div className="font-mono-script text-[10px] uppercase text-[#868178]">
                  Episodes
                </div>
                <div className="font-display text-xl font-bold text-[#F4F1EA]">
                  {activeSeries.episodes.length}
                </div>
              </div>
              <div>
                <div className="font-mono-script text-[10px] uppercase text-[#868178]">
                  Active Edges
                </div>
                <div className="font-display text-xl font-bold text-[#E5A93B]">
                  {activeSeries.relationships.length}
                </div>
              </div>
              <div>
                <div className="font-mono-script text-[10px] uppercase text-[#868178]">
                  Fallout Logs
                </div>
                <div className="font-display text-xl font-bold text-[#E03E2D]">
                  {totalConsequences}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Episode Quick Launch Row */}
        <div className="border-t border-[#2E2C28] bg-[#151413] px-5 py-4 sm:px-6">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono-script text-[11px] uppercase tracking-wider text-[#9E9A90]">
              SEASON EPISODE RUN SHEET (60s VERTICAL FORMAT)
            </span>
            <span className="font-mono-script text-[11px] text-[#706C64]">
              Click any episode to preview
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {activeSeries.episodes.map((ep) => (
              <div
                key={ep.id}
                className="group flex flex-col justify-between rounded-lg border border-[#2B2925] bg-[#1C1B19] p-3.5 transition hover:border-[#49453E]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-script text-[11px] font-bold text-[#E03E2D]">
                      EP {String(ep.episodeNumber).padStart(2, "0")}
                    </span>
                    <span className="font-mono-script text-[10px] text-[#8E8980]">
                      {ep.scenes.length} SCENES · ~{ep.durationSeconds}s
                    </span>
                  </div>
                  <h3 className="font-display mt-1 text-base font-bold text-[#F4F1EA]">
                    &ldquo;{ep.title}&rdquo;
                  </h3>
                  <div className="mt-2 space-y-1 text-xs">
                    <p className="text-[#D4CFC4]">
                      <span className="font-mono-script text-[10px] font-semibold text-[#E5A93B] mr-1.5">
                        A-PLOT
                      </span>
                      {ep.aPlotTitle}
                    </p>
                    <p className="text-[#9E9A90]">
                      <span className="font-mono-script text-[10px] font-semibold text-[#3BA56D] mr-1.5">
                        B-PLOT
                      </span>
                      {ep.bPlotTitle}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#2A2824] pt-2.5">
                  <span className="inline-flex items-center gap-1 font-mono-script text-[10px] text-[#9E9A90]">
                    <Flame className="h-3 w-3 text-[#E03E2D]" />
                    {ep.consequences.length} permanent shifts
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigateTab("scripts", ep.id)}
                      className="rounded px-2 py-1 text-[11px] font-medium text-[#CFCAC0] hover:bg-[#2A2824] cursor-pointer"
                    >
                      Script
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateTab("player", ep.id)}
                      className="inline-flex items-center gap-1 rounded bg-[#2B2925] px-2.5 py-1 text-[11px] font-semibold text-[#F4F1EA] hover:bg-[#E03E2D] transition cursor-pointer"
                    >
                      Play <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* All Series Slate */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#A5A096]" />
            <h2 className="font-display text-base font-bold text-[#F4F1EA]">
              Your Series Slate ({seriesList.length})
            </h2>
          </div>
          <button
            type="button"
            disabled={isRestoring}
            onClick={async () => {
              setIsRestoring(true);
              await onRestoreSample();
              setIsRestoring(false);
            }}
            className="inline-flex items-center gap-1.5 font-mono-script text-[11px] text-[#9E9A90] hover:text-[#F4F1EA] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            {isRestoring ? "Restoring..." : 'Reset "Lakehurst Transfer" Seed'}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {seriesList.map((item) => {
            const isActive = item.id === activeSeries.id;
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 transition ${
                  isActive
                    ? "border-[#E03E2D] bg-[#1E1C1A]"
                    : "border-[#2D2B27] bg-[#171615] hover:border-[#423F39]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectSeries(item.id)}
                    className="text-left flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Film className="h-3.5 w-3.5 text-[#E5A93B]" />
                      <span className="font-mono-script text-[10px] uppercase tracking-wider text-[#9E9A90]">
                        {item.setting}
                      </span>
                    </div>
                    <h3 className="font-display mt-1 text-base font-bold text-[#F4F1EA]">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[#9E9A90]">
                      {item.tagline}
                    </p>
                  </button>
                  {seriesList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id, item.title)}
                      title="Delete series"
                      className="rounded p-1.5 text-[#706C64] hover:bg-[#2A2824] hover:text-[#E03E2D] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#2A2824] pt-2.5 font-mono-script text-[11px] text-[#A5A096]">
                  <span>
                    {item.characterCount} Cast · {item.episodeCount} Eps
                  </span>
                  {isActive ? (
                    <span className="text-[#E03E2D] font-semibold">OPEN</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectSeries(item.id)}
                      className="text-[#F4F1EA] hover:underline cursor-pointer"
                    >
                      Open Studio →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
