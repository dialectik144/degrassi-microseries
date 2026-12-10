"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  Bookmark,
  Check,
  Clapperboard,
  Coins,
  Crown,
  Flame,
  Gift,
  Home,
  Play,
  Plus,
  Search,
  Sparkles,
  Tv,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  BLINK_CATEGORIES,
  type BlinkCategory,
  type EpisodeDTO,
  type SeriesDTO,
} from "@/types/studio";
import { CinematicArtCanvas } from "@/components/CinematicArtCanvas";
import { ShortsPlayer } from "./ShortsPlayer";
import { SeriesCreatorSheet } from "./SeriesCreatorSheet";
import { EpisodeEditorSheet } from "./EpisodeEditorSheet";
import { mediaProvider } from "@/services/mediaProvider";

type BottomTab = "shorts" | "home" | "rewards" | "mylist" | "profile";

interface BlinkDramaAppProps {
  initialCatalog: SeriesDTO[];
}

const DAILY_REWARDS = [
  { day: 1, coins: 50 },
  { day: 2, coins: 60 },
  { day: 3, coins: 75 },
  { day: 4, coins: 80 },
  { day: 5, coins: 100 },
  { day: 6, coins: 120 },
  { day: 7, coins: 200 },
];

export const BlinkDramaApp: React.FC<BlinkDramaAppProps> = ({
  initialCatalog,
}) => {
  const [catalog, setCatalog] = useState<SeriesDTO[]>(initialCatalog);
  const [activeTab, setActiveTab] = useState<BottomTab>("home");
  const [activeCategory, setActiveCategory] = useState<BlinkCategory>("Popular");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Active playback state
  const [playingSeriesId, setPlayingSeriesId] = useState<string>(
    initialCatalog[0]?.id ?? ""
  );
  const [playingEpisodeNum, setPlayingEpisodeNum] = useState<number>(1);

  // Consumer engagement state
  const [coins, setCoins] = useState<number>(120);
  const [isVip, setIsVip] = useState<boolean>(false);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    initialCatalog.slice(0, 3).map((s) => s.id)
  );
  const [unlockedKeys, setUnlockedKeys] = useState<string[]>([]);
  const [claimedDays, setClaimedDays] = useState<number[]>([]);
  const [adClaiming, setAdClaiming] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);

  // Modals & Toasts
  const [showCreator, setShowCreator] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [showVipModal, setShowVipModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((s) => {
      const matchesCat =
        activeCategory === "Popular" || s.categories.includes(activeCategory);
      const matchesQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.genreLabel.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [catalog, activeCategory, searchQuery]);

  const savedSeries = useMemo(
    () => catalog.filter((s) => savedIds.includes(s.id)),
    [catalog, savedIds]
  );

  const activePlayingSeries = useMemo(
    () => catalog.find((s) => s.id === playingSeriesId) ?? catalog[0],
    [catalog, playingSeriesId]
  );

  const openSeriesInShorts = (seriesId: string, epNum = 1) => {
    setPlayingSeriesId(seriesId);
    setPlayingEpisodeNum(epNum);
    setActiveTab("shorts");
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
      showToast(exists ? "Removed from My List" : "Saved to My List");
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
    showToast("Watching sponsor teaser...");
    setTimeout(() => {
      setCoins((c) => c + 40);
      setAdClaiming(false);
      showToast("+40 Coins added to your wallet!");
    }, 1200);
  };

  const handleClaimDay = (day: number, reward: number) => {
    if (claimedDays.includes(day)) return;
    setClaimedDays((prev) => [...prev, day]);
    setCoins((c) => c + reward);
    showToast(`Day ${day} Check-in: +${reward} Coins!`);
  };

  const handleSeriesCreated = (
    created: SeriesDTO,
    report?: {
      mode?: string;
      poster?: string;
      generatedVideoCount?: number;
      generatedAudioCount?: number;
    }
  ) => {
    setCatalog((prev) => [created, ...prev]);
    setSavedIds((prev) => [created.id, ...prev]);
    setPlayingSeriesId(created.id);
    setPlayingEpisodeNum(1);
    setActiveTab("shorts");
    if (report?.mode === "google_genai") {
      if ((report.generatedVideoCount ?? 0) > 0) {
        showToast(
          `AI Premiere: "${created.title}" (${report.generatedVideoCount} video clips)!`
        );
      } else {
        showToast(
          `$0 Free Tier Premiere: "${created.title}" (${report.generatedAudioCount ?? 0} Gemini TTS scenes)!`
        );
      }
    } else {
      showToast(`Premiere ready: "${created.title}" ($0 Illustrated Engine)!`);
    }
  };

  const handleSceneMediaUpdated = useCallback(
    (
      seriesId: string,
      sceneId: string,
      patch: { videoUrl?: string | null; audioUrl?: string | null }
    ) => {
      setCatalog((prev) =>
        prev.map((s) => {
          if (s.id !== seriesId) return s;
          return {
            ...s,
            episodes: s.episodes.map((ep) => ({
              ...ep,
              scenes: ep.scenes.map((sc) =>
                sc.id === sceneId ? { ...sc, ...patch } : sc
              ),
            })),
          };
        })
      );
    },
    []
  );

  const handleEpisodeUpdated = useCallback(
    (seriesId: string, updated: EpisodeDTO) => {
      setCatalog((prev) =>
        prev.map((s) => {
          if (s.id !== seriesId) return s;
          return {
            ...s,
            episodes: s.episodes.map((ep) =>
              ep.id === updated.id ? updated : ep
            ),
          };
        })
      );
    },
    []
  );

  const handleNextSeries = () => {
    if (catalog.length <= 1) return;
    const idx = catalog.findIndex((s) => s.id === playingSeriesId);
    const next = catalog[(idx + 1) % catalog.length];
    if (next) {
      setPlayingSeriesId(next.id);
      setPlayingEpisodeNum(1);
    }
  };

  const providerCfg = mediaProvider.getConfig();

  return (
    <div className="min-h-dvh w-full bg-[#050506] flex justify-center">
      {/* Centered Mobile-First App Shell (Edge-to-Edge on Mobile, Sleek Phone Frame on Desktop) */}
      <div className="relative w-full max-w-[430px] min-h-dvh bg-[#0A0A0A] text-white shadow-[0_0_80px_rgba(0,0,0,0.9)] sm:border-x sm:border-white/[0.06] flex flex-col">
        {/* ======================== TAB: SHORTS (FULL-SCREEN 9:16 PLAYER) ======================== */}
        {activeTab === "shorts" && activePlayingSeries && (
          <ShortsPlayer
            series={activePlayingSeries}
            episodeNumber={playingEpisodeNum}
            isLiked={likedIds.includes(activePlayingSeries.id)}
            isSaved={savedIds.includes(activePlayingSeries.id)}
            coins={coins}
            isVip={isVip}
            unlockedKeys={unlockedKeys}
            voiceEnabled={voiceEnabled}
            onToggleVoice={() => setVoiceEnabled((v) => !v)}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onSelectEpisodeNumber={setPlayingEpisodeNum}
            onUnlockEpisode={handleUnlockEpisode}
            onEarnAdCoins={handleEarnAdCoins}
            onOpenVip={() => setShowVipModal(true)}
            onOpenEditor={() => setShowEditor(true)}
            onSceneMediaUpdated={handleSceneMediaUpdated}
            onBackHome={() => setActiveTab("home")}
            onNextSeries={handleNextSeries}
            onToast={showToast}
          />
        )}

        {/* ======================== TAB: HOME (BLINKDRAMA 3-COLUMN CATALOG) ======================== */}
        {activeTab === "home" && (
          <div className="flex-1 pb-24">
            {/* Sticky BlinkDrama Top Header Bar */}
            <header className="sticky top-0 z-30 bg-[#0A0A0A]/95 backdrop-blur-md">
              <div className="flex items-center justify-between px-3.5 pt-3 pb-2.5">
                {/* Left: App Icon + BlinkDrama Wordmark */}
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#F5C518] to-[#D97706] text-[#0A0A0A] shadow-md">
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  </div>
                  <span className="text-[19px] font-extrabold tracking-tight text-white">
                    Blink<span className="text-[#F5C518]">Drama</span>
                  </span>
                </div>

                {/* Right: Pill Premium Member VIP Badge + Circular Search Button */}
                <div className="flex items-center gap-2">
                  <button
                    id="btn-premium-pill"
                    type="button"
                    onClick={() => setShowVipModal(true)}
                    className="relative inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2A2210] to-[#1D180C] border border-[#F5C518]/45 px-3 py-1.5 text-[11px] font-bold text-[#F5C518] cursor-pointer"
                  >
                    <Crown className="h-3.5 w-3.5 fill-current" />
                    <span>{isVip ? "VIP Active" : "Premium Member"}</span>
                    {!isVip && (
                      <span className="ml-0.5 rounded-full bg-[#E11D48] px-1.5 py-0.5 text-[8px] font-black text-white leading-none">
                        -50%
                      </span>
                    )}
                  </button>

                  <button
                    id="btn-search-toggle"
                    type="button"
                    aria-label="Search dramas"
                    onClick={() => {
                      setSearchOpen((v) => !v);
                      if (searchOpen) setSearchQuery("");
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161618] border border-white/10 text-white/90 hover:bg-[#222226] cursor-pointer"
                  >
                    {searchOpen ? (
                      <X className="h-4 w-4" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expandable Instant Search Input */}
              {searchOpen && (
                <div className="px-3.5 pb-2.5">
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search scandals, prom, betrayal, campus..."
                    className="w-full rounded-full border border-white/15 bg-[#161618] px-4 py-2 text-xs text-white placeholder:text-[#8E8E93] focus:border-[#F5C518] focus:outline-none"
                  />
                </div>
              )}

              {/* Category Filter Pills (Horizontal Scroll) */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-3.5 pb-3">
                {BLINK_CATEGORIES.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? "bg-[#F5C518] text-[#0A0A0A] shadow-sm"
                          : "bg-[#161618] text-[#A1A1AA] hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </header>

            {/* Tight 3-Column Vertical 2:3 Drama Poster Grid */}
            <main className="pt-1">
              {filteredCatalog.length === 0 ? (
                <div className="px-6 py-16 text-center space-y-2">
                  <p className="text-sm font-semibold text-white/80">
                    No dramas matched &ldquo;{searchQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory("Popular");
                    }}
                    className="text-xs font-bold text-[#F5C518] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 px-3">
                  {filteredCatalog.map((series) => (
                    <button
                      key={series.id}
                      type="button"
                      onClick={() => openSeriesInShorts(series.id, 1)}
                      className="group text-left flex flex-col cursor-pointer focus:outline-none"
                    >
                      <CinematicArtCanvas
                        variant="poster"
                        posterTheme={series.posterTheme}
                        posterUrl={series.posterUrl}
                        title={series.title}
                        totalEpisodes={series.totalEpisodes}
                        badgeTag={series.badgeTag}
                      />

                      {/* 2 Clean Lines Below Each Poster: Bold 2-line Clamped Title + Muted Genre */}
                      <h3 className="mt-1.5 text-[12px] font-bold leading-[1.28] text-white line-clamp-2 group-hover:text-[#F5C518] transition-colors">
                        {series.title}
                      </h3>
                      <p className="mt-0.5 text-[10.5px] font-medium text-[#8E8E93] truncate">
                        {series.genreLabel}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </main>
          </div>
        )}

        {/* ======================== TAB: REWARDS (DAILY COINS & AD UNLOCKS) ======================== */}
        {activeTab === "rewards" && (
          <div className="flex-1 px-4 pt-5 pb-24 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-extrabold">Rewards Center</h1>
                <p className="text-xs text-[#8E8E93] mt-0.5">
                  Check in daily to unlock Episodes 6–35 for free
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#161618] border border-[#F5C518]/40 px-3 py-1.5 text-xs font-extrabold text-[#F5C518]">
                <Coins className="h-4 w-4" /> {coins}
              </div>
            </div>

            {/* Hero Wallet Banner */}
            <div className="rounded-2xl bg-gradient-to-br from-[#261E0B] via-[#161618] to-[#161618] border border-[#F5C518]/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#F5C518] uppercase tracking-wider">
                  7-Day Check-In Streak
                </span>
                <span className="text-[11px] text-[#8E8E93]">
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
                          ? "border-[#F5C518]/30 bg-[#F5C518]/15 text-[#F5C518]"
                          : item.day === 1 && claimedDays.length === 0
                            ? "border-[#F5C518] bg-[#F5C518] text-[#0A0A0A]"
                            : "border-white/10 bg-[#0D0D0F] text-white/80 hover:border-[#F5C518]/50"
                      }`}
                    >
                      <span className="text-[9px] font-bold opacity-80">
                        D{item.day}
                      </span>
                      <span className="mt-1 text-[11px] font-extrabold">
                        {claimed ? <Check className="h-3.5 w-3.5" /> : `+${item.coins}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bonus Coin Tasks */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                Instant Coin Tasks
              </h2>

              <div className="rounded-2xl bg-[#161618] border border-white/[0.07] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5C518]/15 text-[#F5C518]">
                    <Tv className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-sm font-bold">Watch Sponsored Teaser</div>
                    <div className="text-xs text-[#8E8E93]">
                      Earn +40 Coins · Unlocks 1 full episode
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={adClaiming}
                  onClick={handleEarnAdCoins}
                  className="shrink-0 rounded-full bg-[#F5C518] px-3.5 py-2 text-xs font-extrabold text-[#0A0A0A] cursor-pointer disabled:opacity-50"
                >
                  {adClaiming ? "..." : "+40"}
                </button>
              </div>

              <div className="rounded-2xl bg-[#161618] border border-white/[0.07] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E11D48]/15 text-[#FB7185]">
                    <Flame className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-sm font-bold">Generate an Original Drama</div>
                    <div className="text-xs text-[#8E8E93]">
                      Create a new Degrassi-DNA series in My List
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCoins((c) => c + 25);
                    setShowCreator(true);
                  }}
                  className="shrink-0 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 px-3.5 py-2 text-xs font-bold text-[#F5C518] cursor-pointer"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================== TAB: MY LIST (+ GENERATE NEW SERIES) ======================== */}
        {activeTab === "mylist" && (
          <div className="flex-1 px-3 pt-5 pb-24 space-y-5">
            <div className="flex items-center justify-between px-1">
              <div>
                <h1 className="text-xl font-extrabold">My List</h1>
                <p className="text-xs text-[#8E8E93] mt-0.5">
                  {savedSeries.length} saved dramas · Tap any poster to resume
                </p>
              </div>
              <button
                id="btn-mylist-generate"
                type="button"
                onClick={() => setShowCreator(true)}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-full bg-[#F5C518] px-3 py-2 text-[11px] font-extrabold text-[#0A0A0A] hover:bg-[#EAB308] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 stroke-[3]" />
                Generate Series
              </button>
            </div>

            {savedSeries.length === 0 ? (
              <div className="rounded-2xl bg-[#161618] border border-white/[0.07] p-8 text-center space-y-3 mx-1">
                <Bookmark className="h-8 w-8 text-[#F5C518] mx-auto" />
                <p className="text-sm font-bold">Your watchlist is empty</p>
                <p className="text-xs text-[#8E8E93]">
                  Save any series while watching Shorts or generate your own original micro-drama.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("home")}
                  className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Browse Home Catalog
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5">
                {savedSeries.map((series) => (
                  <button
                    key={series.id}
                    type="button"
                    onClick={() => openSeriesInShorts(series.id, 1)}
                    className="group text-left flex flex-col cursor-pointer"
                  >
                    <CinematicArtCanvas
                      variant="poster"
                      posterTheme={series.posterTheme}
                      posterUrl={series.posterUrl}
                      title={series.title}
                      totalEpisodes={series.totalEpisodes}
                      badgeTag={series.badgeTag}
                    />
                    <h3 className="mt-1.5 text-[12px] font-bold leading-[1.28] text-white line-clamp-2">
                      {series.title}
                    </h3>
                    <p className="mt-0.5 text-[10.5px] font-medium text-[#8E8E93] truncate">
                      {series.genreLabel}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================== TAB: PROFILE (WALLET & VIP) ======================== */}
        {activeTab === "profile" && (
          <div className="flex-1 px-4 pt-5 pb-24 space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#F5C518] to-[#B45309] text-[#0A0A0A] font-black text-lg">
                BD
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-extrabold">Showrunner Guest</h1>
                  {isVip && (
                    <span className="rounded-full bg-[#F5C518] px-2 py-0.5 text-[10px] font-black text-[#0A0A0A]">
                      VIP
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#8E8E93]">
                  {catalog.length} Series in Catalog · {unlockedKeys.length} Unlocked Bonus EPs
                </p>
              </div>
            </div>

            {/* VIP Premium Member Card */}
            <div className="rounded-2xl bg-gradient-to-r from-[#2B220B] via-[#1C170A] to-[#161618] border border-[#F5C518]/45 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#F5C518]">
                  <Crown className="h-4 w-4 fill-current" />
                  {isVip ? "Premium Member Active" : "Upgrade to Premium Member"}
                </div>
                <p className="text-xs text-white/75 mt-1">
                  {isVip
                    ? "All episodes EP 1–35 unlocked ad-free across every drama."
                    : "Unlock every locked episode (EP 6+) instantly across all 9+ series."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowVipModal(true)}
                className="shrink-0 rounded-full bg-[#F5C518] px-3.5 py-2 text-xs font-extrabold text-[#0A0A0A] cursor-pointer"
              >
                {isVip ? "Manage" : "Unlock VIP"}
              </button>
            </div>

            {/* Coin Wallet Summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#161618] border border-white/[0.07] p-4">
                <div className="text-[11px] font-semibold text-[#8E8E93]">
                  Coin Wallet
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-[#F5C518]">
                  <Coins className="h-5 w-5" /> {coins}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("rewards")}
                  className="mt-2 text-[11px] font-bold text-white/80 underline cursor-pointer"
                >
                  Earn Free Coins →
                </button>
              </div>

              <div className="rounded-2xl bg-[#161618] border border-white/[0.07] p-4">
                <div className="text-[11px] font-semibold text-[#8E8E93]">
                  Saved Dramas
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-white">
                  <Bookmark className="h-5 w-5 text-[#F5C518]" /> {savedIds.length}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("mylist")}
                  className="mt-2 text-[11px] font-bold text-white/80 underline cursor-pointer"
                >
                  Open My List →
                </button>
              </div>
            </div>

            {/* Playback & Engine Settings */}
            <div className="rounded-2xl bg-[#161618] border border-white/[0.07] divide-y divide-white/[0.06] text-xs">
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-2.5">
                  {voiceEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#F5C518]" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#8E8E93]" />
                  )}
                  <div>
                    <div className="font-bold text-white">Gemini TTS Voice Acting</div>
                    <div className="text-[11px] text-[#8E8E93]">
                      Gemini 2.5 Flash TTS (Zephyr, Puck, Kore, Fenrir)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className={`rounded-full px-3 py-1 font-bold cursor-pointer ${
                    voiceEnabled
                      ? "bg-[#F5C518] text-[#0A0A0A]"
                      : "bg-white/10 text-white/70"
                  }`}
                >
                  {voiceEnabled ? "ON" : "OFF"}
                </button>
              </div>

              <div className="p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#F5C518]" />
                    Free Tier AI Engine
                  </span>
                  <span className="font-mono-code text-[10px] text-[#10B981] font-bold">
                    $0 FREE TIER
                  </span>
                </div>
                <p className="text-[11px] text-[#8E8E93]">
                  Illustrated 9:16 Scenes + Gemini 2.5 Flash TTS + Custom MP4 Clip Uploads ({providerCfg.imageEngine}).
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ======================== FIXED 5-TAB BOTTOM NAVIGATION BAR ======================== */}
        <nav className="fixed bottom-0 z-30 w-full max-w-[430px] grid grid-cols-5 border-t border-white/[0.09] bg-[#0A0A0A]/95 backdrop-blur-lg pb-1 pt-1.5">
          {(
            [
              { id: "shorts", label: "Shorts", icon: Clapperboard },
              { id: "home", label: "Home", icon: Home },
              { id: "rewards", label: "Rewards", icon: Gift },
              { id: "mylist", label: "My List", icon: Bookmark },
              { id: "profile", label: "Profile", icon: User },
            ] as Array<{
              id: BottomTab;
              label: string;
              icon: React.ComponentType<{ className?: string }>;
            }>
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`tab-${item.id}`}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 transition cursor-pointer ${
                  active ? "text-[#F5C518]" : "text-[#8E8E93] hover:text-white"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Generate New Series Bottom Sheet */}
        <SeriesCreatorSheet
          open={showCreator}
          onClose={() => setShowCreator(false)}
          onCreated={handleSeriesCreated}
        />

        {/* Episode Scene Editor & Upload MP4 Clip Sheet */}
        {activePlayingSeries && (
          <EpisodeEditorSheet
            open={showEditor}
            series={activePlayingSeries}
            episodeNumber={playingEpisodeNum}
            onClose={() => setShowEditor(false)}
            onSceneMediaUpdated={handleSceneMediaUpdated}
            onEpisodeUpdated={handleEpisodeUpdated}
            onToast={showToast}
          />
        )}

        {/* Premium Member VIP Modal */}
        {showVipModal && (
          <div
            onClick={() => setShowVipModal(false)}
            className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[380px] rounded-3xl bg-[#161618] border border-[#F5C518]/40 p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518]/15 px-3 py-1 text-[11px] font-extrabold text-[#F5C518]">
                  <Crown className="h-3.5 w-3.5 fill-current" />
                  BLINKDRAMA PREMIUM VIP
                </div>
                <button
                  type="button"
                  onClick={() => setShowVipModal(false)}
                  className="rounded-full bg-white/10 p-1 text-white/70 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white">
                  Binge Every Episode Ad-Free
                </h3>
                <p className="text-xs text-[#8E8E93] mt-1 leading-relaxed">
                  Unlock Episodes 6–35 across all {catalog.length} original series instantly, with zero coin prompts and unlimited series generation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !isVip;
                  setIsVip(next);
                  setShowVipModal(false);
                  showToast(
                    next
                      ? "Premium Member VIP activated (Demo Mode · $0)!"
                      : "Switched back to Free Coin Wallet mode"
                  );
                }}
                className="w-full rounded-full bg-[#F5C518] py-3 text-sm font-extrabold text-[#0A0A0A] hover:bg-[#EAB308] cursor-pointer"
              >
                {isVip
                  ? "Disable Demo VIP Mode"
                  : "Activate Free Demo VIP Pass (-50% Badge)"}
              </button>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-full border border-[#F5C518]/40 bg-[#161618]/95 backdrop-blur-md px-4 py-2 text-xs font-bold text-white shadow-2xl whitespace-nowrap">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
};
