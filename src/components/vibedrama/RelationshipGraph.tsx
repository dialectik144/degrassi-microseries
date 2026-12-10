"use client";

import React, { useMemo, useState } from "react";
import type { CharacterDTO, RelationshipDTO } from "@/types/studio";

interface RelationshipGraphProps {
  characters: CharacterDTO[];
  relationships: RelationshipDTO[];
  onTrustChange: (rel: RelationshipDTO, nextTrust: number) => void;
}

const EDGE_COLOR: Record<string, string> = {
  FEUDING: "#FF4D3D",
  BLACKMAIL: "#F59E0B",
  EXES: "#FB7185",
  DATING: "#EC4899",
  ALLIES: "#C8FF2E",
  SECRET_CRUSH: "#A78BFA",
  FAMILY: "#38BDF8",
  COMPLICATED: "#818CF8",
};

export const RelationshipGraph: React.FC<RelationshipGraphProps> = ({
  characters,
  relationships,
  onTrustChange,
}) => {
  const [selectedRelId, setSelectedRelId] = useState<string | null>(
    relationships[0]?.id ?? null
  );

  const nodes = useMemo(() => {
    const list = characters.slice(0, 6);
    const cx = 180;
    const cy = 128;
    const rx = 126;
    const ry = 88;
    return list.map((char, idx) => {
      const angle = (idx / Math.max(1, list.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        char,
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      };
    });
  }, [characters]);

  const nodeMap = useMemo(
    () => new Map(nodes.map((n) => [n.char.id, n])),
    [nodes]
  );

  const selectedRel =
    relationships.find((r) => r.id === selectedRelId) ?? relationships[0] ?? null;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#121118] p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#C8FF2E]">
            LIVE CONSEQUENCE WEB
          </span>
          <h3 className="text-sm font-extrabold text-[#F7F5F0]">
            Interactive Cast Tension Graph
          </h3>
        </div>
        <span className="font-mono-code text-[10px] text-[#9A96A6]">
          Tap any tension arc
        </span>
      </div>

      {/* SVG Node-and-Edge Graph */}
      <div className="w-full rounded-xl bg-[#0B0A0F] border border-white/[0.06] overflow-hidden">
        <svg viewBox="0 0 360 256" className="w-full h-auto block">
          {/* Tension Arcs */}
          {relationships.map((rel) => {
            const from = nodeMap.get(rel.fromCharId);
            const to = nodeMap.get(rel.toCharId);
            if (!from || !to) return null;
            const color = EDGE_COLOR[rel.status] ?? "#818CF8";
            const isSel = selectedRel?.id === rel.id;
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2;
            const dashed =
              rel.status === "FEUDING" || rel.status === "BLACKMAIL";

            return (
              <g
                key={rel.id}
                onClick={() => setSelectedRelId(rel.id)}
                className="cursor-pointer"
              >
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={color}
                  strokeWidth={isSel ? 3.5 : 2}
                  strokeOpacity={isSel ? 1 : 0.6}
                  strokeDasharray={dashed ? "5 4" : undefined}
                />
                {/* Midpoint trust pill */}
                <rect
                  x={mx - 22}
                  y={my - 10}
                  width={44}
                  height={20}
                  rx={10}
                  fill="#0B0A0F"
                  stroke={color}
                  strokeWidth={isSel ? 1.8 : 1}
                />
                <text
                  x={mx}
                  y={my + 4}
                  textAnchor="middle"
                  fill={color}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  {rel.trustScore > 0 ? `+${rel.trustScore}` : rel.trustScore}
                </text>
              </g>
            );
          })}

          {/* Cast Member Nodes */}
          {nodes.map(({ char, x, y }) => {
            const initials = char.name
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2);
            return (
              <g key={char.id}>
                <circle
                  cx={x}
                  cy={y}
                  r={21}
                  fill={char.avatarConfig?.outfitColor || "#242038"}
                  stroke="#F7F5F0"
                  strokeOpacity="0.28"
                  strokeWidth="2"
                />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  fill="#F7F5F0"
                  fontSize="11"
                  fontWeight="800"
                >
                  {initials}
                </text>
                <text
                  x={x}
                  y={y + 34}
                  textAnchor="middle"
                  fill="#D4D1DD"
                  fontSize="10"
                  fontWeight="700"
                >
                  {char.name.split(" ")[0]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Relationship Inspector + Live Trust Slider */}
      {selectedRel && (
        <div className="rounded-xl border border-white/10 bg-[#0B0A0F] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-[#F7F5F0]">
              {(
                selectedRel.fromCharName ??
                nodeMap.get(selectedRel.fromCharId)?.char.name ??
                "Lead A"
              ).split(" ")[0]}{" "}
              <span className="text-[#C8FF2E]">↔</span>{" "}
              {(
                selectedRel.toCharName ??
                nodeMap.get(selectedRel.toCharId)?.char.name ??
                "Lead B"
              ).split(" ")[0]}
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase"
              style={{
                backgroundColor: `${EDGE_COLOR[selectedRel.status] ?? "#818CF8"}24`,
                color: EDGE_COLOR[selectedRel.status] ?? "#818CF8",
              }}
            >
              {selectedRel.status.replace(/_/g, " ")}
            </span>
          </div>
          <p className="text-xs text-[#A5A1B2] leading-relaxed">
            {selectedRel.historyNote}
          </p>
          <div className="flex items-center gap-3">
            <span className="font-mono-code text-[11px] font-bold text-[#F7F5F0] w-20">
              Trust {selectedRel.trustScore > 0 ? `+${selectedRel.trustScore}` : selectedRel.trustScore}
            </span>
            <input
              type="range"
              min={-100}
              max={100}
              value={selectedRel.trustScore}
              onChange={(e) => onTrustChange(selectedRel, Number(e.target.value))}
              className="flex-1 accent-[#C8FF2E]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
