"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Film,
  Loader2,
  Mic,
  Save,
  Trash2,
  Upload,
  Video,
  Volume2,
  X,
} from "lucide-react";
import {
  LOCATION_LABELS,
  type EpisodeDTO,
  type LocationKey,
  type SceneDTO,
  type SeriesDTO,
} from "@/types/studio";

const GEMINI_TTS_VOICES = ["Zephyr", "Puck", "Kore", "Fenrir"] as const;

interface EpisodeEditorSheetProps {
  open: boolean;
  series: SeriesDTO;
  episodeNumber: number;
  onClose: () => void;
  onSceneMediaUpdated: (
    seriesId: string,
    sceneId: string,
    patch: { videoUrl?: string | null; audioUrl?: string | null }
  ) => void;
  onEpisodeUpdated: (seriesId: string, updated: EpisodeDTO) => void;
  onToast: (msg: string) => void;
}

export const EpisodeEditorSheet: React.FC<EpisodeEditorSheetProps> = ({
  open,
  series,
  episodeNumber,
  onClose,
  onSceneMediaUpdated,
  onEpisodeUpdated,
  onToast,
}) => {
  const sourceEpisode = useMemo(
    () =>
      series.episodes.find((e) => e.episodeNumber === episodeNumber) ??
      series.episodes[0] ??
      null,
    [series.episodes, episodeNumber]
  );

  const [draft, setDraft] = useState<EpisodeDTO | null>(sourceEpisode);
  const [uploadingSceneId, setUploadingSceneId] = useState<string | null>(null);
  const [ttsLoadingSceneId, setTtsLoadingSceneId] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const charVoiceMap = useMemo(() => {
    const map = new Map<string, string>();
    series.characters.forEach((c, idx) => {
      map.set(
        c.id,
        c.voiceName || GEMINI_TTS_VOICES[idx % GEMINI_TTS_VOICES.length]
      );
      map.set(
        c.name.toLowerCase(),
        c.voiceName || GEMINI_TTS_VOICES[idx % GEMINI_TTS_VOICES.length]
      );
    });
    return map;
  }, [series.characters]);

  useEffect(() => {
    if (open && sourceEpisode) {
      setDraft(JSON.parse(JSON.stringify(sourceEpisode)) as EpisodeDTO);
      setIsDirty(false);
    }
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, [open, sourceEpisode]);

  if (!open || !draft) return null;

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
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/scenes/${scene.id}/upload-clip`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.videoUrl) {
        throw new Error(data.error || "Upload failed");
      }
      patchLocalScene(scene.id, { videoUrl: data.videoUrl });
      onSceneMediaUpdated(series.id, scene.id, { videoUrl: data.videoUrl });
      onToast(`Uploaded MP4 clip for Scene ${scene.sceneOrder}!`);
    } catch (err) {
      // Safe browser-local fallback if file exceeds serverless payload limit
      const objectUrl = URL.createObjectURL(file);
      patchLocalScene(scene.id, { videoUrl: objectUrl });
      onSceneMediaUpdated(series.id, scene.id, { videoUrl: objectUrl });
      onToast(
        err instanceof Error
          ? `Attached locally (${err.message})`
          : `Attached local MP4 clip to Scene ${scene.sceneOrder}`
      );
    } finally {
      setUploadingSceneId(null);
    }
  };

  const handleRemoveClip = async (scene: SceneDTO) => {
    patchLocalScene(scene.id, { videoUrl: null });
    onSceneMediaUpdated(series.id, scene.id, { videoUrl: null });
    try {
      await fetch(`/api/scenes/${scene.id}/upload-clip`, { method: "DELETE" });
    } catch {
      // non-fatal
    }
    onToast(`Removed MP4 clip from Scene ${scene.sceneOrder}`);
  };

  const handleGenerateSceneTts = async (scene: SceneDTO) => {
    if (scene.lines.length === 0) {
      onToast("Add at least one dialogue line before generating Gemini TTS.");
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
        return {
          speaker,
          voiceName,
          emotion: line.emotion,
          text: line.text,
        };
      });

      const res = await fetch("/api/scenes/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sceneId: scene.id, turns }),
      });
      const data = await res.json();
      if (data.mode === "no_key") {
        onToast("Add GEMINI_API_KEY in .env to enable Free Tier Gemini TTS.");
        return;
      }
      if (!data.audioUrl) {
        onToast(data.error || "Gemini TTS did not return audio.");
        return;
      }
      patchLocalScene(scene.id, { audioUrl: data.audioUrl });
      onSceneMediaUpdated(series.id, scene.id, { audioUrl: data.audioUrl });
      onToast(
        `Gemini 2.5 Flash TTS voice acting ready for Scene ${scene.sceneOrder}!`
      );
    } catch {
      onToast("Could not synthesize Gemini TTS right now.");
    } finally {
      setTtsLoadingSceneId(null);
    }
  };

  const handlePreviewAudio = (audioUrl: string) => {
    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
    }
    previewAudioRef.current.pause();
    previewAudioRef.current.src = audioUrl;
    previewAudioRef.current.play().catch(() => {});
  };

  const handleSaveScript = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/episodes/${draft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save episode");
      onEpisodeUpdated(series.id, data.episode ?? draft);
      setIsDirty(false);
      onToast(`Saved Episode ${draft.episodeNumber} scene edits!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to save edits");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 flex items-end justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-3xl bg-[#161618] border-t border-white/10 p-4 pb-7 flex flex-col max-h-[88dvh]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/[0.08]">
          <div>
            <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#F5C518]">
              EPISODE {draft.episodeNumber} · SCENE EDITOR &amp; MP4 CLIPS
            </span>
            <h2 className="text-base font-extrabold text-white mt-0.5 leading-snug">
              {draft.title}
            </h2>
            <p className="text-[11px] text-[#8E8E93] mt-0.5">
              Upload free external MP4 clips per scene or synthesize Free Tier Gemini TTS audio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Episode Editor"
            className="rounded-full bg-white/10 p-1.5 text-white/75 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Scenes */}
        <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-0.5">
          {draft.scenes.map((scene, sIdx) => {
            const isUploading = uploadingSceneId === scene.id;
            const isTtsLoading = ttsLoadingSceneId === scene.id;
            return (
              <div
                key={scene.id}
                className="rounded-2xl border border-white/10 bg-[#0E0E11] p-3.5 space-y-3"
              >
                {/* Scene Top Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded bg-[#F5C518] px-1.5 py-0.5 font-mono-code text-[10px] font-black text-[#0A0A0A] shrink-0">
                      SC {scene.sceneOrder}
                    </span>
                    <span className="font-mono-code text-[10px] uppercase text-white/80 truncate">
                      {scene.locationTag}
                    </span>
                  </div>
                  <span className="font-mono-code text-[10px] text-[#8E8E93] shrink-0">
                    {scene.durationSeconds}s
                  </span>
                </div>

                {/* Upload MP4 Clip + Gemini TTS Action Buttons */}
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
                      if (file) {
                        handleUploadClip(scene, file);
                      }
                      e.target.value = "";
                    }}
                  />

                  <button
                    id={`btn-upload-mp4-scene-${scene.sceneOrder}`}
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRefs.current[scene.id]?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518] px-3 py-1.5 text-[11px] font-extrabold text-[#0A0A0A] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                  >
                    {isTtsLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F5C518]" />
                    ) : (
                      <Mic className="h-3.5 w-3.5 text-[#F5C518]" />
                    )}
                    {isTtsLoading
                      ? "Voicing..."
                      : scene.audioUrl
                        ? "Re-Voice TTS"
                        : "Gemini TTS Audio"}
                  </button>
                </div>

                {/* Attached Media Status Chips */}
                {(scene.videoUrl || scene.audioUrl) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {scene.videoUrl && (
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 px-2.5 py-1 text-[10px] font-bold text-[#6EE7B7]">
                        <Video className="h-3 w-3" />
                        <span>MP4 Clip Attached</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveClip(scene)}
                          title="Remove MP4 clip"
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
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C518]/35 bg-[#F5C518]/10 px-2.5 py-1 text-[10px] font-bold text-[#FDE68A] cursor-pointer"
                      >
                        <Volume2 className="h-3 w-3" />
                        <span>Gemini TTS Ready · Play</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Location Set Selector (including Bedroom, Hallway, Lockers, etc.) */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-mono-code text-[9px] uppercase text-[#8E8E93] mb-1">
                      Illustrated Backdrop
                    </label>
                    <select
                      value={scene.locationKey}
                      onChange={(e) => {
                        patchLocalScene(scene.id, {
                          locationKey: e.target.value as LocationKey,
                        });
                        setIsDirty(true);
                      }}
                      className="w-full rounded-lg border border-white/10 bg-[#16161A] px-2 py-1.5 text-[11px] text-white"
                    >
                      {(Object.keys(LOCATION_LABELS) as LocationKey[]).map(
                        (lk) => (
                          <option key={lk} value={lk}>
                            {LOCATION_LABELS[lk]}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block font-mono-code text-[9px] uppercase text-[#8E8E93] mb-1">
                      Scene Tag
                    </label>
                    <input
                      value={scene.locationTag}
                      onChange={(e) => {
                        patchLocalScene(scene.id, {
                          locationTag: e.target.value,
                        });
                        setIsDirty(true);
                      }}
                      className="w-full rounded-lg border border-white/10 bg-[#16161A] px-2 py-1.5 font-mono-code text-[10px] text-white"
                    />
                  </div>
                </div>

                {/* Editable Dialogue Lines */}
                <div className="space-y-1.5">
                  {scene.lines.map((line, lIdx) => (
                    <div
                      key={line.id}
                      className="rounded-xl bg-[#16161A] border border-white/[0.06] px-2.5 py-2 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-[#F5C518]">
                          {line.speakerLabel}
                        </span>
                        <span className="font-mono-code text-[9px] text-[#8E8E93]">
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

        {/* Footer Save Bar */}
        <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] text-[#8E8E93]">
            <Film className="h-3.5 w-3.5 text-[#F5C518]" />
            <span>{draft.scenes.length} Scenes · 9:16 Vertical</span>
          </div>
          <div className="flex items-center gap-2">
            {isDirty ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveScript}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-xs font-extrabold text-[#04130D] cursor-pointer disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Script"}
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#F5C518]" />
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
