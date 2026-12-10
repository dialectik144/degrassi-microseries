import React from "react";
import type { AvatarConfig, LineEmotion } from "@/types/studio";

interface CharacterPortraitSVGProps {
  config: AvatarConfig;
  emotion?: LineEmotion;
  isSpeaking?: boolean;
  talkPhase?: number; // 0..1 continuous animation value
  className?: string;
  size?: number;
  highlightRim?: boolean;
}

function darkenHex(hex: string, amount = 0.22): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#1a1a1a";
  const r = Math.max(0, Math.floor(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.floor(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.floor(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
  return `rgb(${r},${g},${b})`;
}

export const CharacterPortraitSVG: React.FC<CharacterPortraitSVGProps> = ({
  config,
  emotion = "TENSE",
  isSpeaking = false,
  talkPhase = 0,
  className,
  size = 320,
  highlightRim = false,
}) => {
  const skinShadow = darkenHex(config.skinTone, 0.16);
  const outfitShadow = darkenHex(config.outfitColor, 0.25);

  // Mouth open height when speaking
  const openAmt = isSpeaking ? 4 + Math.abs(Math.sin(talkPhase * Math.PI * 2)) * 9 : 0;

  // Eyebrow angles per emotion
  const browConfig = (() => {
    switch (emotion) {
      case "ANGRY":
        return { left: "M 114 140 L 146 150", right: "M 206 140 L 174 150" };
      case "VULNERABLE":
      case "SHOCKED":
        return { left: "M 114 148 L 146 138", right: "M 206 148 L 174 138" };
      case "SMUG":
        return { left: "M 114 145 L 146 143", right: "M 206 137 L 174 144" };
      case "DEFENSIVE":
      case "TENSE":
        return { left: "M 114 143 L 146 147", right: "M 206 143 L 174 147" };
      default:
        return { left: "M 114 144 L 146 144", right: "M 206 144 L 174 144" };
    }
  })();

  const eyeHeight = emotion === "SHOCKED" ? 11 : emotion === "SMUG" ? 6.5 : 8.5;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 320 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Subtle rim light behind active speaker */}
      {highlightRim && (
        <ellipse
          cx="160"
          cy="178"
          rx="116"
          ry="136"
          fill={config.accentColor}
          opacity="0.18"
        />
      )}

      {/* Back Hair Layer */}
      {config.hairStyle === "LONG_STRAIGHT" && (
        <path
          d="M 88 122 C 82 185 84 252 94 294 L 226 294 C 236 252 238 185 232 122 C 224 72 195 56 160 56 C 125 56 96 72 88 122 Z"
          fill={config.hairColor}
        />
      )}
      {config.hairStyle === "WAVY_BOB" && (
        <path
          d="M 88 128 C 78 170 84 218 98 238 L 222 238 C 236 218 242 170 232 128 C 224 76 196 58 160 58 C 124 58 96 76 88 128 Z"
          fill={config.hairColor}
        />
      )}
      {config.hairStyle === "PONYTAIL" && (
        <path
          d="M 218 112 C 254 114 268 156 252 214 C 244 236 232 232 224 206 C 216 178 214 142 218 112 Z"
          fill={config.hairColor}
        />
      )}
      {config.hairStyle === "BRAIDS" && (
        <g fill={config.hairColor}>
          <rect x="86" y="132" width="18" height="142" rx="9" />
          <rect x="102" y="144" width="16" height="136" rx="8" />
          <rect x="216" y="132" width="18" height="142" rx="9" />
          <rect x="202" y="144" width="16" height="136" rx="8" />
        </g>
      )}

      {/* Shoulders & Torso */}
      <path
        d="M 46 360 C 52 292 84 264 128 256 L 192 256 C 236 264 268 292 274 360 Z"
        fill={config.outfitColor}
      />
      {/* Torso shading */}
      <path
        d="M 160 256 L 192 256 C 236 264 268 292 274 360 L 160 360 Z"
        fill={outfitShadow}
        opacity="0.35"
      />

      {/* Outfit Details */}
      {config.outfitStyle === "VARSITY" && (
        <g>
          <path d="M 46 360 C 52 298 78 272 110 262 L 106 360 Z" fill="#EAE6DF" opacity="0.9" />
          <path d="M 274 360 C 268 298 242 272 210 262 L 214 360 Z" fill="#EAE6DF" opacity="0.9" />
          <path d="M 134 256 L 160 296 L 186 256" stroke={config.accentColor} strokeWidth="7" strokeLinecap="round" />
        </g>
      )}
      {config.outfitStyle === "BLAZER" && (
        <g>
          <path d="M 132 256 L 160 318 L 188 256 Z" fill="#F2EFE9" />
          <path d="M 124 258 L 154 328 L 136 332 L 112 270 Z" fill={outfitShadow} />
          <path d="M 196 258 L 166 328 L 184 332 L 208 270 Z" fill={outfitShadow} />
          <rect x="155" y="274" width="10" height="42" rx="3" fill={config.accentColor} />
        </g>
      )}
      {config.outfitStyle === "HOODIE" && (
        <g>
          <path
            d="M 118 258 C 132 288 188 288 202 258"
            stroke={outfitShadow}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <line x1="145" y1="278" x2="143" y2="332" stroke="#E5E1D8" strokeWidth="4" strokeLinecap="round" />
          <line x1="175" y1="278" x2="177" y2="332" stroke="#E5E1D8" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {config.outfitStyle === "FLANNEL" && (
        <g>
          <path d="M 136 256 L 160 302 L 184 256 Z" fill="#1F1D1B" />
          <line x1="88" y1="275" x2="88" y2="360" stroke="#181514" strokeWidth="5" opacity="0.35" />
          <line x1="232" y1="275" x2="232" y2="360" stroke="#181514" strokeWidth="5" opacity="0.35" />
          <line x1="60" y1="316" x2="260" y2="316" stroke="#181514" strokeWidth="5" opacity="0.35" />
        </g>
      )}
      {config.outfitStyle === "TRACK_JACKET" && (
        <g>
          <line x1="160" y1="262" x2="160" y2="360" stroke="#F4F1EA" strokeWidth="4" />
          <path d="M 68 358 L 96 270" stroke="#F4F1EA" strokeWidth="7" opacity="0.85" />
          <path d="M 252 358 L 224 270" stroke="#F4F1EA" strokeWidth="7" opacity="0.85" />
        </g>
      )}
      {config.outfitStyle === "GRAPHIC_TEE" && (
        <g>
          <circle cx="160" cy="322" r="24" stroke={config.accentColor} strokeWidth="5" opacity="0.85" />
          <line x1="142" y1="322" x2="178" y2="322" stroke="#F4F1EA" strokeWidth="4" />
        </g>
      )}

      {/* Neck */}
      <rect x="139" y="216" width="42" height="52" rx="18" fill={config.skinTone} />
      <path d="M 139 228 C 150 242 170 242 181 228 L 181 218 L 139 218 Z" fill={skinShadow} opacity="0.55" />

      {/* Ears */}
      <ellipse cx="97" cy="172" rx="11" ry="17" fill={config.skinTone} />
      <ellipse cx="223" cy="172" rx="11" ry="17" fill={config.skinTone} />
      {config.earrings && (
        <g>
          <circle cx="96" cy="189" r="5" stroke="#E5A93B" strokeWidth="2.5" fill="none" />
          <circle cx="224" cy="189" r="5" stroke="#E5A93B" strokeWidth="2.5" fill="none" />
        </g>
      )}

      {/* Head Shape */}
      <path
        d="M 100 144 C 100 94 126 76 160 76 C 194 76 220 94 220 144 C 220 196 196 234 160 234 C 124 234 100 196 100 144 Z"
        fill={config.skinTone}
      />
      {/* Directional dramatic cheek shadow */}
      <path
        d="M 164 76 C 196 78 220 96 220 144 C 220 196 196 234 160 234 C 184 220 202 188 202 146 C 202 108 186 84 164 76 Z"
        fill={skinShadow}
        opacity="0.32"
      />

      {/* Freckles */}
      {config.freckles && (
        <g fill={skinShadow} opacity="0.7">
          <circle cx="124" cy="182" r="1.6" />
          <circle cx="132" cy="186" r="1.4" />
          <circle cx="120" cy="189" r="1.5" />
          <circle cx="196" cy="182" r="1.6" />
          <circle cx="188" cy="186" r="1.4" />
          <circle cx="200" cy="189" r="1.5" />
        </g>
      )}

      {/* Eyes */}
      <ellipse cx="132" cy="162" rx="12" ry={eyeHeight} fill="#FBF9F5" />
      <ellipse cx="188" cy="162" rx="12" ry={eyeHeight} fill="#FBF9F5" />
      <circle cx="133" cy="162" r="5.5" fill="#1D1917" />
      <circle cx="187" cy="162" r="5.5" fill="#1D1917" />
      <circle cx="135" cy="160" r="1.8" fill="#FFFFFF" />
      <circle cx="189" cy="160" r="1.8" fill="#FFFFFF" />

      {/* Eyebrows */}
      <path
        d={browConfig.left}
        stroke={config.hairColor}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d={browConfig.right}
        stroke={config.hairColor}
        strokeWidth="5.5"
        strokeLinecap="round"
      />

      {/* Nose */}
      <path
        d="M 160 162 L 156 184 C 158 187 163 187 166 184"
        stroke={skinShadow}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Mouth (Emotion + Speaking Animation) */}
      {isSpeaking ? (
        <ellipse
          cx="160"
          cy="206"
          rx="14"
          ry={Math.max(4, openAmt)}
          fill="#4A1E22"
          stroke={skinShadow}
          strokeWidth="2"
        />
      ) : emotion === "SMUG" ? (
        <path
          d="M 144 206 Q 162 213 178 201"
          stroke="#4A2525"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ) : emotion === "SHOCKED" ? (
        <ellipse cx="160" cy="208" rx="9" ry="10" fill="#4A1E22" />
      ) : emotion === "ANGRY" || emotion === "VULNERABLE" ? (
        <path
          d="M 145 210 Q 160 201 175 210"
          stroke="#4A2525"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M 146 206 Q 160 208 174 205"
          stroke="#4A2525"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}

      {/* Glasses */}
      {config.glasses && (
        <g stroke="#1C1B1A" strokeWidth="3.8" fill="rgba(255,255,255,0.08)">
          <rect x="112" y="149" width="40" height="27" rx="7" />
          <rect x="168" y="149" width="40" height="27" rx="7" />
          <line x1="152" y1="162" x2="168" y2="162" />
        </g>
      )}

      {/* Front Hair Layer */}
      {config.hairStyle === "SHORT_FADE" && (
        <path
          d="M 98 134 C 98 86 122 64 160 64 C 198 64 222 86 222 134 C 216 112 204 102 184 98 C 166 95 142 96 118 106 C 107 110 102 120 98 134 Z"
          fill={config.hairColor}
        />
      )}
      {config.hairStyle === "CURLY_CROP" && (
        <g fill={config.hairColor}>
          <circle cx="122" cy="90" r="24" />
          <circle cx="152" cy="78" r="26" />
          <circle cx="184" cy="84" r="25" />
          <circle cx="206" cy="108" r="21" />
          <circle cx="106" cy="112" r="20" />
        </g>
      )}
      {config.hairStyle === "MESSY_PART" && (
        <path
          d="M 96 140 C 92 84 124 62 162 62 C 202 62 226 88 224 140 C 216 118 202 106 182 102 L 154 124 L 158 100 C 132 104 112 118 96 140 Z"
          fill={config.hairColor}
        />
      )}
      {(config.hairStyle === "WAVY_BOB" ||
        config.hairStyle === "LONG_STRAIGHT" ||
        config.hairStyle === "PONYTAIL" ||
        config.hairStyle === "BRAIDS") && (
        <path
          d="M 96 138 C 96 84 124 62 160 62 C 196 62 224 84 224 138 C 214 114 198 102 174 96 C 154 112 124 116 96 138 Z"
          fill={config.hairColor}
        />
      )}
    </svg>
  );
};
