"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  Bookmark,
  Check,
  Clapperboard,
  Coins,
  Compass,
  Flame,
  Play,
  Plus,
  Search,
  Sparkles,
  Tv,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { EpisodeDTO, RelationshipDTO, SeriesDTO } from "@/types/studio";
import { CinematicArtCanvas } from "@/components/CinematicArtCanvas";
import { VibeLogo } from "./VibeLogo";
import { VibeShortsPlayer } from "./VibeShortsPlayer";
import { VibeStudioPanel } from "./VibeStudioPanel";

type VibeTab = "discover" | "watch" | "studio" | "library" | "pass";

interface VibeDramaAppProps {
  initialCatalog: SeriesDTO[];
}

const VIBE_FILTERS = [
  { id: "Trending", label: "Trending" },
  { id: "Scandals", label: "Campus Scandals" },
  { id: "Family Secrets", label: "Family Secrets" },
  { id: "School & Campus", label: "High Stakes" },
  { id: "Exclusive", label: "Originals" },
  { id: "New", label: "Just Dropped" },
] as const;

const DAILY_REWARDS = [
  { day: 1, coins: 50 },
  { day: 2, coins: 60 },
  { day: 3, coins: 75 },
  { day: 4, coins: 80 },
  { day: 5, coins: 100 },
  { day: 6, coins: 120 },
  { day: 7, coins: 200 },
];

