"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  Bookmark,
  Clapperboard,
  Flame,
  GitBranch,
  Play,
  Plus,
  Radio,
  Search,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { EpisodeDTO, RelationshipDTO, SeriesDTO } from "@/types/studio";
import { CinematicArtCanvas } from "@/components/CinematicArtCanvas";
import { VibeLogo } from "./VibeLogo";
import { VibeShortsPlayer, type CanonChoiceRecord } from "./VibeShortsPlayer";
import { VibeStudioPanel } from "./VibeStudioPanel";

type VibeTab = "airing" | "stage" | "room" | "saved";

interface VibeDramaAppProps {
  initialCatalog: SeriesDTO[];
}

const MOOD_FILTERS = [
  { id: "All", label: "All Series" },
  { id: "Scandals", label: "Hallway Fallout" },
  { id: "Family Secrets", label: "Family Pressure" },
  { id: "School & Campus", label: "Campus Lines" },
  { id: "Exclusive", label: "After Hours" },
  { id: "New", label: "Fresh Pilots" },
] as const;

export const VibeDramaApp: React.FC<VibeDramaAppProps> = ({
  initialCatalog,
}) => {
  const [catalog, setCatalog] = useState<SeriesDTO[]>(initialCatalog);
  const [activeTab, setActiveTab] = useState<VibeTab>("airing");
  const [studioSubTab, setStudioSubTab] = useState<"script" | "cast" | "create">(
    "script"
  );
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Active series & episode shared across Stage + Writers' Room
  const [activeSeriesId, setActiveSeriesId] = useState<string>(
    initialCatalog[0]?.id ?? ""
  );
  const [activeEpisodeNum, setActiveEpisodeNum] = useState<number>(1);

  // Unique VibeDrama Canon State (zero coins / zero paywalls!)
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    initialCatalog.slice(0, 3).map((s) => s.id)
  );
  const [canonChoices, setCanonChoices] = useState<CanonChoiceRecord[]>([]);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const activeSeries = useMemo(
    () => catalog.find((s) => s.id === activeSeriesId) ?? catalog[0],
    [catalog, activeSeriesId]
  );

  const spotlightSeries = catalog[0];

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((s) => {
      const catOk =
        activeFilter === "All" || s.categories.includes(activeFilter as never);
      const qOk =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.genreLabel.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [catalog, activeFilter, searchQuery]);

  const savedSeries = useMemo(
    () => catalog.filter((s) => savedIds.includes(s.id)),
    [catalog, savedIds]
  );

  const openOnStage = (seriesId: string, epNum = 1) => {
    setActiveSeriesId(seriesId);
    setActiveEpisodeNum(epNum);
    setActiveTab("stage");
  };

  const openWritersRoom = (
    seriesId: string,
    sub: "script" | "cast" | "create" = "script",
    epNum = 1
  ) => {
    setActiveSeriesId(seriesId);
    setActiveEpisodeNum(epNum);
    setStudioSubTab(sub);
    setActiveTab("room");
  };

  const handleToggleLike = (seriesId: string) => {
    setLikedIds((prev) =>
      prev.includes(seriesId)
        ? prev.filter((id) => id !== seriesId)
        : [...prev, seriesId]
    );
  };

  const handleToggleSave = (seriesId: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(seriesId);
      showToast(exists ? "Removed from Saved Shelf" : "Added to Saved Shelf");
      return exists ? prev.filter((id) => id !== seriesId) : [...prev, seriesId];
    });
  };

  const handleGenerateNextEpisode = async (
    seriesId: string,
    epNum: number
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/series/${seriesId}/episodes/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ episodeNumber: epNum }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to write episode");
      setCatalog((prev) =>
        prev.map((s) => (s.id === seriesId ? data.series : s))
      );
      showToast(`Episode ${epNum} written with carried-over consequences!`);
      return true;
    } catch {
      showToast("Could not generate the next episode right now.");
      return false;
    }
  };

  const handleApplyBranchChoice = useCallback(
    (
      seriesId: string,
      rel: RelationshipDTO | null,
      choice: {
        episodeNumber: number;
        label: string;
        consequenceSummary: string;
        trustDelta: number;
        nextStatus: RelationshipDTO["status"];
      }
    ) => {
      const targetSeries = catalog.find((s) => s.id === seriesId);
      setCanonChoices((prev) => [
        {
          id: `choice-${Date.now()}`,
          seriesId,
          seriesTitle: targetSeries?.title ?? "Series",
          episodeNumber: choice.episodeNumber,
          choiceLabel: choice.label,
          consequenceSummary: choice.consequenceSummary,
          trustDelta: choice.trustDelta,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
        ...prev,
      ]);

      if (rel) {
        const nextTrust = Math.max(
          -100,
          Math.min(100, rel.trustScore + choice.trustDelta)
        );
        setCatalog((prev) =>
          prev.map((s) =>
            s.id !== seriesId
              ? s
              : {
                  ...s,
                  relationships: s.relationships.map((r) =>
                    r.id === rel.id
                      ? {
                          ...r,
                          trustScore: nextTrust,
                          status: choice.nextStatus,
                          historyNote: choice.consequenceSummary,
                        }
                      : r
                  ),
                }
          )
        );
        fetch(`/api/relationships/${rel.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            trustScore: nextTrust,
            status: choice.nextStatus,
            historyNote: choice.consequenceSummary,
          }),
        }).catch(() => {});
      }

      showToast(
        `Canon Locked: ${choice.label} (Trust ${
          choice.trustDelta >= 0 ? `+${choice.trustDelta}` : choice.trustDelta
        })`
      );
    },
    [catalog, showToast]
  );

  const handleSceneMediaUpdated = useCallback(
    (
      seriesId: string,
      sceneId: string,
      patch: { videoUrl?: string | null; audioUrl?: string | null }
    ) => {
      setCatalog((prev) =>
        prev.map((s) =>
          s.id !== seriesId
            ? s
            : {
                ...s,
                episodes: s.episodes.map((ep) => ({
                  ...ep,
                  scenes: ep.scenes.map((sc) =>
                    sc.id === sceneId ? { ...sc, ...patch } : sc
                  ),
                })),
              }
        )
      );
    },
    []
  );

  const handleEpisodeUpdated = useCallback(
    (seriesId: string, updated: EpisodeDTO) => {
      setCatalog((prev) =>
        prev.map((s) =>
          s.id !== seriesId
            ? s
            : {
                ...s,
                episodes: s.episodes.map((ep) =>
                  ep.id === updated.id ? updated : ep
                ),
              }
        )
      );
    },
    []
  );

  const handleRelationshipUpdated = useCallback(
    (seriesId: string, relId: string, patch: Partial<RelationshipDTO>) => {
      setCatalog((prev) =>
        prev.map((s) =>
          s.id !== seriesId
            ? s
            : {
                ...s,
                relationships: s.relationships.map((r) =>
                  r.id === relId ? { ...r, ...patch } : r
                ),
              }
        )
      );
    },
    []
  );

  const handleSeriesCreated = (
    created: SeriesDTO,
    report?: {
      mode?: string;
      generatedAudioCount?: number;
    }
  ) => {
    setCatalog((prev) => [created, ...prev]);
    setSavedIds((prev) => [created.id, ...prev]);
    setActiveSeriesId(created.id);
    setActiveEpisodeNum(1);
    setActiveTab("stage");
    showToast(
      report?.mode === "google_genai"
        ? `Pilot Live: "${created.title}" (${report.generatedAudioCount ?? 0} Gemini TTS scenes)!`
        : `Pilot Live: "${created.title}" ($0 Writers' Room)!`
    );
  };

  const handleNextSeries = () => {
    if (catalog.length <= 1) return;
    const idx = catalog.findIndex((s) => s.id === activeSeriesId);
    const next = catalog[(idx + 1) % catalog.length];
    if (next) {
      setActiveSeriesId(next.id);
      setActiveEpisodeNum(1);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#0B0A0F] text-[#F7F5F0] flex flex-col">
      {/* ======================== ORIGINAL RESPONSIVE TOP EDITORIAL NAV ======================== */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0A0F]/92 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 lg:px-6 h-15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab("airing")}
              className="cursor-pointer focus:outline-none"
            >
              <VibeLogo />
            </button>

            {/* Desktop Primary Navigation (4 Unique Pillars — Zero Rewards/Coins) */}
            <nav className="hidden md:flex items-center gap-1">
              {(
                [
                  { id: "airing", label: "Now Airing" },
                  { id: "stage", label: "Interactive Stage" },
                  { id: "room", label: "Writers' Room" },
                  { id: "saved", label: "Canon & Saved" },
                ] as Array<{ id: VibeTab; label: string }>
              ).map((nav) => {
                const active = activeTab === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setActiveTab(nav.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? "bg-[#C8FF2E] text-[#0B0A0F]"
                        : "text-[#9A96A6] hover:text-white"
                    }`}
                  >
                    {nav.label}
                    {nav.id === "saved" && canonChoices.length > 0 && (
                      <span className="ml-1.5 rounded-full bg-black/25 px-1.5 py-0.2 text-[10px]">
                        {canonChoices.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVoiceEnabled((v) => !v)}
              title="Toggle Gemini 2.5 Flash TTS Voice Acting"
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                voiceEnabled
                  ? "border-[#C8FF2E]/40 bg-[#C8FF2E]/10 text-[#C8FF2E]"
                  : "border-white/10 bg-[#14131B] text-[#9A96A6]"
              }`}
            >
              {voiceEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>Gemini TTS</span>
            </button>

            <button
              type="button"
              onClick={() => openWritersRoom(activeSeries.id, "create", 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF2E] px-3.5 py-1.5 text-xs font-black text-[#0B0A0F] hover:bg-[#D8FF63] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[3]" />
              <span>Pitch Series</span>
            </button>

            <button
              type="button"
              aria-label="Search"
              onClick={() => {
                setActiveTab("airing");
                setSearchOpen((v) => !v);
                if (searchOpen) setSearchQuery("");
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#14131B] border border-white/10 text-white/90 hover:bg-[#1D1B27] cursor-pointer"
            >
              {searchOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ======================== VIEW 1: NOW AIRING (ORIGINAL EDITORIAL HOME) ======================== */}
      {activeTab === "airing" && (
        <main className="w-full max-w-6xl mx-auto px-4 lg:px-6 pt-5 pb-28 lg:pb-14 space-y-8">
          {searchOpen && (
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search series, themes, characters, or secrets..."
              className="w-full rounded-2xl border border-white/15 bg-[#14131B] px-4 py-3 text-sm text-white placeholder:text-[#9A96A6] focus:border-[#C8FF2E] focus:outline-none"
            />
          )}

          {/* Asymmetric Editorial Premiere Stage */}
          {spotlightSeries && !searchQuery && activeFilter === "All" && (
            <section className="grid lg:grid-cols-[1.35fr_0.95fr] gap-5 items-stretch">
              {/* Left: Live Illustrated Feature Card */}
              <div className="relative rounded-3xl overflow-hidden border border-white/12 bg-[#14131B] min-h-[320px] sm:min-h-[360px] flex flex-col justify-end">
                <div className="absolute inset-0">
                  <CinematicArtCanvas
                    variant="scene"
                    posterTheme={spotlightSeries.posterTheme}
                    locationKey="HALLWAY"
                    mood="FLUORESCENT_TENSE"
                    cameraMotion="HANDHELD_PUSH"
                    emotion="TENSE"
                    progress={0.42}
                    timeSec={2.4}
                    speakerSlot={0}
                    duoShot={true}
                    isTalking={false}
                    featuredCharacters={spotlightSeries.characters.slice(0, 2)}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A0F] via-[#0B0A0F]/60 to-transparent" />
                </div>

                <div className="relative z-10 p-5 sm:p-7 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF2E] px-2.5 py-0.5 font-mono-code text-[10px] font-black uppercase text-[#0B0A0F]">
                      <Radio className="h-3 w-3" /> INTERACTIVE PREMIERE
                    </span>
                    <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 text-[11px] font-semibold text-white/85">
                      {spotlightSeries.genreLabel}
                    </span>
                    <span className="font-mono-code text-[11px] text-[#C8FF2E]">
                      100% FREE · NO COIN WALLS
                    </span>
                  </div>

                  <div>
                    <h1 className="font-serif-drama text-3xl sm:text-4xl font-bold text-[#F7F5F0] leading-[1.08]">
                      {spotlightSeries.title}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#D4D1DD] max-w-xl mt-2 leading-relaxed">
                      {spotlightSeries.tagline}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openOnStage(spotlightSeries.id, 1)}
                      className="inline-flex items-center gap-2 rounded-full bg-[#C8FF2E] px-5 py-2.5 text-xs font-black text-[#0B0A0F] hover:bg-[#D8FF63] cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Watch &amp; Decide EP 1
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openWritersRoom(spotlightSeries.id, "cast", 1)
                      }
                      className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/50 backdrop-blur-md px-4 py-2.5 text-xs font-bold text-[#F7F5F0] hover:bg-white/10 cursor-pointer"
                    >
                      <GitBranch className="h-3.5 w-3.5 text-[#C8FF2E]" />
                      Inspect Tension Web
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Live Universe Consequence Pulse */}
              <div className="rounded-3xl border border-white/10 bg-[#14131B] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#FF4D3D] flex items-center gap-1.5">
                      <Flame className="h-3.5 w-3.5" />
                      ACTIVE STORY FALLOUT
                    </span>
                    <span className="font-mono-code text-[10px] text-[#9A96A6]">
                      CHOICES ARE PERMANENT
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {spotlightSeries.relationships.slice(0, 3).map((rel) => (
                      <div
                        key={rel.id}
                        className="rounded-2xl border border-white/[0.07] bg-[#0B0A0F] p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs font-extrabold">
                          <span>
                            {(rel.fromCharName ?? "Lead").split(" ")[0]}{" "}
                            <span className="text-[#C8FF2E]">↔</span>{" "}
                            {(rel.toCharName ?? "Rival").split(" ")[0]}
                          </span>
                          <span
                            className={`font-mono-code text-[10px] ${
                              rel.trustScore < 0
                                ? "text-[#FF4D3D]"
                                : "text-[#C8FF2E]"
                            }`}
                          >
                            Trust {rel.trustScore > 0 ? `+${rel.trustScore}` : rel.trustScore} ·{" "}
                            {rel.status.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9A96A6] line-clamp-2 leading-snug">
                          {rel.historyNote}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#C8FF2E]/25 bg-[#C8FF2E]/[0.07] p-3.5 flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <div className="font-extrabold text-[#F7F5F0]">
                      Bring Your Own Clips or Voice with Gemini TTS
                    </div>
                    <div className="text-[11px] text-[#A5A1B2] mt-0.5">
                      Upload free MP4s per scene or run $0 Free Tier voice acting.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openWritersRoom(spotlightSeries.id, "script", 1)
                    }
                    className="shrink-0 rounded-full bg-[#C8FF2E] px-3 py-1.5 text-[11px] font-black text-[#0B0A0F] cursor-pointer"
                  >
                    Open Room
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Drama Mood Filter Strip */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {MOOD_FILTERS.map((flt) => {
                  const active = activeFilter === flt.id;
                  return (
                    <button
                      key={flt.id}
                      type="button"
                      onClick={() => setActiveFilter(flt.id)}
                      className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold border transition cursor-pointer ${
                        active
                          ? "border-[#C8FF2E] bg-[#C8FF2E] text-[#0B0A0F]"
                          : "border-white/10 bg-[#14131B] text-[#9A96A6] hover:text-white"
                      }`}
                    >
                      {flt.label}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono-code text-[11px] text-[#9A96A6]">
                {filteredCatalog.length} INTERACTIVE SERIES
              </span>
            </div>

            {/* Original Anthology Series Cards (Not a BlinkDrama 3-col EP32 clone) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCatalog.map((series) => (
                <article
                  key={series.id}
                  className="group rounded-3xl overflow-hidden border border-white/10 bg-[#14131B] hover:border-[#C8FF2E]/40 transition flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => openOnStage(series.id, 1)}
                    className="relative h-52 w-full overflow-hidden text-left cursor-pointer"
                  >
                    <CinematicArtCanvas
                      variant="scene"
                      posterTheme={series.posterTheme}
                      locationKey={
                        series.episodes[0]?.scenes[0]?.locationKey || "HALLWAY"
                      }
                      mood="FLUORESCENT_TENSE"
                      cameraMotion="HANDHELD_PUSH"
                      emotion="TENSE"
                      progress={0.35}
                      timeSec={1.8}
                      speakerSlot={0}
                      duoShot={true}
                      isTalking={false}
                      featuredCharacters={series.characters.slice(0, 2)}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#14131B] via-black/25 to-transparent" />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="rounded-full bg-black/70 border border-white/15 px-2.5 py-0.5 text-[10px] font-bold text-[#F7F5F0]">
                        {series.genreLabel}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3 rounded-full bg-black/70 border border-white/15 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-[#C8FF2E]">
                      {series.episodes.length} EPS READY
                    </div>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <h3 className="font-serif-drama text-lg font-bold text-[#F7F5F0] leading-snug group-hover:text-[#C8FF2E] transition-colors">
                        {series.title}
                      </h3>
                      <p className="text-xs text-[#9A96A6] line-clamp-2 leading-relaxed">
                        {series.tagline}
                      </p>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {series.characters.slice(0, 3).map((ch) => (
                          <span
                            key={ch.id}
                            className="rounded-md bg-[#0B0A0F] border border-white/[0.07] px-2 py-0.5 text-[10px] font-semibold text-[#D4D1DD]"
                          >
                            {ch.name.split(" ")[0]}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openOnStage(series.id, 1)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#C8FF2E] py-2 text-xs font-black text-[#0B0A0F] hover:bg-[#D8FF63] cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Watch &amp; Decide
                      </button>
                      <button
                        type="button"
                        onClick={() => openWritersRoom(series.id, "script", 1)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#0B0A0F] px-3.5 py-2 text-xs font-bold text-[#F7F5F0] hover:border-[#C8FF2E]/50 cursor-pointer"
                      >
                        <Clapperboard className="h-3.5 w-3.5 text-[#C8FF2E]" />
                        Direct
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* ======================== VIEW 2: INTERACTIVE 9:16 STAGE ======================== */}
      {activeTab === "stage" && activeSeries && (
        <VibeShortsPlayer
          series={activeSeries}
          episodeNumber={activeEpisodeNum}
          isLiked={likedIds.includes(activeSeries.id)}
          isSaved={savedIds.includes(activeSeries.id)}
          voiceEnabled={voiceEnabled}
          onToggleVoice={() => setVoiceEnabled((v) => !v)}
          onToggleLike={handleToggleLike}
          onToggleSave={handleToggleSave}
          onSelectEpisodeNumber={setActiveEpisodeNum}
          onGenerateNextEpisode={handleGenerateNextEpisode}
          onApplyBranchChoice={handleApplyBranchChoice}
          onOpenInStudio={() =>
            openWritersRoom(activeSeries.id, "script", activeEpisodeNum)
          }
          onSceneMediaUpdated={handleSceneMediaUpdated}
          onBackHome={() => setActiveTab("airing")}
          onNextSeries={handleNextSeries}
          onToast={showToast}
        />
      )}

      {/* ======================== VIEW 3: WRITERS' ROOM ======================== */}
      {activeTab === "room" && activeSeries && (
        <VibeStudioPanel
          catalog={catalog}
          activeSeries={activeSeries}
          activeEpisodeNum={activeEpisodeNum}
          initialSubTab={studioSubTab}
          canonChoices={canonChoices}
          onSelectSeries={setActiveSeriesId}
          onSelectEpisodeNum={setActiveEpisodeNum}
          onWatchEpisode={openOnStage}
          onSceneMediaUpdated={handleSceneMediaUpdated}
          onEpisodeUpdated={handleEpisodeUpdated}
          onRelationshipUpdated={handleRelationshipUpdated}
          onSeriesCreated={handleSeriesCreated}
          onToast={showToast}
        />
      )}

      {/* ======================== VIEW 4: CANON & SAVED SHELF ======================== */}
      {activeTab === "saved" && (
        <main className="w-full max-w-6xl mx-auto px-4 lg:px-6 pt-6 pb-28 lg:pb-14 grid lg:grid-cols-[1.2fr_0.8fr] gap-6">
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-serif-drama text-2xl font-bold text-[#F7F5F0]">
                  Saved Series Shelf
                </h1>
                <p className="text-xs text-[#9A96A6]">
                  {savedSeries.length} shows pinned to your personal slate
                </p>
              </div>
              <button
                type="button"
                onClick={() => openWritersRoom(activeSeries.id, "create", 1)}
                className="inline-flex items-center gap-1 rounded-full bg-[#C8FF2E] px-3.5 py-2 text-xs font-black text-[#0B0A0F] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 stroke-[3]" />
                Pitch Series
              </button>
            </div>

            {savedSeries.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#14131B] p-8 text-center space-y-2">
                <p className="text-sm font-bold">No saved series yet</p>
                <p className="text-xs text-[#9A96A6]">
                  Bookmark any drama on the Stage or pitch your own in the Writers&apos; Room.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {savedSeries.map((series) => (
                  <div
                    key={series.id}
                    className="rounded-2xl border border-white/10 bg-[#14131B] p-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <span className="font-mono-code text-[10px] font-bold uppercase text-[#C8FF2E]">
                        {series.genreLabel} · {series.episodes.length} EPS
                      </span>
                      <h3 className="font-serif-drama text-lg font-bold text-[#F7F5F0] truncate">
                        {series.title}
                      </h3>
                      <p className="text-xs text-[#9A96A6] line-clamp-1">
                        {series.tagline}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openOnStage(series.id, 1)}
                        className="rounded-full bg-[#C8FF2E] px-3.5 py-1.5 text-xs font-black text-[#0B0A0F] cursor-pointer"
                      >
                        Watch
                      </button>
                      <button
                        type="button"
                        onClick={() => openWritersRoom(series.id, "script", 1)}
                        className="rounded-full border border-white/15 bg-[#0B0A0F] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Room
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-white/10 bg-[#14131B] p-5 space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#C8FF2E]" />
              <h2 className="text-sm font-extrabold uppercase tracking-wider">
                Canon Decision History ({canonChoices.length})
              </h2>
            </div>
            {canonChoices.length === 0 ? (
              <p className="text-xs text-[#9A96A6] leading-relaxed">
                Every cliffhanger decision you make in VibeDrama is recorded here and permanently shifts your cast&apos;s trust scores.
              </p>
            ) : (
              <div className="space-y-2.5">
                {canonChoices.map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded-2xl bg-[#0B0A0F] border border-white/[0.07] p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono-code text-[10px]">
                      <span className="text-[#C8FF2E] font-bold">
                        {ch.seriesTitle} · EP {ch.episodeNumber}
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
          </section>
        </main>
      )}

      {/* ======================== MOBILE 4-TAB BOTTOM BAR (ZERO COINS/REWARDS) ======================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-4 border-t border-white/[0.09] bg-[#0B0A0F]/95 backdrop-blur-xl pb-1.5 pt-2">
        {(
          [
            { id: "airing", label: "Airing", icon: Radio },
            { id: "stage", label: "Stage", icon: Play },
            { id: "room", label: "Room", icon: Clapperboard },
            { id: "saved", label: "Canon", icon: Bookmark },
          ] as Array<{
            id: VibeTab;
            label: string;
            icon: React.ComponentType<{ className?: string }>;
          }>
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-0.5 cursor-pointer ${
                active ? "text-[#C8FF2E]" : "text-[#9A96A6]"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-bold">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast */}
      {toast && (
        <div className="fixed top-18 left-1/2 -translate-x-1/2 z-50 rounded-full border border-[#C8FF2E]/45 bg-[#14131B]/95 backdrop-blur-md px-4 py-2 text-xs font-bold text-[#F7F5F0] shadow-2xl whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
};
