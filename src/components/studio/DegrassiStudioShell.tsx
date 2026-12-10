"use client";

import React, { useCallback, useState } from "react";
import {
  Clapperboard,
  Film,
  LayoutDashboard,
  Play,
  Radio,
  Users,
} from "lucide-react";
import type { SeriesDTO, SeriesSummaryDTO } from "@/types/studio";
import { ShowrunnerDashboard } from "./ShowrunnerDashboard";
import { CastRelationshipWeb } from "./CastRelationshipWeb";
import { ScriptEditor } from "./ScriptEditor";
import { StoryboardPlayer } from "./StoryboardPlayer";

export type StudioTab = "dashboard" | "cast" | "scripts" | "player";

interface DegrassiStudioShellProps {
  initialSeriesList: SeriesSummaryDTO[];
  initialActiveSeries: SeriesDTO;
}

const NAV_ITEMS: Array<{
  id: StudioTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "dashboard",
    label: "Showrunner Dashboard",
    shortLabel: "Studio",
    icon: LayoutDashboard,
  },
  {
    id: "cast",
    label: "Cast & Tension Web",
    shortLabel: "Cast Web",
    icon: Users,
  },
  {
    id: "scripts",
    label: "Season & Script Editor",
    shortLabel: "Scripts",
    icon: Clapperboard,
  },
  {
    id: "player",
    label: "9:16 Storyboard Player",
    shortLabel: "9:16 Live",
    icon: Play,
  },
];

