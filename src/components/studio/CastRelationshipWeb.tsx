"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  EyeOff,
  GitBranch,
  Plus,
  Save,
  Trash2,
  UserPlus,
  Volume2,
} from "lucide-react";
import {
  RELATIONSHIP_STATUS_META,
  type AvatarConfig,
  type CharacterDTO,
  type RelationshipDTO,
  type RelationshipStatus,
  type SeriesDTO,
} from "@/types/studio";
import { CharacterPortraitSVG } from "@/remotion/CharacterPortraitSVG";
import { AVATAR_PRESET_PALETTES } from "@/services/narrative/generator";
import { getMediaServices } from "@/services/media";

interface CastRelationshipWebProps {
  series: SeriesDTO;
  onSeriesUpdated: () => Promise<void>;
  onToast: (msg: string) => void;
}

const ALL_REL_STATUSES: RelationshipStatus[] = [
  "DATING",
  "EXES",
  "FEUDING",
  "ALLIES",
  "SECRET_CRUSH",
  "FAMILY",
  "BLACKMAIL",
  "COMPLICATED",
];

export const CastRelationshipWeb: React.FC<CastRelationshipWebProps> = ({
  series,
  onSeriesUpdated,
  onToast,
}) => {
  const [selectedCharId, setSelectedCharId] = useState<string>(
    series.characters[0]?.id ?? ""
  );
  const [selectedRelId, setSelectedRelId] = useState<string>(
    series.relationships[0]?.id ?? ""
  );
  const [editingChar, setEditingChar] = useState<CharacterDTO | null>(null);
  const [editingRel, setEditingRel] = useState<RelationshipDTO | null>(null);
  const [showAddRel, setShowAddRel] = useState(false);
  const [newRelFrom, setNewRelFrom] = useState(series.characters[0]?.id ?? "");
  const [newRelTo, setNewRelTo] = useState(series.characters[1]?.id ?? "");
  const [newRelStatus, setNewRelStatus] =
    useState<RelationshipStatus>("COMPLICATED");
  const [saving, setSaving] = useState(false);

  const selectedChar = useMemo(
    () =>
      editingChar ??
      series.characters.find((c) => c.id === selectedCharId) ??
      series.characters[0] ??
      null,
    [editingChar, series.characters, selectedCharId]
  );

  const selectedRel = useMemo(
    () =>
      editingRel ??
      series.relationships.find((r) => r.id === selectedRelId) ??
      series.relationships[0] ??
      null,
    [editingRel, series.relationships, selectedRelId]
  );

  // Radial SVG coordinates for characters on the Relationship Web
  const nodePositions = useMemo(() => {
    const cx = 260;
    const cy = 195;
    const radius = 132;
    const map = new Map<string, { x: number; y: number }>();
    const count = Math.max(1, series.characters.length);
    series.characters.forEach((c, idx) => {
      const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
      map.set(c.id, {
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      });
    });
    return map;
  }, [series.characters]);

  // All serialized consequence logs across episodes
  const allConsequences = useMemo(() => {
    return series.episodes.flatMap((ep) =>
      ep.consequences.map((c) => ({
        ...c,
        episodeNumber: ep.episodeNumber,
        episodeTitle: ep.title,
      }))
    );
  }, [series.episodes]);

  const startEditChar = (char: CharacterDTO) => {
    setSelectedCharId(char.id);
    setEditingChar({
      ...char,
      avatarConfig: { ...char.avatarConfig },
    });
  };

  const handleSaveChar = async () => {
    if (!editingChar) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/characters/${editingChar.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingChar),
      });
      if (!res.ok) throw new Error("Failed to save character");
      await onSeriesUpdated();
      setEditingChar(null);
      onToast(`Saved ${editingChar.name} to Cast Bible`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddCharacter = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/series/${series.id}/characters`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `Transfer #${series.characters.length + 1}`,
          gradeOrRole: "Grade 11 · Mid-Semester Transfer",
          socialCircle: "Newcomer / Outsiders",
        }),
      });
      if (!res.ok) throw new Error("Failed to add character");
      const data = await res.json();
      await onSeriesUpdated();
      setSelectedCharId(data.character.id);
      setEditingChar(data.character);
      onToast("Added new ensemble cast member");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteChar = async (id: string, name: string) => {
    if (series.characters.length <= 2) {
      onToast("A series needs at least 2 cast members.");
      return;
    }
    if (!window.confirm(`Remove ${name} from the cast bible?`)) return;
    const res = await fetch(`/api/characters/${id}`, { method: "DELETE" });
    if (res.ok) {
      setEditingChar(null);
      await onSeriesUpdated();
      onToast(`Removed ${name}`);
    }
  };

  const handleSaveRel = async () => {
    if (!editingRel) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/relationships/${editingRel.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editingRel.status,
          trustScore: editingRel.trustScore,
          tensionLevel: editingRel.tensionLevel,
          secretHolder: editingRel.secretHolder,
          historyNote: editingRel.historyNote,
        }),
      });
      if (!res.ok) throw new Error("Failed to update relationship");
      await onSeriesUpdated();
      setEditingRel(null);
      onToast("Updated relationship tension & trust score");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRelFrom || !newRelTo || newRelFrom === newRelTo) {
      onToast("Choose two different characters.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/series/${series.id}/relationships`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromCharId: newRelFrom,
          toCharId: newRelTo,
          status: newRelStatus,
          trustScore: newRelStatus === "FEUDING" ? -40 : 15,
          tensionLevel: 65,
          historyNote: "Newly tracked tension in the writers' room.",
        }),
      });
      if (!res.ok) throw new Error("Failed to link characters");
      const data = await res.json();
      await onSeriesUpdated();
      setSelectedRelId(data.relationship.id);
      setShowAddRel(false);
      onToast("Added relationship edge to Tension Web");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRel = async (id: string) => {
    const res = await fetch(`/api/relationships/${id}`, { method: "DELETE" });
    if (res.ok) {
      setEditingRel(null);
      await onSeriesUpdated();
      onToast("Removed relationship edge");
    }
  };

  const updateAvatar = (patch: Partial<AvatarConfig>) => {
    if (!editingChar) return;
    setEditingChar({
      ...editingChar,
      avatarConfig: { ...editingChar.avatarConfig, ...patch },
    });
  };

  const auditionVoice = (char: CharacterDTO) => {
    getMediaServices().voice.speakLine({
      lineId: `audition-${char.id}`,
      speakerLabel: char.name,
      text: `I'm ${char.name}. Don't pretend you didn't see what happened after fourth period.`,
      emotion: "TENSE",
      pitch: char.voicePitch,
      rate: char.voiceRate,
    });
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#2E2C28] pb-5">
        <div>
          <p className="font-mono-script text-[11px] uppercase tracking-[0.22em] text-[#3BA56D]">
            ENSEMBLE CAST BIBLE &amp; SERIALIZED TENSION WEB
          </p>
          <h1 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F1EA]">
            {series.title} — Cast &amp; Secrets
          </h1>
          <p className="mt-1 text-sm text-[#A5A096]">
            Every trust shift and secret persists across episodes. Click any node or tension edge to inspect or rewrite it.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowAddRel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#383530] bg-[#22211E] px-3.5 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#2D2B27] cursor-pointer"
          >
            <GitBranch className="h-3.5 w-3.5 text-[#E5A93B]" />
            Link Tension Edge
          </button>
          <button
            id="btn-add-character"
            type="button"
            disabled={saving}
            onClick={handleAddCharacter}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E03E2D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C93323] cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add Cast Member
          </button>
        </div>
      </div>

      {/* Add Relationship Quick Drawer */}
      {showAddRel && (
        <form
          onSubmit={handleCreateRel}
          className="studio-card-elevated rounded-xl p-4 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[140px]">
            <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
              Character A
            </label>
            <select
              value={newRelFrom}
              onChange={(e) => setNewRelFrom(e.target.value)}
              className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
            >
              {series.characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
              Character B
            </label>
            <select
              value={newRelTo}
              onChange={(e) => setNewRelTo(e.target.value)}
              className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
            >
              {series.characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
              Status
            </label>
            <select
              value={newRelStatus}
              onChange={(e) =>
                setNewRelStatus(e.target.value as RelationshipStatus)
              }
              className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
            >
              {ALL_REL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {RELATIONSHIP_STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F1EA] px-4 py-2 text-xs font-bold text-[#111110] hover:bg-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Save Edge
          </button>
        </form>
      )}

      {/* Visual Relationship Web + Active Edge Inspector */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Interactive SVG Network Graph */}
        <div className="lg:col-span-7 studio-card rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-base font-bold text-[#F4F1EA]">
              Visual Relationship &amp; Tension Web
            </h2>
            <div className="flex flex-wrap gap-2 font-mono-script text-[10px]">
              {(["DATING", "ALLIES", "COMPLICATED", "FEUDING", "BLACKMAIL"] as RelationshipStatus[]).map(
                (st) => (
                  <span
                    key={st}
                    className="inline-flex items-center gap-1 text-[#A5A096]"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: RELATIONSHIP_STATUS_META[st].color }}
                    />
                    {RELATIONSHIP_STATUS_META[st].label}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="relative rounded-lg border border-[#282622] bg-[#131211] overflow-hidden">
            <svg
              viewBox="0 0 520 390"
              className="w-full h-auto max-h-[380px] select-none"
            >
              {/* Relationship Edges */}
              {series.relationships.map((rel, relIdx) => {
                const p1 = nodePositions.get(rel.fromCharId);
                const p2 = nodePositions.get(rel.toCharId);
                if (!p1 || !p2) return null;
                const meta =
                  RELATIONSHIP_STATUS_META[rel.status] ??
                  RELATIONSHIP_STATUS_META.COMPLICATED;
                const isSelected = selectedRel?.id === rel.id;
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const len = Math.hypot(dx, dy) || 1;
                // Spread labels slightly along long interior chords so crossing badges never collide
                const t = len > 200 ? (relIdx % 2 === 0 ? 0.36 : 0.64) : 0.5;
                const normalOffset = len > 200 ? (relIdx % 2 === 0 ? -12 : 12) : 0;
                const nx = -dy / len;
                const ny = dx / len;
                const mx = p1.x + dx * t + nx * normalOffset;
                const my = p1.y + dy * t + ny * normalOffset;

                return (
                  <g
                    key={rel.id}
                    onClick={() => {
                      setSelectedRelId(rel.id);
                      setEditingRel(null);
                    }}
                    className="cursor-pointer"
                  >
                    {/* Wider invisible hit target */}
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="transparent"
                      strokeWidth="16"
                    />
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={meta.color}
                      strokeWidth={isSelected ? 4 : 2.2}
                      strokeDasharray={
                        rel.status === "BLACKMAIL" || rel.status === "SECRET_CRUSH"
                          ? "6 4"
                          : undefined
                      }
                      opacity={isSelected ? 1 : 0.72}
                    />
                    {/* Midpoint Trust Pill */}
                    <rect
                      x={mx - 32}
                      y={my - 11}
                      width="64"
                      height="22"
                      rx="11"
                      fill={isSelected ? meta.color : "#1B1A18"}
                      stroke={meta.color}
                      strokeWidth="1.4"
                    />
                    <text
                      x={mx}
                      y={my + 4}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="monospace"
                      fill={isSelected ? "#111110" : "#F4F1EA"}
                    >
                      {rel.trustScore >= 0 ? `+${rel.trustScore}` : rel.trustScore}
                      {rel.secretHolder ? " !" : ""}
                    </text>
                  </g>
                );
              })}

              {/* Character Nodes */}
              {series.characters.map((char) => {
                const pos = nodePositions.get(char.id);
                if (!pos) return null;
                const isSelected = selectedChar?.id === char.id;
                return (
                  <g
                    key={char.id}
                    onClick={() => {
                      setSelectedCharId(char.id);
                      setEditingChar(null);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={isSelected ? 34 : 29}
                      fill="#1B1A18"
                      stroke={
                        isSelected ? "#F4F1EA" : char.avatarConfig.accentColor
                      }
                      strokeWidth={isSelected ? 3.5 : 2.5}
                    />
                    <circle
                      cx={pos.x}
                      cy={pos.y - 4}
                      r="13"
                      fill={char.avatarConfig.skinTone}
                    />
                    <path
                      d={`M ${pos.x - 14} ${pos.y - 7} A 14 14 0 0 1 ${pos.x + 14} ${pos.y - 7}`}
                      fill={char.avatarConfig.hairColor}
                    />
                    <path
                      d={`M ${pos.x - 16} ${pos.y + 18} A 18 14 0 0 1 ${pos.x + 16} ${pos.y + 18}`}
                      fill={char.avatarConfig.outfitColor}
                    />
                    {/* Name Label */}
                    <rect
                      x={pos.x - 42}
                      y={pos.y + 28}
                      width="84"
                      height="20"
                      rx="5"
                      fill="#111110"
                      stroke="#2E2C28"
                      strokeWidth="1"
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 41}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#F4F1EA"
                      fontFamily="monospace"
                    >
                      {char.name.split(" ")[0].toUpperCase()}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Relationship Edge Inspector / Editor */}
        <div className="lg:col-span-5 studio-card rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          {selectedRel ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-[#2D2B27] pb-3">
                <div>
                  <span className="font-mono-script text-[10px] uppercase tracking-wider text-[#9E9A90]">
                    ACTIVE TENSION EDGE
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
                    {selectedRel.fromCharName} ↔ {selectedRel.toCharName}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  {!editingRel ? (
                    <button
                      type="button"
                      onClick={() => setEditingRel({ ...selectedRel })}
                      className="rounded-md border border-[#383530] bg-[#22211E] px-2.5 py-1 text-xs font-medium text-[#F4F1EA] hover:bg-[#2F2D29] cursor-pointer"
                    >
                      Edit
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveRel}
                      className="inline-flex items-center gap-1 rounded-md bg-[#3BA56D] px-2.5 py-1 text-xs font-bold text-[#0F1813] cursor-pointer"
                    >
                      <Save className="h-3 w-3" /> Save
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteRel(selectedRel.id)}
                    className="rounded-md p-1.5 text-[#706C64] hover:text-[#E03E2D] cursor-pointer"
                    title="Delete relationship"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Status + Trust & Tension Controls */}
              {editingRel ? (
                <div className="space-y-3">
                  <div>
                    <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                      Relationship Status
                    </label>
                    <select
                      value={editingRel.status}
                      onChange={(e) =>
                        setEditingRel({
                          ...editingRel,
                          status: e.target.value as RelationshipStatus,
                        })
                      }
                      className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
                    >
                      {ALL_REL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {RELATIONSHIP_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                        Trust Score ({editingRel.trustScore})
                      </label>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        value={editingRel.trustScore}
                        onChange={(e) =>
                          setEditingRel({
                            ...editingRel,
                            trustScore: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#E03E2D]"
                      />
                    </div>
                    <div>
                      <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                        Tension ({editingRel.tensionLevel}%)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={editingRel.tensionLevel}
                        onChange={(e) =>
                          setEditingRel({
                            ...editingRel,
                            tensionLevel: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#E5A93B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                      Hidden Secret / Leverage
                    </label>
                    <input
                      type="text"
                      value={editingRel.secretHolder ?? ""}
                      onChange={(e) =>
                        setEditingRel({
                          ...editingRel,
                          secretHolder: e.target.value || null,
                        })
                      }
                      placeholder="Who is hiding what from whom?"
                      className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                  </div>

                  <div>
                    <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                      History &amp; Baggage
                    </label>
                    <textarea
                      rows={3}
                      value={editingRel.historyNote}
                      onChange={(e) =>
                        setEditingRel({
                          ...editingRel,
                          historyNote: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded px-2.5 py-1 font-mono-script text-xs font-bold"
                      style={{
                        backgroundColor:
                          RELATIONSHIP_STATUS_META[selectedRel.status].bg,
                        color:
                          RELATIONSHIP_STATUS_META[selectedRel.status].color,
                      }}
                    >
                      {RELATIONSHIP_STATUS_META[selectedRel.status].label.toUpperCase()}
                    </span>
                    <span className="font-mono-script text-xs text-[#A5A096]">
                      Trust:{" "}
                      <strong
                        className={
                          selectedRel.trustScore >= 0
                            ? "text-[#3BA56D]"
                            : "text-[#E03E2D]"
                        }
                      >
                        {selectedRel.trustScore >= 0
                          ? `+${selectedRel.trustScore}`
                          : selectedRel.trustScore}
                      </strong>
                    </span>
                    <span className="font-mono-script text-xs text-[#A5A096]">
                      Tension:{" "}
                      <strong className="text-[#E5A93B]">
                        {selectedRel.tensionLevel}%
                      </strong>
                    </span>
                  </div>

                  {/* Trust Meter Bar (-100 to +100) */}
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono-script text-[10px] text-[#7D7870]">
                      <span>HOSTILE (-100)</span>
                      <span>NEUTRAL</span>
                      <span>LOYAL (+100)</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#272522] overflow-hidden relative">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${((selectedRel.trustScore + 100) / 200) * 100}%`,
                          backgroundColor:
                            selectedRel.trustScore >= 0 ? "#3BA56D" : "#E03E2D",
                        }}
                      />
                    </div>
                  </div>

                  {selectedRel.secretHolder && (
                    <div className="rounded-lg border border-[#E03E2D]/35 bg-[#E03E2D]/10 p-3">
                      <div className="flex items-center gap-1.5 font-mono-script text-[10px] font-bold uppercase text-[#FF887A]">
                        <EyeOff className="h-3.5 w-3.5" />
                        HIDDEN SECRET / LEVERAGE
                      </div>
                      <p className="mt-1 text-xs text-[#F4F1EA]">
                        {selectedRel.secretHolder}
                      </p>
                    </div>
                  )}

                  <p className="text-xs leading-relaxed text-[#B9B4A9]">
                    {selectedRel.historyNote}
                  </p>
                </div>
              )}

              {/* Quick Edge Selector Pills */}
              <div className="border-t border-[#2A2824] pt-3">
                <span className="block font-mono-script text-[10px] uppercase text-[#7D7870] mb-2">
                  ALL TRACKED EDGES ({series.relationships.length})
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {series.relationships.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setSelectedRelId(r.id);
                        setEditingRel(null);
                      }}
                      className={`rounded px-2 py-1 font-mono-script text-[10px] border transition cursor-pointer ${
                        selectedRel.id === r.id
                          ? "border-[#F4F1EA] bg-[#2B2925] text-[#F4F1EA]"
                          : "border-[#2D2B27] bg-[#141312] text-[#9E9A90] hover:text-[#F4F1EA]"
                      }`}
                    >
                      {r.fromCharName?.split(" ")[0]} ↔{" "}
                      {r.toCharName?.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#9E9A90]">
              No relationships linked yet. Click &ldquo;Link Tension Edge&rdquo; above.
            </p>
          )}
        </div>
      </div>

      {/* Serialized Consequence Timeline */}
      {allConsequences.length > 0 && (
        <section className="studio-card rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#E5A93B]" />
            <h2 className="font-display text-base font-bold text-[#F4F1EA]">
              Serialized Consequence Ledger (Nothing Resets)
            </h2>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {allConsequences.map((log) => (
              <div
                key={log.id}
                className="rounded-lg border border-[#2C2A26] bg-[#141312] p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between font-mono-script text-[10px]">
                  <span className="text-[#E5A93B] font-semibold">
                    EP {log.episodeNumber} → EP {log.carriedIntoEpisode}
                  </span>
                  <span
                    className={`font-bold ${
                      log.trustDelta >= 0 ? "text-[#3BA56D]" : "text-[#E03E2D]"
                    }`}
                  >
                    TRUST {log.trustDelta >= 0 ? `+${log.trustDelta}` : log.trustDelta}
                  </span>
                </div>
                <div className="font-semibold text-[#F4F1EA]">
                  {log.fromCharName} → {log.toCharName}
                </div>
                <div className="font-mono-script text-[10px] text-[#9E9A90]">
                  {log.previousStatus} →{" "}
                  <span className="text-[#F4F1EA]">{log.newStatus}</span>
                </div>
                <p className="text-[#B3AEA3] leading-snug">{log.summary}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ensemble Cast Bible Roster + Live Procedural Portrait Customizer */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-2.5">
          <h2 className="font-display text-base font-bold text-[#F4F1EA]">
            Ensemble Cast Roster ({series.characters.length})
          </h2>
          {series.characters.map((char) => {
            const active = selectedChar?.id === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => {
                  setSelectedCharId(char.id);
                  setEditingChar(null);
                }}
                className={`w-full flex items-center gap-3.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                  active
                    ? "border-[#E03E2D] bg-[#211F1D]"
                    : "border-[#2D2B27] bg-[#181715] hover:border-[#44403A]"
                }`}
              >
                <div className="shrink-0 rounded-lg bg-[#121110] border border-[#2D2B27] overflow-hidden">
                  <CharacterPortraitSVG
                    config={char.avatarConfig}
                    emotion="TENSE"
                    size={58}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#F4F1EA] truncate">
                      {char.name}
                    </span>
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: char.avatarConfig.accentColor }}
                    />
                  </div>
                  <p className="font-mono-script text-[11px] text-[#E5A93B] truncate">
                    {char.gradeOrRole}
                  </p>
                  <p className="mt-0.5 text-xs text-[#9E9A90] line-clamp-1">
                    {char.flaw}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Character Bible Inspector & Procedural Portrait Customizer */}
        <div className="lg:col-span-7 studio-card rounded-xl p-5">
          {selectedChar ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#2D2B27] pb-4">
                <div className="flex items-center gap-4">
                  <div className="rounded-xl border border-[#34312C] bg-[#131211] p-1">
                    <CharacterPortraitSVG
                      config={selectedChar.avatarConfig}
                      emotion="TENSE"
                      size={92}
                      highlightRim
                    />
                  </div>
                  <div>
                    <span className="font-mono-script text-[10px] uppercase tracking-wider text-[#9E9A90]">
                      {selectedChar.socialCircle}
                    </span>
                    <h3 className="font-display text-xl font-bold text-[#F4F1EA]">
                      {selectedChar.name}
                    </h3>
                    <p className="font-mono-script text-xs text-[#E5A93B]">
                      {selectedChar.gradeOrRole}
                    </p>
                    <button
                      type="button"
                      onClick={() => auditionVoice(selectedChar)}
                      className="mt-1.5 inline-flex items-center gap-1 font-mono-script text-[11px] text-[#3BA56D] hover:underline cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Audition Web Speech Voice (Pitch {selectedChar.voicePitch.toFixed(2)})
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {editingChar ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditingChar(null)}
                        className="rounded-lg border border-[#383530] px-3 py-1.5 text-xs text-[#A5A096] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveChar}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#3BA56D] px-3.5 py-1.5 text-xs font-bold text-[#0D1712] cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" /> Save Profile
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => startEditChar(selectedChar)}
                        className="rounded-lg bg-[#F4F1EA] px-3.5 py-1.5 text-xs font-bold text-[#111110] hover:bg-white cursor-pointer"
                      >
                        Edit Bio &amp; Avatar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteChar(selectedChar.id, selectedChar.name)
                        }
                        className="rounded-lg border border-[#34312C] p-1.5 text-[#7D7870] hover:text-[#E03E2D] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {editingChar ? (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                        Full Name
                      </label>
                      <input
                        value={editingChar.name}
                        onChange={(e) =>
                          setEditingChar({ ...editingChar, name: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
                      />
                    </div>
                    <div>
                      <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                        Grade / Role
                      </label>
                      <input
                        value={editingChar.gradeOrRole}
                        onChange={(e) =>
                          setEditingChar({
                            ...editingChar,
                            gradeOrRole: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                      Grounded Human Flaw
                    </label>
                    <textarea
                      rows={2}
                      value={editingChar.flaw}
                      onChange={(e) =>
                        setEditingChar({ ...editingChar, flaw: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                      Family / Financial Pressure
                    </label>
                    <textarea
                      rows={2}
                      value={editingChar.familyPressure}
                      onChange={(e) =>
                        setEditingChar({
                          ...editingChar,
                          familyPressure: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-script text-[10px] uppercase text-[#9E9A90] mb-1">
                      Ongoing Baggage / Secret
                    </label>
                    <textarea
                      rows={2}
                      value={editingChar.baggage}
                      onChange={(e) =>
                        setEditingChar({
                          ...editingChar,
                          baggage: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-[#383530] bg-[#141312] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                  </div>

                  {/* Procedural SVG Avatar Customizer */}
                  <div className="rounded-lg border border-[#2E2C28] bg-[#141312] p-3.5 space-y-3">
                    <span className="block font-mono-script text-[10px] uppercase tracking-wider text-[#E5A93B]">
                      PROCEDURAL SVG PORTRAIT CUSTOMIZER
                    </span>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <span className="block text-[11px] text-[#9E9A90] mb-1">
                          Skin Tone
                        </span>
                        <div className="flex gap-1.5">
                          {AVATAR_PRESET_PALETTES.skinTones.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => updateAvatar({ skinTone: hex })}
                              className={`h-6 w-6 rounded-full border-2 cursor-pointer ${
                                editingChar.avatarConfig.skinTone === hex
                                  ? "border-white scale-110"
                                  : "border-transparent"
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#9E9A90] mb-1">
                          Speaker Accent Color
                        </span>
                        <div className="flex gap-1.5">
                          {AVATAR_PRESET_PALETTES.accentColors.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => updateAvatar({ accentColor: hex })}
                              className={`h-6 w-6 rounded-full border-2 cursor-pointer ${
                                editingChar.avatarConfig.accentColor === hex
                                  ? "border-white scale-110"
                                  : "border-transparent"
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#9E9A90] mb-1">
                          Hair Style
                        </label>
                        <select
                          value={editingChar.avatarConfig.hairStyle}
                          onChange={(e) =>
                            updateAvatar({
                              hairStyle: e.target
                                .value as AvatarConfig["hairStyle"],
                            })
                          }
                          className="w-full rounded border border-[#34312C] bg-[#1B1A18] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                        >
                          {AVATAR_PRESET_PALETTES.hairStyles.map((hs) => (
                            <option key={hs} value={hs}>
                              {hs.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#9E9A90] mb-1">
                          Outfit Style
                        </label>
                        <select
                          value={editingChar.avatarConfig.outfitStyle}
                          onChange={(e) =>
                            updateAvatar({
                              outfitStyle: e.target
                                .value as AvatarConfig["outfitStyle"],
                            })
                          }
                          className="w-full rounded border border-[#34312C] bg-[#1B1A18] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                        >
                          {AVATAR_PRESET_PALETTES.outfitStyles.map((os) => (
                            <option key={os} value={os}>
                              {os.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#CFCAC0]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingChar.avatarConfig.glasses)}
                          onChange={(e) =>
                            updateAvatar({ glasses: e.target.checked })
                          }
                        />
                        Glasses
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingChar.avatarConfig.freckles)}
                          onChange={(e) =>
                            updateAvatar({ freckles: e.target.checked })
                          }
                        />
                        Freckles
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingChar.avatarConfig.earrings)}
                          onChange={(e) =>
                            updateAvatar({ earrings: e.target.checked })
                          }
                        />
                        Earrings
                      </label>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-sm">
                  <div className="rounded-lg border border-[#2B2925] bg-[#141312] p-3.5">
                    <span className="font-mono-script text-[10px] uppercase tracking-wider text-[#E03E2D]">
                      GROUNDED FLAW
                    </span>
                    <p className="mt-1 text-[#ECE8DF] leading-relaxed">
                      {selectedChar.flaw}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#2B2925] bg-[#141312] p-3.5">
                    <span className="font-mono-script text-[10px] uppercase tracking-wider text-[#E5A93B]">
                      FAMILY &amp; FINANCIAL PRESSURE
                    </span>
                    <p className="mt-1 text-[#ECE8DF] leading-relaxed">
                      {selectedChar.familyPressure}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#2B2925] bg-[#141312] p-3.5">
                    <span className="font-mono-script text-[10px] uppercase tracking-wider text-[#3BA56D]">
                      ONGOING SECRET / BAGGAGE
                    </span>
                    <p className="mt-1 text-[#ECE8DF] leading-relaxed">
                      {selectedChar.baggage}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
};