export const VibeDramaApp: React.FC<VibeDramaAppProps> = ({
  initialCatalog,
}) => {
  const [catalog, setCatalog] = useState<SeriesDTO[]>(initialCatalog);
  const [activeTab, setActiveTab] = useState<VibeTab>("discover");
  const [studioSubTab, setStudioSubTab] = useState<"script" | "cast" | "create">(
    "script"
  );
  const [activeFilter, setActiveFilter] = useState<string>("Trending");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Active series & episode shared across Watch + Studio
  const [activeSeriesId, setActiveSeriesId] = useState<string>(
    initialCatalog[0]?.id ?? ""
  );
  const [activeEpisodeNum, setActiveEpisodeNum] = useState<number>(1);

  // User wallet, library & preferences
  const [coins, setCoins] = useState<number>(120);
  const [hasVibePass, setHasVibePass] = useState<boolean>(false);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    initialCatalog.slice(0, 3).map((s) => s.id)
  );
  const [unlockedKeys, setUnlockedKeys] = useState<string[]>([]);
  const [claimedDays, setClaimedDays] = useState<number[]>([]);
  const [adClaiming, setAdClaiming] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [showPassModal, setShowPassModal] = useState<boolean>(false);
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
        activeFilter === "Trending" ||
        s.categories.includes(activeFilter as never);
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

  const openInWatch = (seriesId: string, epNum = 1) => {
    setActiveSeriesId(seriesId);
    setActiveEpisodeNum(epNum);
    setActiveTab("watch");
  };

  const openInStudio = (
    seriesId: string,
    sub: "script" | "cast" | "create" = "script",
    epNum = 1
  ) => {
    setActiveSeriesId(seriesId);
    setActiveEpisodeNum(epNum);
    setStudioSubTab(sub);
    setActiveTab("studio");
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
      showToast(exists ? "Removed from Library" : "Saved to VibeDrama Library");
      return exists ? prev.filter((id) => id !== seriesId) : [...prev, seriesId];
    });
  };

  const handleUnlockEpisode = async (
    seriesId: string,
    epNum: number,
    cost: number
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/series/${seriesId}/episodes/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ episodeNumber: epNum }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unlock failed");

      setCatalog((prev) =>
        prev.map((s) => (s.id === seriesId ? data.series : s))
      );
      if (cost > 0) setCoins((c) => Math.max(0, c - cost));
      setUnlockedKeys((prev) =>
        prev.includes(`${seriesId}:${epNum}`)
          ? prev
          : [...prev, `${seriesId}:${epNum}`]
      );
      showToast(`Unlocked Episode ${epNum}!`);
      return true;
    } catch {
      showToast("Could not unlock episode right now.");
      return false;
    }
  };

  const handleEarnAdCoins = () => {
    if (adClaiming) return;
    setAdClaiming(true);
    showToast("Playing sponsor clip...");
    setTimeout(() => {
      setCoins((c) => c + 40);
      setAdClaiming(false);
      showToast("+40 Vibe Coins added!");
    }, 1100);
  };

  const handleClaimDay = (day: number, reward: number) => {
    if (claimedDays.includes(day)) return;
    setClaimedDays((prev) => [...prev, day]);
    setCoins((c) => c + reward);
    showToast(`Day ${day} Streak: +${reward} Vibe Coins!`);
  };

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
      generatedVideoCount?: number;
      generatedAudioCount?: number;
    }
  ) => {
    setCatalog((prev) => [created, ...prev]);
    setSavedIds((prev) => [created.id, ...prev]);
    setActiveSeriesId(created.id);
    setActiveEpisodeNum(1);
    setActiveTab("watch");
    if (report?.mode === "google_genai") {
      showToast(
        `Premiere Live: "${created.title}" (${report.generatedAudioCount ?? 0} Gemini TTS scenes)!`
      );
    } else {
      showToast(`Premiere Live: "${created.title}" ($0 VibeDrama Studio)!`);
    }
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
    <div className="min-h-dvh w-full bg-[#040407] flex justify-center">
      {/* Sleek Mobile-First VibeDrama App Shell */}
      <div className="relative w-full max-w-[460px] min-h-dvh bg-[#07070B] text-white shadow-[0_0_90px_rgba(139,92,246,0.16)] sm:border-x sm:border-white/[0.07] flex flex-col">
        {/* ======================== TAB 1: DISCOVER (ORIGINAL VIBEDRAMA HOME) ======================== */}
        {activeTab === "discover" && (
          <div className="flex-1 pb-24">
            {/* Top Bar */}
            <header className="sticky top-0 z-30 bg-[#07070B]/92 backdrop-blur-lg border-b border-white/[0.05]">
              <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5">
                <VibeLogo />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openInStudio(activeSeries.id, "create", 1)}
                    className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FF3B6B] to-[#8B5CF6] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-[0_0_16px_rgba(255,59,107,0.3)] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[3]" />
                    Create Show
                  </button>

                  <button
                    type="button"
                    aria-label="Search shows"
                    onClick={() => {
                      setSearchOpen((v) => !v);
                      if (searchOpen) setSearchQuery("");
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#12121A] border border-white/10 text-white/90 hover:bg-[#1B1B27] cursor-pointer"
                  >
                    {searchOpen ? (
                      <X className="h-4 w-4" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {searchOpen && (
                <div className="px-4 pb-2.5">
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search dramas, betrayal, campus, cast..."
                    className="w-full rounded-full border border-white/15 bg-[#12121A] px-4 py-2 text-xs text-white placeholder:text-[#9494A8] focus:border-[#FF3B6B] focus:outline-none"
                  />
                </div>
              )}

              {/* Vibe Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-4 pb-3">
                {VIBE_FILTERS.map((flt) => {
                  const active = activeFilter === flt.id;
                  return (
                    <button
                      key={flt.id}
                      type="button"
                      onClick={() => setActiveFilter(flt.id)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? "bg-white text-[#07070B] shadow-sm"
                          : "bg-[#12121A] text-[#9494A8] border border-white/[0.06] hover:text-white"
                      }`}
                    >
                      {flt.label}
                    </button>
                  );
                })}
              </div>
            </header>

            <main className="px-4 pt-3.5 space-y-5">
              {/* Original Featured Premiere Spotlight Card */}
              {spotlightSeries && !searchQuery && activeFilter === "Trending" && (
                <section className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#12121A] shadow-2xl">
                  <div className="relative h-[225px] w-full overflow-hidden">
                    <CinematicArtCanvas
                      variant="scene"
                      posterTheme={spotlightSeries.posterTheme}
                      locationKey="HALLWAY"
                      mood="FLUORESCENT_TENSE"
                      cameraMotion="HANDHELD_PUSH"
                      emotion="TENSE"
                      progress={0.4}
                      timeSec={2.2}
                      speakerSlot={0}
                      duoShot={true}
                      isTalking={false}
                      featuredCharacters={spotlightSeries.characters.slice(0, 2)}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B12] via-[#0B0B12]/45 to-transparent" />
                    <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-md border border-[#FF3B6B]/45 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#FF7A9C]">
                      <Flame className="h-3 w-3 text-[#FF3B6B]" />
                      TONIGHT&apos;S PREMIERE
                    </div>
                    <div className="absolute top-3 right-3 rounded-full bg-black/65 backdrop-blur-md border border-white/15 px-2.5 py-1 font-mono-code text-[10px] font-bold text-white/90">
                      {spotlightSeries.totalEpisodes} EPS
                    </div>

                    <div className="absolute inset-x-4 bottom-3.5 space-y-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#C084FC]">
                          {spotlightSeries.genreLabel}
                        </span>
                        <h2 className="font-serif-drama text-xl font-bold text-white leading-tight mt-0.5">
                          {spotlightSeries.title}
                        </h2>
                        <p className="text-[11px] text-white/75 line-clamp-2 mt-1">
                          {spotlightSeries.tagline}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => openInWatch(spotlightSeries.id, 1)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF3B6B] to-[#8B5CF6] py-2 text-xs font-extrabold text-white shadow cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          Watch EP 1
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openInStudio(spotlightSeries.id, "script", 1)
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
                        >
                          <Clapperboard className="h-3.5 w-3.5 text-[#22D3EE]" />
                          Studio
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Original 2-Column Vertical Drama Grid */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-white">
                    {activeFilter === "Trending"
                      ? "Original Micro-Series"
                      : activeFilter}
                  </h3>
                  <span className="font-mono-code text-[10px] text-[#9494A8]">
                    {filteredCatalog.length} SHOWS · $0 FREE TIER
                  </span>
                </div>

                {filteredCatalog.length === 0 ? (
                  <div className="rounded-2xl border border-white/[0.07] bg-[#12121A] p-8 text-center space-y-2">
                    <p className="text-sm font-semibold text-white/80">
                      No shows matched &ldquo;{searchQuery}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setActiveFilter("Trending");
                      }}
                      className="text-xs font-bold text-[#FF7A9C] cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {filteredCatalog.map((series) => (
                      <div
                        key={series.id}
                        className="group rounded-2xl overflow-hidden border border-white/[0.08] bg-[#12121A] flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => openInWatch(series.id, 1)}
                          className="text-left cursor-pointer focus:outline-none"
                        >
                          <CinematicArtCanvas
                            variant="poster"
                            posterTheme={series.posterTheme}
                            posterUrl={series.posterUrl}
                            title={series.title}
                            totalEpisodes={series.totalEpisodes}
                            badgeTag={series.badgeTag}
                          />
                        </button>
                        <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <h4 className="text-[12.5px] font-bold leading-snug text-white line-clamp-2 group-hover:text-[#FF7A9C] transition-colors">
                              {series.title}
                            </h4>
                            <p className="text-[10.5px] text-[#9494A8] truncate mt-0.5">
                              {series.genreLabel} · {series.characters.length}{" "}
                              Cast
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openInWatch(series.id, 1)}
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-white/10 hover:bg-[#FF3B6B] py-1.5 text-[10.5px] font-bold text-white transition cursor-pointer"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              Watch
                            </button>
                            <button
                              type="button"
                              onClick={() => openInStudio(series.id, "script", 1)}
                              title="Direct in VibeDrama Studio"
                              className="rounded-full bg-[#1B1B27] border border-white/10 px-2.5 py-1.5 text-[10.5px] font-bold text-[#C084FC] hover:border-[#8B5CF6] cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </main>
          </div>
        )}

        {/* ======================== TAB 2: WATCH (FULL-SCREEN 9:16 PLAYER) ======================== */}
        {activeTab === "watch" && activeSeries && (
          <VibeShortsPlayer
            series={activeSeries}
            episodeNumber={activeEpisodeNum}
            isLiked={likedIds.includes(activeSeries.id)}
            isSaved={savedIds.includes(activeSeries.id)}
            coins={coins}
            hasVibePass={hasVibePass}
            unlockedKeys={unlockedKeys}
            voiceEnabled={voiceEnabled}
            onToggleVoice={() => setVoiceEnabled((v) => !v)}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onSelectEpisodeNumber={setActiveEpisodeNum}
            onUnlockEpisode={handleUnlockEpisode}
            onEarnAdCoins={handleEarnAdCoins}
            onOpenVibePass={() => setShowPassModal(true)}
            onOpenInStudio={() =>
              openInStudio(activeSeries.id, "script", activeEpisodeNum)
            }
            onSceneMediaUpdated={handleSceneMediaUpdated}
            onBackDiscover={() => setActiveTab("discover")}
            onNextSeries={handleNextSeries}
            onToast={showToast}
          />
        )}

        {/* ======================== TAB 3: BUILT-IN SHOWRUNNER STUDIO ======================== */}
        {activeTab === "studio" && activeSeries && (
          <VibeStudioPanel
            catalog={catalog}
            activeSeries={activeSeries}
            activeEpisodeNum={activeEpisodeNum}
            initialSubTab={studioSubTab}
            onSelectSeries={setActiveSeriesId}
            onSelectEpisodeNum={setActiveEpisodeNum}
            onWatchEpisode={openInWatch}
            onSceneMediaUpdated={handleSceneMediaUpdated}
            onEpisodeUpdated={handleEpisodeUpdated}
            onRelationshipUpdated={handleRelationshipUpdated}
            onSeriesCreated={handleSeriesCreated}
            onToast={showToast}
          />
        )}

        {/* ======================== TAB 4: LIBRARY ======================== */}
        {activeTab === "library" && (
          <div className="flex-1 px-4 pt-5 pb-24 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="text-xl font-extrabold">Your Library</h1>
                <p className="text-xs text-[#9494A8] mt-0.5">
                  {savedSeries.length} saved shows · Watch or direct any episode
                </p>
              </div>
              <button
                type="button"
                onClick={() => openInStudio(activeSeries.id, "create", 1)}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FF3B6B] to-[#8B5CF6] px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 stroke-[3]" />
                New Show
              </button>
            </div>

            {savedSeries.length === 0 ? (
              <div className="rounded-2xl bg-[#12121A] border border-white/[0.08] p-8 text-center space-y-3">
                <Bookmark className="h-8 w-8 text-[#FF3B6B] mx-auto" />
                <p className="text-sm font-bold">Your Library is empty</p>
                <p className="text-xs text-[#9494A8]">
                  Save shows while watching or create your own original series in Studio.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("discover")}
                  className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Explore Discover
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {savedSeries.map((series) => (
                  <div
                    key={series.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#12121A] p-3 flex items-center gap-3"
                  >
                    <div className="w-16 shrink-0">
                      <CinematicArtCanvas
                        variant="poster"
                        posterTheme={series.posterTheme}
                        posterUrl={series.posterUrl}
                        title={series.title}
                        totalEpisodes={series.totalEpisodes}
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#C084FC]">
                        {series.genreLabel} · {series.totalEpisodes} EPs
                      </div>
                      <h3 className="text-sm font-extrabold text-white truncate">
                        {series.title}
                      </h3>
                      <p className="text-[11px] text-[#9494A8] line-clamp-2">
                        {series.tagline}
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openInWatch(series.id, 1)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FF3B6B] px-3 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                        >
                          <Play className="h-3 w-3 fill-current" /> Watch
                        </button>
                        <button
                          type="button"
                          onClick={() => openInStudio(series.id, "script", 1)}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                        >
                          <Clapperboard className="h-3 w-3 text-[#22D3EE]" />{" "}
                          Studio
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================== TAB 5: VIBEPASS & WALLET ======================== */}
        {activeTab === "pass" && (
          <div className="flex-1 px-4 pt-5 pb-24 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-extrabold">VibePass &amp; Coins</h1>
                <p className="text-xs text-[#9494A8] mt-0.5">
                  Daily streaks, audio settings &amp; $0 Free Tier studio status
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#12121A] border border-[#FF3B6B]/40 px-3 py-1.5 text-xs font-extrabold text-[#FF7A9C]">
                <Coins className="h-4 w-4" /> {coins}
              </div>
            </div>

            {/* VibePass Hero Card */}
            <div className="rounded-3xl bg-gradient-to-br from-[#2B1024] via-[#17122B] to-[#12121A] border border-[#FF3B6B]/40 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-white">
                  <Sparkles className="h-4 w-4 text-[#FF3B6B]" />
                  {hasVibePass ? "VibePass Active" : "Unlock VibePass"}
                </div>
                <p className="text-xs text-white/75 mt-1 leading-relaxed">
                  {hasVibePass
                    ? "All episodes EP 1–35 unlocked ad-free across every VibeDrama show."
                    : "Binge EP 6–35 across all shows ad-free in demo mode."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPassModal(true)}
                className="shrink-0 rounded-full bg-gradient-to-r from-[#FF3B6B] to-[#8B5CF6] px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
              >
                {hasVibePass ? "Manage" : "Activate"}
              </button>
            </div>

            {/* 7-Day Daily Streak */}
            <div className="rounded-2xl bg-[#12121A] border border-white/[0.08] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#FF7A9C] uppercase tracking-wider">
                  7-Day Check-In Coins
                </span>
                <span className="text-[11px] text-[#9494A8]">
                  {claimedDays.length}/7 Claimed
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {DAILY_REWARDS.map((item) => {
                  const claimed = claimedDays.includes(item.day);
                  return (
                    <button
                      key={item.day}
                      type="button"
                      onClick={() => handleClaimDay(item.day, item.coins)}
                      className={`flex flex-col items-center justify-center rounded-xl py-2.5 px-1 border transition cursor-pointer ${
                        claimed
                          ? "border-[#FF3B6B]/40 bg-[#FF3B6B]/15 text-[#FF7A9C]"
                          : "border-white/10 bg-[#0B0B11] text-white/85 hover:border-[#8B5CF6]"
                      }`}
                    >
                      <span className="text-[9px] font-bold opacity-75">
                        D{item.day}
                      </span>
                      <span className="mt-1 text-[11px] font-extrabold">
                        {claimed ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          `+${item.coins}`
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sponsor Bonus */}
            <div className="rounded-2xl bg-[#12121A] border border-white/[0.08] p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/20 text-[#C084FC]">
                  <Tv className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-bold">Watch Teaser Clip</div>
                  <div className="text-xs text-[#9494A8]">
                    Earn +40 Vibe Coins instantly
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={adClaiming}
                onClick={handleEarnAdCoins}
                className="shrink-0 rounded-full bg-white text-[#07070B] px-3.5 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {adClaiming ? "..." : "+40"}
              </button>
            </div>

            {/* Audio & Free Tier Settings */}
            <div className="rounded-2xl bg-[#12121A] border border-white/[0.08] divide-y divide-white/[0.06] text-xs">
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-2.5">
                  {voiceEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#22D3EE]" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#9494A8]" />
                  )}
                  <div>
                    <div className="font-bold text-white">
                      Gemini TTS Voice Acting
                    </div>
                    <div className="text-[11px] text-[#9494A8]">
                      gemini-2.5-flash-preview-tts (Zephyr, Puck, Kore, Fenrir)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className={`rounded-full px-3 py-1 font-bold cursor-pointer ${
                    voiceEnabled
                      ? "bg-[#22D3EE] text-[#05181C]"
                      : "bg-white/10 text-white/70"
                  }`}
                >
                  {voiceEnabled ? "ON" : "OFF"}
                </button>
              </div>
              <div className="p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    VibeDrama Studio Engine
                  </span>
                  <span className="font-mono-code text-[10px] text-[#10B981] font-bold">
                    $0 FREE TIER
                  </span>
                </div>
                <p className="text-[11px] text-[#9494A8]">
                  Multi-layer illustrated 9:16 scenes, multi-speaker Gemini TTS,
                  and per-scene MP4 clip uploads.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ======================== FIXED 5-TAB BOTTOM NAVIGATION BAR ======================== */}
        <nav className="fixed bottom-0 z-30 w-full max-w-[460px] grid grid-cols-5 border-t border-white/[0.08] bg-[#07070B]/95 backdrop-blur-xl pb-1.5 pt-2">
          {(
            [
              { id: "discover", label: "Discover", icon: Compass },
              { id: "watch", label: "Watch", icon: Play },
              { id: "studio", label: "Studio", icon: Clapperboard },
              { id: "library", label: "Library", icon: Bookmark },
              { id: "pass", label: "Pass", icon: Sparkles },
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
                className={`flex flex-col items-center justify-center gap-0.5 py-0.5 transition cursor-pointer ${
                  active
                    ? "text-[#FF3B6B]"
                    : "text-[#9494A8] hover:text-white"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active && item.id === "watch" ? "fill-current" : ""
                  }`}
                />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* VibePass Modal */}
        {showPassModal && (
          <div
            onClick={() => setShowPassModal(false)}
            className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[380px] rounded-3xl bg-[#12121A] border border-[#FF3B6B]/40 p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FF3B6B]/15 px-3 py-1 text-[11px] font-extrabold text-[#FF7A9C]">
                  <Sparkles className="h-3.5 w-3.5" />
                  VIBEDRAMA PASS
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassModal(false)}
                  className="rounded-full bg-white/10 p-1 text-white/70 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white">
                  All-Access Micro-Series Pass
                </h3>
                <p className="text-xs text-[#9494A8] mt-1 leading-relaxed">
                  Unlock Episodes 6–35 across all {catalog.length} VibeDrama
                  originals instantly in demo mode.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !hasVibePass;
                  setHasVibePass(next);
                  setShowPassModal(false);
                  showToast(
                    next
                      ? "VibePass activated (Demo Mode · $0)!"
                      : "Switched back to Vibe Coins mode"
                  );
                }}
                className="w-full rounded-full bg-gradient-to-r from-[#FF3B6B] to-[#8B5CF6] py-3 text-sm font-extrabold text-white cursor-pointer"
              >
                {hasVibePass ? "Disable Demo VibePass" : "Activate Free Demo VibePass"}
              </button>
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-full border border-[#FF3B6B]/45 bg-[#12121A]/95 backdrop-blur-md px-4 py-2 text-xs font-bold text-white shadow-2xl whitespace-nowrap">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
};