export const DegrassiStudioShell: React.FC<DegrassiStudioShellProps> = ({
  initialSeriesList,
  initialActiveSeries,
}) => {
  const [seriesList, setSeriesList] =
    useState<SeriesSummaryDTO[]>(initialSeriesList);
  const [activeSeries, setActiveSeries] =
    useState<SeriesDTO>(initialActiveSeries);
  const [activeTab, setActiveTab] = useState<StudioTab>("dashboard");
  const [activeEpisodeId, setActiveEpisodeId] = useState<string>(
    initialActiveSeries.episodes[0]?.id ?? ""
  );
  const [loadingSeries, setLoadingSeries] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const refreshSeriesList = useCallback(async () => {
    const res = await fetch("/api/series", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setSeriesList(data.series);
    }
  }, []);

  const refreshActiveSeries = useCallback(
    async (targetId?: string) => {
      const id = targetId ?? activeSeries.id;
      const res = await fetch(`/api/series/${id}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setActiveSeries(data.series);
        setActiveEpisodeId((prev) => {
          const exists = data.series.episodes.some(
            (e: { id: string }) => e.id === prev
          );
          return exists ? prev : data.series.episodes[0]?.id ?? "";
        });
      }
      await refreshSeriesList();
    },
    [activeSeries.id, refreshSeriesList]
  );

  const handleSelectSeries = async (id: string) => {
    if (id === activeSeries.id) return;
    setLoadingSeries(true);
    try {
      await refreshActiveSeries(id);
      showToast("Switched active production");
    } finally {
      setLoadingSeries(false);
    }
  };

  const handleSeriesCreated = async (created: SeriesDTO) => {
    setActiveSeries(created);
    setActiveEpisodeId(created.episodes[0]?.id ?? "");
    await refreshSeriesList();
    setActiveTab("scripts");
    showToast(
      `Greenlit "${created.title}" with ${created.episodes.length} serialized episodes!`
    );
  };

  const handleSeriesDeleted = async (deletedId: string) => {
    const remaining = seriesList.filter((s) => s.id !== deletedId);
    setSeriesList(remaining);
    if (deletedId === activeSeries.id && remaining[0]) {
      await refreshActiveSeries(remaining[0].id);
    } else {
      await refreshSeriesList();
    }
    showToast("Deleted series");
  };

  const handleRestoreSample = async () => {
    const res = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ forceReset: true }),
    });
    if (res.ok) {
      const data = await res.json();
      setActiveSeries(data.series);
      setActiveEpisodeId(data.series.episodes[0]?.id ?? "");
      await refreshSeriesList();
      showToast('Restored "Lakehurst Transfer" 3-episode sample season');
    }
  };

  const handleNavigateTab = (tab: StudioTab, epId?: string) => {
    if (epId) setActiveEpisodeId(epId);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#111110] text-[#F4F1EA]">
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#2E2C28] bg-[#141312]/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E03E2D] text-white">
            <Film className="h-4 w-4" />
          </span>
          <div>
            <div className="font-display text-sm font-bold tracking-tight leading-none">
              DegrassiGen
            </div>
            <div className="font-mono-script text-[10px] text-[#E5A93B] truncate max-w-[155px]">
              {activeSeries.title}
            </div>
          </div>
        </div>

        <select
          aria-label="Switch active series"
          value={activeSeries.id}
          onChange={(e) => handleSelectSeries(e.target.value)}
          className="max-w-[150px] truncate rounded-lg border border-[#34312C] bg-[#1D1C1A] px-2.5 py-1.5 font-mono-script text-[11px] text-[#F4F1EA]"
        >
          {seriesList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </header>

      {/* Desktop Left Studio Rail */}
      <aside className="hidden lg:flex lg:w-[252px] lg:shrink-0 lg:flex-col lg:justify-between border-r border-[#2B2925] bg-[#141312] p-4 pb-16 sticky top-0 h-screen">
        <div className="space-y-6">
          {/* Brand Wordmark */}
          <div className="flex items-center gap-3 px-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E03E2D] text-white">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-lg font-bold tracking-tight leading-none">
                DegrassiGen
              </div>
              <div className="font-mono-script mt-0.5 text-[10px] tracking-[0.16em] text-[#9E9A90]">
                NEXTGEN STUDIO
              </div>
            </div>
          </div>

          {/* Active Series Switcher */}
          <div className="rounded-xl border border-[#2C2A26] bg-[#1A1917] p-3 space-y-2">
            <span className="block font-mono-script text-[10px] uppercase tracking-wider text-[#8C877E]">
              ACTIVE SERIES
            </span>
            <select
              aria-label="Active Series"
              value={activeSeries.id}
              onChange={(e) => handleSelectSeries(e.target.value)}
              className="w-full rounded-lg border border-[#36332E] bg-[#121110] px-2.5 py-2 text-xs font-semibold text-[#F4F1EA] focus:border-[#E03E2D] focus:outline-none"
            >
              {seriesList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.episodeCount} eps)
                </option>
              ))}
            </select>
            <div className="font-mono-script text-[10px] text-[#E5A93B] truncate">
              {activeSeries.setting}
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  type="button"
                  onClick={() => handleNavigateTab(item.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition cursor-pointer ${
                    active
                      ? "bg-[#24221F] text-[#F4F1EA] border border-[#3B3832]"
                      : "text-[#9E9A90] hover:bg-[#1B1A18] hover:text-[#F4F1EA] border border-transparent"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-[#E03E2D]" : "text-[#7A756D]"
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Episode Jump */}
          <div className="space-y-1.5 border-t border-[#262420] pt-4">
            <span className="block px-1 font-mono-script text-[10px] uppercase tracking-wider text-[#8C877E]">
              EPISODES ({activeSeries.episodes.length})
            </span>
            <div className="space-y-1 max-h-[210px] overflow-y-auto pr-1">
              {activeSeries.episodes.map((ep) => {
                const isSelected = ep.id === activeEpisodeId;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => {
                      setActiveEpisodeId(ep.id);
                      if (activeTab === "dashboard" || activeTab === "cast") {
                        setActiveTab("player");
                      }
                    }}
                    className={`w-full flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                      isSelected
                        ? "bg-[#E03E2D]/16 text-[#F4F1EA] font-semibold"
                        : "text-[#9E9A90] hover:bg-[#1D1C1A] hover:text-[#F4F1EA]"
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-mono-script text-[10px] text-[#E5A93B] mr-1.5">
                        E{ep.episodeNumber}
                      </span>
                      {ep.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Phase 1 Zero-Cost Telemetry */}
        <div className="rounded-xl border border-[#2A2824] bg-[#181715] p-3 text-[11px] space-y-1">
          <div className="flex items-center gap-1.5 font-mono-script text-[10px] font-bold text-[#3BA56D]">
            <Radio className="h-3 w-3" />
            PHASE 1 · $0 MEDIA ENGINE
          </div>
          <p className="text-[#8E8980] leading-snug">
            SQLite + Remotion 9:16 + Procedural SVG + Web Speech API.
          </p>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-10 max-w-[1280px] mx-auto w-full">
        {loadingSeries ? (
          <div className="studio-card rounded-xl p-12 text-center font-mono-script text-xs text-[#9E9A90]">
            Loading production bible...
          </div>
        ) : (
          <>
            {activeTab === "dashboard" && (
              <ShowrunnerDashboard
                seriesList={seriesList}
                activeSeries={activeSeries}
                onSelectSeries={handleSelectSeries}
                onSeriesCreated={handleSeriesCreated}
                onSeriesDeleted={handleSeriesDeleted}
                onRestoreSample={handleRestoreSample}
                onNavigateTab={handleNavigateTab}
              />
            )}
            {activeTab === "cast" && (
              <CastRelationshipWeb
                series={activeSeries}
                onSeriesUpdated={() => refreshActiveSeries()}
                onToast={showToast}
              />
            )}
            {activeTab === "scripts" && (
              <ScriptEditor
                series={activeSeries}
                activeEpisodeId={activeEpisodeId}
                onSelectEpisode={setActiveEpisodeId}
                onSeriesUpdated={() => refreshActiveSeries()}
                onOpenPlayer={(epId) => handleNavigateTab("player", epId)}
                onToast={showToast}
              />
            )}
            {activeTab === "player" && (
              <StoryboardPlayer
                series={activeSeries}
                activeEpisodeId={activeEpisodeId}
                onSelectEpisode={setActiveEpisodeId}
                onEditScript={(epId) => handleNavigateTab("scripts", epId)}
                onToast={showToast}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 grid grid-cols-4 border-t border-[#2E2C28] bg-[#141312]/95 backdrop-blur lg:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigateTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium cursor-pointer ${
                active ? "text-[#E03E2D]" : "text-[#9E9A90]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Subtle Toast Banner */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 rounded-lg border border-[#3E3B35] bg-[#1E1D1B] px-4 py-2.5 text-xs font-semibold text-[#F4F1EA] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
};
