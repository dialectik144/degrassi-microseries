import React from "react";
import type { LocationKey, SceneMood, TimeOfDay } from "@/types/studio";
import { getMediaServices } from "@/services/media";

interface LocationBackdropProps {
  locationKey: LocationKey;
  timeOfDay: TimeOfDay;
  mood: SceneMood;
  frame: number;
}

export const LocationBackdrop: React.FC<LocationBackdropProps> = ({
  locationKey,
  timeOfDay,
  mood,
  frame,
}) => {
  const asset = getMediaServices().image.resolveStoryboardFrame({
    locationKey,
    timeOfDay,
    mood,
    stageDirection: "",
    aspectRatio: "9:16",
  });

  const { skyTop, skyBottom, wallPrimary, wallSecondary, accentLight } =
    asset.palette;

  const flicker =
    mood === "FLUORESCENT_TENSE"
      ? 0.85 + Math.sin(frame * 0.45) * 0.08
      : 1;

  return (
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      <defs>
        <linearGradient id={`bg-${locationKey}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="65%" stopColor={skyBottom} />
          <stop offset="100%" stopColor={wallSecondary} />
        </linearGradient>
        <radialGradient id="spotlight-glow" cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor={accentLight} stopOpacity="0.28" />
          <stop offset="100%" stopColor={accentLight} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1080" height="1920" fill={`url(#bg-${locationKey})`} />
      <rect width="1080" height="1920" fill="url(#spotlight-glow)" opacity={flicker} />

      {/* HALLWAY / LOCKER_ROOM */}
      {(locationKey === "HALLWAY" || locationKey === "LOCKER_ROOM") && (
        <g>
          {/* Ceiling fluorescent strips */}
          <polygon points="360,120 720,120 790,170 290,170" fill={accentLight} opacity={0.22 * flicker} />
          <rect x="405" y="136" width="270" height="14" rx="4" fill="#F4F1EA" opacity={0.7 * flicker} />

          {/* Perspective locker bay left & right */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect
                x={40 + i * 168}
                y={340}
                width={154}
                height={880}
                rx="6"
                fill={i % 2 === 0 ? wallPrimary : wallSecondary}
                stroke="#0F1114"
                strokeWidth="6"
                opacity="0.88"
              />
              {/* Locker vents */}
              <line x1={72 + i * 168} y1={410} x2={162 + i * 168} y2={410} stroke="#0F1114" strokeWidth="5" />
              <line x1={72 + i * 168} y1={432} x2={162 + i * 168} y2={432} stroke="#0F1114" strokeWidth="5" />
              <line x1={72 + i * 168} y1={454} x2={162 + i * 168} y2={454} stroke="#0F1114" strokeWidth="5" />
              {/* Handle */}
              <rect x={162 + i * 168} y={710} width="12" height="58" rx="4" fill="#9BA3AA" opacity="0.6" />
            </g>
          ))}
          {/* Floor reflections */}
          <rect x="0" y="1220" width="1080" height="700" fill="#121417" opacity="0.82" />
          <line x1="0" y1="1220" x2="1080" y2="1220" stroke={accentLight} strokeWidth="3" opacity="0.3" />
        </g>
      )}

      {/* MEDIA_LAB */}
      {locationKey === "MEDIA_LAB" && (
        <g>
          {/* Acoustic panels */}
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={64 + i * 246}
              y={220}
              width={216}
              height={320}
              rx="8"
              fill={wallSecondary}
              stroke={accentLight}
              strokeOpacity="0.18"
              strokeWidth="3"
            />
          ))}
          {/* Editing bay monitors */}
          <rect x="85" y="640" width="420" height="270" rx="14" fill="#0B1218" stroke="#394B59" strokeWidth="8" />
          <rect x="575" y="640" width="420" height="270" rx="14" fill="#0B1218" stroke="#394B59" strokeWidth="8" />
          {/* Timeline waveform bars on monitors */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((b) => {
            const h = 24 + ((b * 37 + Math.floor(frame / 4)) % 88);
            return (
              <rect
                key={b}
                x={120 + b * 36}
                y={820 - h}
                width="20"
                height={h}
                rx="3"
                fill={accentLight}
                opacity="0.7"
              />
            );
          })}
          {/* Red recording tally light */}
          <circle cx="950" cy="680" r="10" fill="#E03E2D" opacity={frame % 30 < 18 ? 0.95 : 0.25} />
          {/* Desk */}
          <rect x="0" y="960" width="1080" height="960" fill="#15181C" opacity="0.85" />
        </g>
      )}

      {/* CAFETERIA */}
      {locationKey === "CAFETERIA" && (
        <g>
          {/* Tall industrial cafeteria windows */}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x={78 + i * 324}
                y={210}
                width={276}
                height={520}
                rx="6"
                fill={accentLight}
                opacity="0.18"
                stroke="#181615"
                strokeWidth="10"
              />
              <line x1={216 + i * 324} y1={210} x2={216 + i * 324} y2={730} stroke="#181615" strokeWidth="8" />
              <line x1={78 + i * 324} y1={470} x2={354 + i * 324} y2={470} stroke="#181615" strokeWidth="8" />
            </g>
          ))}
          {/* Hanging pendant lights */}
          <line x1="270" y1="0" x2="270" y2="250" stroke="#111" strokeWidth="6" />
          <polygon points="210,250 330,250 360,300 180,300" fill="#2A2623" />
          <line x1="810" y1="0" x2="810" y2="250" stroke="#111" strokeWidth="6" />
          <polygon points="750,250 870,250 900,300 720,300" fill="#2A2623" />
          {/* Cafeteria table edge */}
          <rect x="0" y="1140" width="1080" height="780" fill={wallSecondary} opacity="0.9" />
        </g>
      )}

      {/* BLEACHERS */}
      {locationKey === "BLEACHERS" && (
        <g>
          {/* Stadium floodlights */}
          <circle cx="210" cy="280" r="95" fill={accentLight} opacity="0.22" />
          <circle cx="870" cy="280" r="95" fill={accentLight} opacity="0.22" />
          {/* Horizontal aluminum bleacher tiers */}
          {[0, 1, 2, 3, 4, 5, 6].map((tier) => (
            <g key={tier}>
              <rect
                x="0"
                y={560 + tier * 130}
                width="1080"
                height="42"
                fill="#7E8994"
                opacity={0.22 + tier * 0.05}
              />
              <line
                x1="0"
                y1={560 + tier * 130}
                x2="1080"
                y2={560 + tier * 130}
                stroke="#D8E0E8"
                strokeOpacity="0.25"
                strokeWidth="3"
              />
            </g>
          ))}
        </g>
      )}

      {/* STAIRWELL */}
      {locationKey === "STAIRWELL" && (
        <g>
          {/* Concrete cinderblock lines */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => (
            <line
              key={r}
              x1="0"
              y1={200 + r * 140}
              x2="1080"
              y2={200 + r * 140}
              stroke="#0D0F12"
              strokeWidth="4"
              opacity="0.45"
            />
          ))}
          {/* Diagonal industrial handrail */}
          <line x1="-40" y1="1180" x2="1120" y2="540" stroke="#8C939A" strokeWidth="22" opacity="0.55" />
          <line x1="-40" y1="1320" x2="1120" y2="680" stroke="#535A61" strokeWidth="14" opacity="0.45" />
          {/* Glowing EXIT sign */}
          <rect x="430" y="210" width="220" height="74" rx="8" fill="#2A0C0C" stroke="#E03E2D" strokeWidth="4" />
          <text
            x="540"
            y="262"
            textAnchor="middle"
            fill="#FF5A4E"
            fontSize="44"
            fontWeight="800"
            letterSpacing="8"
            fontFamily="monospace"
          >
            EXIT
          </text>
        </g>
      )}

      {/* BAND_ROOM */}
      {locationKey === "BAND_ROOM" && (
        <g>
          {/* Soundproofing foam triangles / grid */}
          <rect x="60" y="240" width="960" height="760" rx="16" fill={wallSecondary} opacity="0.7" />
          {/* Amp stack */}
          <rect x="90" y="700" width="280" height="360" rx="10" fill="#171616" stroke="#36322E" strokeWidth="8" />
          <circle cx="230" cy="830" r="64" stroke="#2D2A27" strokeWidth="8" />
          <circle cx="230" cy="960" r="64" stroke="#2D2A27" strokeWidth="8" />
          {/* Stage spotlight cone */}
          <polygon points="540,80 180,1260 900,1260" fill={accentLight} opacity="0.14" />
          {/* Overhead truss */}
          <rect x="0" y="130" width="1080" height="28" fill="#111" opacity="0.75" />
        </g>
      )}

      {/* BUS_STOP */}
      {locationKey === "BUS_STOP" && (
        <g>
          {/* Transit shelter frame */}
          <rect x="70" y="230" width="940" height="1060" rx="12" stroke="#4D5C6B" strokeWidth="14" fill="rgba(16,28,40,0.35)" />
          {/* Distant blurred streetcar headlights */}
          <circle cx="220" cy="790" r="56" fill="#F2B866" opacity="0.28" />
          <circle cx="880" cy="740" r="44" fill="#E03E2D" opacity="0.25" />
          {/* Animated rain streaks */}
          {Array.from({ length: 24 }).map((_, idx) => {
            const x = ((idx * 97 + frame * 7) % 1160) - 40;
            const y = ((idx * 173 + frame * 26) % 1920);
            return (
              <line
                key={idx}
                x1={x}
                y1={y}
                x2={x - 18}
                y2={y + 85}
                stroke="#B8D8F8"
                strokeWidth="2.5"
                opacity="0.32"
              />
            );
          })}
        </g>
      )}

      {/* COUNSELOR_OFFICE */}
      {locationKey === "COUNSELOR_OFFICE" && (
        <g>
          {/* Frosted glass office door with vertical blinds */}
          <rect x="110" y="220" width="860" height="920" rx="8" fill={wallPrimary} opacity="0.65" stroke="#181615" strokeWidth="12" />
          {Array.from({ length: 12 }).map((_, i) => (
            <rect
              key={i}
              x={140 + i * 68}
              y="245"
              width="38"
              height="870"
              fill={accentLight}
              opacity={i % 2 === 0 ? 0.14 : 0.06}
            />
          ))}
          {/* Oak desk */}
          <rect x="0" y="1140" width="1080" height="780" fill="#2A2018" opacity="0.92" />
        </g>
      )}

      {/* GROUP_CHAT */}
      {locationKey === "GROUP_CHAT" && (
        <g>
          {/* Subtle phone screen glow grid */}
          <rect x="92" y="210" width="896" height="1460" rx="64" fill="#0F151D" stroke="#2D3A48" strokeWidth="8" opacity="0.92" />
          <rect x="440" y="242" width="200" height="18" rx="9" fill="#1F2933" />
        </g>
      )}

      {/* Cinematic bottom dark gradient for crystal-clear captions */}
      <defs>
        <linearGradient id="caption-scrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#090909" stopOpacity="0.45" />
          <stop offset="22%" stopColor="#090909" stopOpacity="0" />
          <stop offset="58%" stopColor="#090909" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#090909" stopOpacity="0.92" />
        </linearGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#caption-scrim)" />
    </svg>
  );
};
