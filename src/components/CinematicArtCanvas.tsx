"use client";

import React, { useEffect, useRef } from "react";
import {
  mediaProvider,
  type CinematicGradePalette,
} from "@/services/mediaProvider";
import type {
  AvatarConfig,
  CameraMotion,
  CharacterDTO,
  LineEmotion,
  LocationKey,
  PosterThemeKey,
  SceneMood,
} from "@/types/studio";

export interface CinematicArtCanvasProps {
  variant: "poster" | "scene";
  posterTheme: PosterThemeKey;
  posterUrl?: string | null;
  title?: string;
  totalEpisodes?: number;
  badgeTag?: string | null;
  // Scene-specific animation props (used when variant === "scene")
  locationKey?: LocationKey;
  mood?: SceneMood;
  cameraMotion?: CameraMotion;
  emotion?: LineEmotion;
  progress?: number; // 0..1 within scene
  timeSec?: number; // continuous clock for Ken Burns, talking, rain, bokeh
  speakerSlot?: 0 | 1 | -1; // -1 none, 0 left, 1 right
  duoShot?: boolean;
  isTalking?: boolean;
  featuredCharacters?: CharacterDTO[];
  className?: string;
}

let grainCanvasCache: HTMLCanvasElement | null = null;
function getGrainCanvas(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (grainCanvasCache) return grainCanvasCache;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const gctx = c.getContext("2d");
  if (!gctx) return null;
  const img = gctx.createImageData(128, 128);
  let seed = 1337;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = seed & 255;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 16;
  }
  gctx.putImageData(img, 0, 0);
  grainCanvasCache = c;
  return c;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(255,255,255,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#222222";
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

const FALLBACK_CHAR_CONFIGS: AvatarConfig[] = [
  {
    skinTone: "#C68B67",
    hairStyle: "WAVY_BOB",
    hairColor: "#1E1816",
    outfitStyle: "FLANNEL",
    outfitColor: "#8C2D23",
    accentColor: "#F5C518",
    glasses: false,
    freckles: false,
    earrings: true,
  },
  {
    skinTone: "#8A5638",
    hairStyle: "SHORT_FADE",
    hairColor: "#141212",
    outfitStyle: "VARSITY",
    outfitColor: "#1F3B4D",
    accentColor: "#38BDF8",
    glasses: false,
    freckles: false,
    earrings: false,
  },
];

// ============================================================================
// MULTI-LAYER ILLUSTRATED ENVIRONMENTS (Hallways, Lockers, Bedrooms, Lab, etc.)
// ============================================================================
function drawIllustratedEnvironment(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: CinematicGradePalette,
  timeSec: number,
  locationKey: LocationKey = "HALLWAY",
  isPoster = false
) {
  // Base graded atmospheric sky/wall
  const base = ctx.createLinearGradient(0, 0, w * 0.2, h);
  base.addColorStop(0, palette.bgTop);
  base.addColorStop(0.54, palette.bgMid);
  base.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  ctx.save();

  if (!isPoster && (locationKey === "HALLWAY" || locationKey === "LOCKER_ROOM")) {
    // Receding school hallway ceiling + glowing fluorescent strip lights
    const flicker = 0.88 + Math.sin(timeSec * 9) * 0.05;
    ctx.fillStyle = "rgba(8,10,14,0.65)";
    ctx.fillRect(0, 0, w, h * 0.17);
    // Fluorescent light bar + volumetric haze
    ctx.fillStyle = hexToRgba("#E2F1FF", 0.82 * flicker);
    ctx.fillRect(w * 0.28, h * 0.085, w * 0.44, h * 0.012);
    const fluorGlow = ctx.createRadialGradient(w * 0.5, h * 0.1, 10, w * 0.5, h * 0.22, w * 0.72);
    fluorGlow.addColorStop(0, hexToRgba(palette.keyLight, 0.32 * flicker));
    fluorGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = fluorGlow;
    ctx.fillRect(0, 0, w, h * 0.65);

    // Row of detailed numbered high school lockers
    const lockerCount = 5;
    const lw = (w - 24) / lockerCount;
    const lockerTop = h * 0.19;
    const lockerH = h * 0.52;
    for (let i = 0; i < lockerCount; i++) {
      const lx = 12 + i * lw;
      const bodyGrad = ctx.createLinearGradient(lx, lockerTop, lx + lw, lockerTop);
      bodyGrad.addColorStop(0, i % 2 === 0 ? "#24303B" : "#1D2832");
      bodyGrad.addColorStop(1, "#141C24");
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(lx + 2, lockerTop, lw - 4, lockerH);
      ctx.strokeStyle = "rgba(0,0,0,0.65)";
      ctx.lineWidth = 2;
      ctx.strokeRect(lx + 2, lockerTop, lw - 4, lockerH);

      // Locker vents
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.lineWidth = 2.5;
      for (let v = 0; v < 4; v++) {
        const vy = lockerTop + 26 + v * 11;
        ctx.beginPath();
        ctx.moveTo(lx + 16, vy);
        ctx.lineTo(lx + lw - 16, vy);
        ctx.stroke();
      }
      // Number plate
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(lx + lw * 0.34, lockerTop + 82, lw * 0.32, 14);
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(String(211 + i), lx + lw * 0.5, lockerTop + 92);
      // Combination lock & handle
      ctx.fillStyle = "#94A3B8";
      ctx.fillRect(lx + lw - 16, lockerTop + lockerH * 0.45, 5, 28);
      ctx.beginPath();
      ctx.arc(lx + lw - 14, lockerTop + lockerH * 0.41, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#475569";
      ctx.fill();
    }
    // Corridor tiled floor with subtle light reflection
    ctx.fillStyle = "#0D1116";
    ctx.fillRect(0, lockerTop + lockerH, w, h - (lockerTop + lockerH));
    ctx.strokeStyle = hexToRgba(palette.keyLight, 0.2);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, lockerTop + lockerH);
    ctx.lineTo(w, lockerTop + lockerH);
    ctx.stroke();
  } else if (!isPoster && locationKey === "BEDROOM") {
    // Late-night moody teen bedroom with blinds, fairy lights, posters, and warm lamp
    // Window with Venetian blinds casting moonlight stripes
    const wx = w * 0.08, wy = h * 0.13, ww = w * 0.42, wh = h * 0.32;
    const moonGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    moonGrad.addColorStop(0, "#1D3557");
    moonGrad.addColorStop(1, "#0D1B2A");
    ctx.fillStyle = moonGrad;
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = "#0B0E14";
    ctx.lineWidth = 6;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.strokeStyle = "rgba(8,10,16,0.75)";
    ctx.lineWidth = 4;
    for (let b = 1; b < 9; b++) {
      ctx.beginPath();
      ctx.moveTo(wx, wy + (wh / 9) * b);
      ctx.lineTo(wx + ww, wy + (wh / 9) * b);
      ctx.stroke();
    }

    // Framed indie band posters on bedroom wall
    ctx.fillStyle = "#2A1F2D";
    ctx.fillRect(w * 0.58, h * 0.16, w * 0.18, h * 0.15);
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.58, h * 0.16, w * 0.18, h * 0.15);
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(w * 0.79, h * 0.19, w * 0.15, h * 0.13);

    // Draped warm amber fairy lights across wall
    ctx.strokeStyle = "rgba(245,197,24,0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.11);
    ctx.quadraticCurveTo(w * 0.5, h * 0.18, w, h * 0.1);
    ctx.stroke();
    for (let f = 1; f <= 9; f++) {
      const t = f / 10;
      const fx = w * t;
      const fy = h * 0.11 + Math.sin(t * Math.PI) * h * 0.04;
      const glow = ctx.createRadialGradient(fx, fy, 1, fx, fy, 16);
      glow.addColorStop(0, "rgba(254,240,138,0.95)");
      glow.addColorStop(0.4, "rgba(245,158,11,0.35)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, fy, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm bedside desk lamp cone
    const lampGlow = ctx.createRadialGradient(w * 0.82, h * 0.45, 8, w * 0.82, h * 0.52, w * 0.55);
    lampGlow.addColorStop(0, "rgba(251,191,36,0.42)");
    lampGlow.addColorStop(0.5, "rgba(245,158,11,0.12)");
    lampGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = lampGlow;
    ctx.fillRect(0, 0, w, h);

    // Bed headboard in midground
    ctx.fillStyle = "#17141C";
    ctx.fillRect(w * 0.06, h * 0.56, w * 0.54, h * 0.25);
  } else if (!isPoster && locationKey === "MEDIA_LAB") {
    // Editing bay with acoustic panels + dual glowing monitors + live waveform
    for (let p = 0; p < 4; p++) {
      ctx.fillStyle = "rgba(15,23,34,0.75)";
      ctx.fillRect(20 + p * (w * 0.24), h * 0.14, w * 0.21, h * 0.2);
      ctx.strokeStyle = hexToRgba(palette.keyLight, 0.18);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(20 + p * (w * 0.24), h * 0.14, w * 0.21, h * 0.2);
    }
    // Dual studio monitors
    const my = h * 0.4;
    ctx.fillStyle = "#081018";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.fillRect(w * 0.06, my, w * 0.41, h * 0.16);
    ctx.strokeRect(w * 0.06, my, w * 0.41, h * 0.16);
    ctx.fillRect(w * 0.53, my, w * 0.41, h * 0.16);
    ctx.strokeRect(w * 0.53, my, w * 0.41, h * 0.16);
    // Animated audio waveform bars on left monitor
    for (let b = 0; b < 12; b++) {
      const bh = 12 + Math.abs(Math.sin(timeSec * 4 + b * 0.8)) * 54;
      ctx.fillStyle = hexToRgba(palette.keyLight, 0.72);
      ctx.fillRect(w * 0.09 + b * 15, my + h * 0.13 - bh, 9, bh);
    }
    // Red tally light
    ctx.fillStyle = Math.floor(timeSec * 2) % 2 === 0 ? "#EF4444" : "rgba(239,68,68,0.25)";
    ctx.beginPath();
    ctx.arc(w * 0.9, my + 16, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (!isPoster && locationKey === "STAIRWELL") {
    // Concrete stairwell + industrial handrail + glowing crimson EXIT box
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = 2;
    for (let r = 0; r < 9; r++) {
      ctx.beginPath();
      ctx.moveTo(0, h * 0.1 + r * (h * 0.08));
      ctx.lineTo(w, h * 0.1 + r * (h * 0.08));
      ctx.stroke();
    }
    // Diagonal steel rails
    ctx.strokeStyle = "#64748B";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-20, h * 0.68);
    ctx.lineTo(w + 20, h * 0.34);
    ctx.stroke();
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-20, h * 0.75);
    ctx.lineTo(w + 20, h * 0.41);
    ctx.stroke();
    // Glowing EXIT sign
    const ex = w * 0.36, ey = h * 0.14, ew = w * 0.28, eh = 38;
    const redGlow = ctx.createRadialGradient(w * 0.5, ey + 19, 8, w * 0.5, ey + 19, w * 0.45);
    redGlow.addColorStop(0, "rgba(239,68,68,0.45)");
    redGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = redGlow;
    ctx.fillRect(0, 0, w, h * 0.5);
    ctx.fillStyle = "#2A0A0A";
    ctx.strokeStyle = "#EF4444";
    ctx.lineWidth = 2.5;
    ctx.fillRect(ex, ey, ew, eh);
    ctx.strokeRect(ex, ey, ew, eh);
    ctx.fillStyle = "#FF6B6B";
    ctx.font = "900 20px monospace";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", w * 0.5, ey + 26);
  } else if (!isPoster && locationKey === "BUS_STOP") {
    // Transit shelter glass + blurry headlights + animated rain
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 8;
    ctx.strokeRect(w * 0.06, h * 0.14, w * 0.88, h * 0.56);
    const hl1 = ctx.createRadialGradient(w * 0.22, h * 0.45, 4, w * 0.22, h * 0.45, 65);
    hl1.addColorStop(0, "rgba(253,224,71,0.55)");
    hl1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hl1;
    ctx.fillRect(0, 0, w, h);
    const hl2 = ctx.createRadialGradient(w * 0.82, h * 0.42, 4, w * 0.82, h * 0.42, 55);
    hl2.addColorStop(0, "rgba(239,68,68,0.48)");
    hl2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hl2;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(203,213,225,0.28)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 36; i++) {
      const rx = ((i * 53 + timeSec * 45) % (w + 40)) - 20;
      const ry = ((i * 89 + timeSec * 210) % (h + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 36);
      ctx.stroke();
    }
  } else if (!isPoster && locationKey === "CAFETERIA") {
    // Tall mullioned school windows + pendant lights
    for (let i = 0; i < 3; i++) {
      const wx = w * (0.06 + i * 0.31);
      ctx.fillStyle = hexToRgba(palette.keyLight, 0.18);
      ctx.fillRect(wx, h * 0.13, w * 0.26, h * 0.32);
      ctx.strokeStyle = "#111318";
      ctx.lineWidth = 5;
      ctx.strokeRect(wx, h * 0.13, w * 0.26, h * 0.32);
    }
    // Pendant lamps
    [0.28, 0.72].forEach((px) => {
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * px, 0);
      ctx.lineTo(w * px, h * 0.16);
      ctx.stroke();
      ctx.fillStyle = "#22201E";
      ctx.beginPath();
      ctx.moveTo(w * px - 28, h * 0.19);
      ctx.lineTo(w * px + 28, h * 0.19);
      ctx.lineTo(w * px + 14, h * 0.15);
      ctx.lineTo(w * px - 14, h * 0.15);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    // Volumetric key light & architectural ambiance (used for posters + other sets)
    const keyX =
      palette.atmosphere === "sunset_corridor" || palette.atmosphere === "desk_lamp"
        ? w * 0.78
        : w * 0.5;
    const keyY = palette.atmosphere === "phone_glow" ? h * 0.56 : h * 0.28;
    const keyRad = ctx.createRadialGradient(keyX, keyY, w * 0.04, keyX, keyY, w * 0.85);
    keyRad.addColorStop(0, hexToRgba(palette.keyLight, 0.36));
    keyRad.addColorStop(0.45, hexToRgba(palette.accentGlow, 0.12));
    keyRad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = keyRad;
    ctx.fillRect(0, 0, w, h);

    if (palette.atmosphere === "prom_chandelier" || palette.atmosphere === "desk_lamp") {
      const cone = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, h * 0.85);
      cone.addColorStop(0, hexToRgba(palette.keyLight, 0.4));
      cone.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(w * 0.35, 0);
      ctx.lineTo(w * 0.65, 0);
      ctx.lineTo(w * 0.94, h * 0.85);
      ctx.lineTo(w * 0.06, h * 0.85);
      ctx.closePath();
      ctx.fill();
    } else if (
      palette.atmosphere === "sunset_corridor" ||
      palette.atmosphere === "library_arch"
    ) {
      for (let i = 0; i < 4; i++) {
        const x0 = w * (0.15 + i * 0.24);
        const rg = ctx.createLinearGradient(x0, 0, x0 - w * 0.35, h * 0.85);
        rg.addColorStop(0, hexToRgba(palette.keyLight, 0.18));
        rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0 + w * 0.11, 0);
        ctx.lineTo(x0 - w * 0.22, h * 0.85);
        ctx.lineTo(x0 - w * 0.34, h * 0.85);
        ctx.closePath();
        ctx.fill();
      }
    } else if (palette.atmosphere === "stadium_mist" || locationKey === "BLEACHERS") {
      [0.2, 0.8].forEach((fx) => {
        const g = ctx.createRadialGradient(w * fx, h * 0.16, 4, w * fx, h * 0.16, w * 0.45);
        g.addColorStop(0, "rgba(255,255,255,0.5)");
        g.addColorStop(0.35, hexToRgba(palette.rimLight, 0.2));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
    } else if (palette.atmosphere === "rainy_street" || palette.atmosphere === "window_rain") {
      ctx.strokeStyle = "rgba(226,232,240,0.22)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 28; i++) {
        const rx = ((i * 59 + timeSec * 40) % (w + 40)) - 20;
        const ry = ((i * 97 + timeSec * 180) % (h + 60)) - 30;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 32);
        ctx.stroke();
      }
    }
  }

  // Soft out-of-focus cinematic bokeh orbs
  for (let i = 0; i < 12; i++) {
    const bx = (((i * 73 + 19) % 100) / 100) * w + Math.sin(timeSec * 0.4 + i) * 10;
    const by = (((i * 41 + 11) % 70) / 100) * h + Math.cos(timeSec * 0.3 + i) * 7;
    const br = (0.02 + ((i * 17) % 10) * 0.0055) * w;
    const c = palette.bokehColors[i % 3];
    const bGrad = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    bGrad.addColorStop(0, hexToRgba(c, 0.28));
    bGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Horizontal anamorphic cinema lens flare
  const flareY = h * 0.24;
  const fl = ctx.createLinearGradient(0, flareY, w, flareY);
  fl.addColorStop(0, "rgba(0,0,0,0)");
  fl.addColorStop(0.5, hexToRgba(palette.rimLight, 0.24));
  fl.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fl;
  ctx.fillRect(0, flareY - 1.2, w, 2.4);

  ctx.restore();
}

// ============================================================================
// EXPRESSIVE MULTI-LAYER ILLUSTRATED DRAMA CHARACTER (Graphic-Novel Shading)
// ============================================================================
function drawIllustratedCharacter(
  ctx: CanvasRenderingContext2D,
  opts: {
    cx: number;
    baseY: number;
    scale: number;
    config: AvatarConfig;
    emotion: LineEmotion;
    isSpeaking: boolean;
    talkPhase: number;
    rimColor: string;
    dimFactor: number;
    gazeDir: -1 | 0 | 1;
  }
) {
  const {
    cx,
    baseY,
    scale,
    config,
    emotion,
    isSpeaking,
    talkPhase,
    rimColor,
    dimFactor,
    gazeDir,
  } = opts;

  const skinDark = shadeHex(config.skinTone, 0.76);
  const skinMid = shadeHex(config.skinTone, 0.88);
  const outfitDark = shadeHex(config.outfitColor, 0.68);
  const hairHighlight = shadeHex(config.hairColor, 1.55);

  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  ctx.globalAlpha = dimFactor;

  // Rim spotlight halo behind active speaker
  if (isSpeaking) {
    const aura = ctx.createRadialGradient(0, -155, 16, 0, -155, 145);
    aura.addColorStop(0, hexToRgba(rimColor, 0.34));
    aura.addColorStop(0.6, hexToRgba(config.accentColor, 0.12));
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -155, 145, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Back Hair Volume
  ctx.fillStyle = config.hairColor;
  if (config.hairStyle === "LONG_STRAIGHT" || config.hairStyle === "BRAIDS") {
    ctx.beginPath();
    ctx.moveTo(-72, -195);
    ctx.bezierCurveTo(-84, -120, -82, -45, -68, 22);
    ctx.lineTo(68, 22);
    ctx.bezierCurveTo(82, -45, 84, -120, 72, -195);
    ctx.bezierCurveTo(60, -252, -60, -252, -72, -195);
    ctx.fill();
  } else if (config.hairStyle === "WAVY_BOB") {
    ctx.beginPath();
    ctx.moveTo(-70, -190);
    ctx.bezierCurveTo(-86, -135, -78, -88, -58, -68);
    ctx.lineTo(58, -68);
    ctx.bezierCurveTo(78, -88, 86, -135, 70, -190);
    ctx.bezierCurveTo(58, -248, -58, -248, -70, -190);
    ctx.fill();
  } else if (config.hairStyle === "PONYTAIL") {
    ctx.beginPath();
    ctx.moveTo(52, -210);
    ctx.bezierCurveTo(96, -206, 110, -145, 88, -86);
    ctx.bezierCurveTo(76, -68, 60, -80, 56, -112);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Sculpted Shoulders & Detailed Layered Wardrobe
  ctx.beginPath();
  ctx.moveTo(-116, 42);
  ctx.bezierCurveTo(-108, -24, -76, -58, -32, -68);
  ctx.lineTo(32, -68);
  ctx.bezierCurveTo(76, -58, 108, -24, 116, 42);
  ctx.closePath();
  const torsoGrad = ctx.createLinearGradient(-100, -68, 100, 42);
  torsoGrad.addColorStop(0, config.outfitColor);
  torsoGrad.addColorStop(0.6, config.outfitColor);
  torsoGrad.addColorStop(1, outfitDark);
  ctx.fillStyle = torsoGrad;
  ctx.fill();

  // Wardrobe details
  if (config.outfitStyle === "VARSITY") {
    ctx.fillStyle = "#E6E1D6";
    ctx.beginPath();
    ctx.moveTo(-116, 42);
    ctx.bezierCurveTo(-108, -18, -82, -48, -48, -60);
    ctx.lineTo(-54, 42);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(116, 42);
    ctx.bezierCurveTo(108, -18, 82, -48, 48, -60);
    ctx.lineTo(54, 42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = config.accentColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-26, -68);
    ctx.lineTo(0, -28);
    ctx.lineTo(26, -68);
    ctx.stroke();
  } else if (config.outfitStyle === "BLAZER") {
    ctx.fillStyle = "#F3EFE8";
    ctx.beginPath();
    ctx.moveTo(-28, -68);
    ctx.lineTo(0, -8);
    ctx.lineTo(28, -68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = config.accentColor;
    ctx.fillRect(-5, -52, 10, 40);
    ctx.fillStyle = outfitDark;
    ctx.beginPath();
    ctx.moveTo(-36, -66);
    ctx.lineTo(-6, 4);
    ctx.lineTo(-28, 8);
    ctx.lineTo(-52, -52);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(36, -66);
    ctx.lineTo(6, 4);
    ctx.lineTo(28, 8);
    ctx.lineTo(52, -52);
    ctx.closePath();
    ctx.fill();
  } else if (config.outfitStyle === "FLANNEL") {
    ctx.fillStyle = "#161515";
    ctx.beginPath();
    ctx.moveTo(-24, -68);
    ctx.lineTo(0, -24);
    ctx.lineTo(24, -68);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.34)";
    ctx.lineWidth = 5;
    [-68, -36, 36, 68].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, -56);
      ctx.lineTo(x, 42);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(-98, -14);
    ctx.lineTo(98, -14);
    ctx.stroke();
  } else if (config.outfitStyle === "HOODIE") {
    ctx.strokeStyle = outfitDark;
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-40, -64);
    ctx.quadraticCurveTo(0, -34, 40, -64);
    ctx.stroke();
    ctx.strokeStyle = "#E7E2D8";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-14, -46);
    ctx.lineTo(-16, 4);
    ctx.moveTo(14, -46);
    ctx.lineTo(16, 4);
    ctx.stroke();
  } else if (config.outfitStyle === "TRACK_JACKET") {
    ctx.strokeStyle = "#F5F2EB";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.lineTo(0, 42);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-88, 42);
    ctx.lineTo(-62, -52);
    ctx.moveTo(88, 42);
    ctx.lineTo(62, -52);
    ctx.stroke();
  }

  // 3. Neck & Collarbone Shadow
  ctx.fillStyle = config.skinTone;
  ctx.beginPath();
  ctx.roundRect(-21, -108, 42, 52, 14);
  ctx.fill();
  ctx.fillStyle = skinDark;
  ctx.beginPath();
  ctx.moveTo(-21, -106);
  ctx.quadraticCurveTo(0, -82, 21, -106);
  ctx.lineTo(21, -110);
  ctx.lineTo(-21, -110);
  ctx.closePath();
  ctx.fill();

  // 4. Ears & Optional Earrings
  ctx.fillStyle = config.skinTone;
  ctx.beginPath();
  ctx.ellipse(-61, -154, 10, 16, 0, 0, Math.PI * 2);
  ctx.ellipse(61, -154, 10, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  if (config.earrings) {
    ctx.strokeStyle = "#F5C518";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-62, -138, 5, 0, Math.PI * 2);
    ctx.arc(62, -138, 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. Sculpted Head & Chiaroscuro Cheek Shading
  ctx.beginPath();
  ctx.moveTo(-58, -176);
  ctx.bezierCurveTo(-58, -228, -32, -246, 0, -246);
  ctx.bezierCurveTo(32, -246, 58, -228, 58, -176);
  ctx.bezierCurveTo(58, -124, 34, -92, 0, -92);
  ctx.bezierCurveTo(-34, -92, -58, -124, -58, -176);
  ctx.closePath();
  const faceGrad = ctx.createLinearGradient(-56, -210, 56, -120);
  faceGrad.addColorStop(0, config.skinTone);
  faceGrad.addColorStop(0.62, skinMid);
  faceGrad.addColorStop(1, skinDark);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Subtle rim light along lit cheek & jaw
  ctx.save();
  ctx.strokeStyle = hexToRgba(rimColor, isSpeaking ? 0.85 : 0.45);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-48, -214);
  ctx.bezierCurveTo(-60, -184, -58, -132, -28, -104);
  ctx.stroke();
  ctx.restore();

  // Freckles
  if (config.freckles) {
    ctx.fillStyle = hexToRgba(skinDark, 0.75);
    [
      [-34, -142], [-26, -138], [-38, -135],
      [34, -142], [26, -138], [38, -135],
    ].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 6. Expressive Eyes (iris, pupil, catchlight, emotion lid)
  const eyeH = emotion === "SHOCKED" ? 10 : emotion === "SMUG" ? 6.5 : 8.2;
  const pupilShift = gazeDir * 3.5;
  [-26, 26].forEach((ex) => {
    ctx.fillStyle = "#FBF9F5";
    ctx.beginPath();
    ctx.ellipse(ex, -162, 11.5, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#3A261B";
    ctx.beginPath();
    ctx.arc(ex + pupilShift, -162, 5.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#111010";
    ctx.beginPath();
    ctx.arc(ex + pupilShift, -162, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Specular eye catchlight
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(ex + pupilShift - 2, -164.5, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line
    ctx.strokeStyle = "#141110";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(ex, -162, 11.8, eyeH, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  });

  // 7. Emotion-Driven Eyebrows
  ctx.strokeStyle = config.hairColor;
  ctx.lineWidth = 4.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (emotion === "ANGRY") {
    ctx.moveTo(-42, -183); ctx.lineTo(-12, -173);
    ctx.moveTo(42, -183); ctx.lineTo(12, -173);
  } else if (emotion === "VULNERABLE" || emotion === "SHOCKED") {
    ctx.moveTo(-42, -176); ctx.lineTo(-12, -185);
    ctx.moveTo(42, -176); ctx.lineTo(12, -185);
  } else if (emotion === "SMUG") {
    ctx.moveTo(-42, -179); ctx.lineTo(-12, -180);
    ctx.moveTo(42, -187); ctx.lineTo(12, -178);
  } else {
    ctx.moveTo(-42, -180); ctx.lineTo(-12, -177);
    ctx.moveTo(42, -180); ctx.lineTo(12, -177);
  }
  ctx.stroke();

  // 8. Sculpted Nose Bridge
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -160);
  ctx.lineTo(-3.5, -138);
  ctx.quadraticCurveTo(0, -135, 5, -138);
  ctx.stroke();

  // 9. Animated Expressive Mouth (lip-sync when speaking)
  if (isSpeaking) {
    const openY = 3.5 + Math.abs(Math.sin(talkPhase * Math.PI * 2)) * 7.5;
    ctx.fillStyle = "#481A20";
    ctx.beginPath();
    ctx.ellipse(0, -118, 12.5, openY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2F1416";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (emotion === "SMUG") {
    ctx.strokeStyle = "#4A2324";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-14, -118);
    ctx.quadraticCurveTo(4, -113, 18, -124);
    ctx.stroke();
  } else if (emotion === "SHOCKED") {
    ctx.fillStyle = "#481A20";
    ctx.beginPath();
    ctx.ellipse(0, -116, 8, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (emotion === "ANGRY" || emotion === "VULNERABLE") {
    ctx.strokeStyle = "#4A2324";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-15, -114);
    ctx.quadraticCurveTo(0, -123, 15, -114);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#4A2324";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-14, -118);
    ctx.quadraticCurveTo(0, -116, 14, -119);
    ctx.stroke();
  }

  // Optional Glasses
  if (config.glasses) {
    ctx.strokeStyle = "#181716";
    ctx.lineWidth = 3.2;
    ctx.fillStyle = "rgba(255,255,255,0.09)";
    ctx.beginPath();
    ctx.roundRect(-44, -174, 36, 24, 6);
    ctx.roundRect(8, -174, 36, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -162);
    ctx.lineTo(8, -162);
    ctx.stroke();
  }

  // 10. Front Hair Crown & Highlight Streaks
  ctx.fillStyle = config.hairColor;
  ctx.beginPath();
  if (config.hairStyle === "CURLY_CROP") {
    [
      [-38, -228, 22], [-10, -242, 24], [22, -236, 24],
      [44, -214, 20], [-48, -206, 19],
    ].forEach(([hx, hy, hr]) => {
      ctx.moveTo(hx + hr, hy);
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    });
  } else if (config.hairStyle === "SHORT_FADE") {
    ctx.moveTo(-60, -186);
    ctx.bezierCurveTo(-60, -238, -34, -258, 0, -258);
    ctx.bezierCurveTo(34, -258, 60, -238, 60, -186);
    ctx.bezierCurveTo(50, -210, 32, -220, 8, -222);
    ctx.bezierCurveTo(-20, -222, -46, -212, -60, -186);
  } else {
    ctx.moveTo(-62, -180);
    ctx.bezierCurveTo(-64, -236, -34, -258, 0, -258);
    ctx.bezierCurveTo(36, -258, 64, -236, 62, -180);
    ctx.bezierCurveTo(48, -208, 30, -220, 10, -222);
    ctx.lineTo(-10, -200);
    ctx.lineTo(-6, -222);
    ctx.bezierCurveTo(-30, -216, -48, -204, -62, -180);
  }
  ctx.fill();

  // Subtle hair sheen highlight
  ctx.strokeStyle = hexToRgba(hairHighlight, 0.35);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-36, -232);
  ctx.quadraticCurveTo(0, -244, 34, -228);
  ctx.stroke();

  ctx.restore();
}

// Poster silhouette helper (kept strictly for 2:3 BlinkDrama cover cards)
function drawPosterSilhouette(
  ctx: CanvasRenderingContext2D,
  opts: {
    cx: number;
    baseY: number;
    scale: number;
    facing: "left" | "right" | "front";
    hairVariant: "long" | "short" | "updo" | "wavy";
    rimColor: string;
    keyColor: string;
    fillColor: string;
    rimIntensity: number;
    dimFactor: number;
  }
) {
  const {
    cx,
    baseY,
    scale,
    facing,
    hairVariant,
    rimColor,
    keyColor,
    fillColor,
    rimIntensity,
    dimFactor,
  } = opts;
  ctx.save();
  ctx.translate(cx, baseY);
  const dir = facing === "left" ? -1 : 1;
  ctx.scale(scale * dir, scale);
  ctx.globalAlpha = dimFactor;

  const aura = ctx.createRadialGradient(14, -170, 8, 10, -165, 130);
  aura.addColorStop(0, hexToRgba(rimColor, 0.36 * rimIntensity));
  aura.addColorStop(0.55, hexToRgba(keyColor, 0.14 * rimIntensity));
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(10, -165, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-125, 45);
  ctx.bezierCurveTo(-118, -32, -88, -76, -34, -92);
  ctx.quadraticCurveTo(-22, -108, -24, -132);
  if (hairVariant === "long" || hairVariant === "wavy") {
    ctx.bezierCurveTo(-58, -136, -66, -206, -36, -242);
    ctx.bezierCurveTo(-12, -268, 28, -266, 46, -236);
  } else {
    ctx.bezierCurveTo(-46, -158, -48, -214, -26, -242);
    ctx.bezierCurveTo(-4, -266, 30, -260, 44, -228);
  }
  ctx.quadraticCurveTo(50, -212, 48, -198);
  ctx.lineTo(56, -180);
  ctx.lineTo(48, -173);
  ctx.quadraticCurveTo(52, -165, 46, -158);
  ctx.quadraticCurveTo(46, -144, 34, -138);
  ctx.quadraticCurveTo(24, -132, 22, -118);
  ctx.quadraticCurveTo(26, -98, 42, -90);
  ctx.bezierCurveTo(92, -74, 118, -28, 126, 45);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(58, -240, -70, 20);
  bodyGrad.addColorStop(0, hexToRgba(rimColor, 0.22 * rimIntensity));
  bodyGrad.addColorStop(0.28, fillColor);
  bodyGrad.addColorStop(1, "#040406");
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = hexToRgba(rimColor, 0.92 * rimIntensity);
  ctx.lineWidth = 3.2;
  ctx.shadowColor = rimColor;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(24, -252);
  ctx.quadraticCurveTo(48, -228, 48, -198);
  ctx.lineTo(56, -180);
  ctx.lineTo(48, -173);
  ctx.quadraticCurveTo(52, -165, 46, -158);
  ctx.quadraticCurveTo(46, -144, 34, -138);
  ctx.quadraticCurveTo(24, -124, 36, -94);
  ctx.bezierCurveTo(82, -76, 108, -34, 118, 22);
  ctx.stroke();
  ctx.restore();
}

export function drawCinematicFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  props: {
    posterTheme: PosterThemeKey;
    locationKey?: LocationKey;
    mood?: SceneMood;
    cameraMotion?: CameraMotion;
    emotion?: LineEmotion;
    progress?: number;
    timeSec?: number;
    speakerSlot?: 0 | 1 | -1;
    duoShot?: boolean;
    isTalking?: boolean;
    featuredCharacters?: CharacterDTO[];
    isPoster?: boolean;
  }
) {
  const palette = mediaProvider.getPalette(props.posterTheme);
  const progress = props.progress ?? 0;
  const timeSec = props.timeSec ?? 0;
  const isPoster = Boolean(props.isPoster);

  ctx.save();
  if (!isPoster) {
    // Smooth Ken Burns zoom / pan / handheld camera motion
    let scale = 1.03;
    let tx = 0;
    let ty = 0;
    switch (props.cameraMotion) {
      case "ZOOM_IN":
        scale = 1.01 + progress * 0.11;
        break;
      case "ZOOM_OUT":
        scale = 1.12 - progress * 0.11;
        break;
      case "PAN_LEFT":
        scale = 1.09;
        tx = w * (0.04 - progress * 0.08);
        break;
      case "PAN_RIGHT":
        scale = 1.09;
        tx = w * (-0.04 + progress * 0.08);
        break;
      case "HANDHELD_PUSH":
        scale = 1.03 + progress * 0.09;
        tx = Math.sin(timeSec * 3.0) * 4.5;
        ty = Math.cos(timeSec * 2.3) * 3.5;
        break;
      default:
        scale = 1.02 + progress * 0.05;
    }

    if (props.emotion === "ANGRY" || props.emotion === "SHOCKED") {
      tx += Math.sin(timeSec * 21) * 2.2;
      ty += Math.cos(timeSec * 18) * 1.8;
    }

    ctx.translate(w / 2 + tx, h / 2 + ty);
    ctx.scale(scale, scale);
    ctx.translate(-w / 2, -h / 2);
  }

  // Layer 1-2: Multi-Layer Illustrated Environment
  drawIllustratedEnvironment(
    ctx,
    w,
    h,
    palette,
    timeSec,
    props.locationKey ?? "HALLWAY",
    isPoster
  );

  // Layer 3: Characters
  const baseScale = (w / 320) * (isPoster ? 1.04 : 1.05);
  const baseY = isPoster ? h * 0.92 : h * 0.77;
  const spk = props.speakerSlot ?? -1;

  if (isPoster) {
    // Distinct per-series moody poster cover compositions
    if (
      props.posterTheme === "scholarship_prom" ||
      props.posterTheme === "varsity_broke"
    ) {
      drawPosterSilhouette(ctx, {
        cx: w * 0.5,
        baseY: baseY + 6,
        scale: baseScale * 1.25,
        facing: "front",
        hairVariant: props.posterTheme === "scholarship_prom" ? "long" : "short",
        rimColor: palette.keyLight,
        keyColor: palette.rimLight,
        fillColor: palette.silhouetteTint,
        rimIntensity: 1.35,
        dimFactor: 1,
      });
    } else if (
      props.posterTheme === "stepbrother_secret" ||
      props.posterTheme === "midterm_pills"
    ) {
      drawPosterSilhouette(ctx, {
        cx: w * 0.56,
        baseY: baseY + 12,
        scale: baseScale * 1.26,
        facing: "left",
        hairVariant: props.posterTheme === "midterm_pills" ? "updo" : "short",
        rimColor: palette.rimLight,
        keyColor: palette.keyLight,
        fillColor: palette.silhouetteTint,
        rimIntensity: 1.25,
        dimFactor: 1,
      });
    } else if (props.posterTheme === "two_lines") {
      drawPosterSilhouette(ctx, {
        cx: w * 0.34,
        baseY: baseY + 4,
        scale: baseScale * 1.06,
        facing: "left",
        hairVariant: "long",
        rimColor: palette.keyLight,
        keyColor: palette.rimLight,
        fillColor: palette.silhouetteTint,
        rimIntensity: 1.15,
        dimFactor: 0.96,
      });
      drawPosterSilhouette(ctx, {
        cx: w * 0.68,
        baseY: baseY + 6,
        scale: baseScale * 1.06,
        facing: "right",
        hairVariant: "short",
        rimColor: palette.rimLight,
        keyColor: palette.keyLight,
        fillColor: palette.silhouetteTint,
        rimIntensity: 1.15,
        dimFactor: 0.96,
      });
    } else if (
      props.posterTheme === "group_chat" ||
      props.posterTheme === "valedictorian_blackmail"
    ) {
      drawPosterSilhouette(ctx, {
        cx: w * 0.76,
        baseY: baseY - 22,
        scale: baseScale * 0.74,
        facing: "left",
        hairVariant: "short",
        rimColor: palette.accentGlow,
        keyColor: palette.keyLight,
        fillColor: palette.silhouetteTint,
        rimIntensity: 0.7,
        dimFactor: 0.65,
      });
      drawPosterSilhouette(ctx, {
        cx: w * 0.36,
        baseY: baseY + 14,
        scale: baseScale * 1.24,
        facing: "right",
        hairVariant: "wavy",
        rimColor: palette.keyLight,
        keyColor: palette.rimLight,
        fillColor: palette.silhouetteTint,
        rimIntensity: 1.3,
        dimFactor: 1,
      });
    } else {
      drawPosterSilhouette(ctx, {
        cx: w * 0.28,
        baseY: baseY + 6,
        scale: baseScale * 1.04,
        facing: "right",
        hairVariant: "wavy",
        rimColor: palette.keyLight,
        keyColor: palette.rimLight,
        fillColor: palette.silhouetteTint,
        rimIntensity: 1.15,
        dimFactor: 1,
      });
      drawPosterSilhouette(ctx, {
        cx: w * 0.74,
        baseY: baseY + 4,
        scale: baseScale * 1.06,
        facing: "left",
        hairVariant: "short",
        rimColor: palette.rimLight,
        keyColor: palette.keyLight,
        fillColor: palette.silhouetteTint,
        rimIntensity: 1.15,
        dimFactor: 1,
      });
    }
  } else {
    // 9:16 ILLUSTRATED DRAMA SCENE: Expressive Multi-Layer Characters!
    const chars = props.featuredCharacters ?? [];
    const cfg0 = chars[0]?.avatarConfig ?? FALLBACK_CHAR_CONFIGS[0];
    const cfg1 = chars[1]?.avatarConfig ?? FALLBACK_CHAR_CONFIGS[1];
    const duo = props.duoShot !== false && chars.length !== 1;
    const talkPhase = (timeSec * 3.8) % 1;
    const isTalking = Boolean(props.isTalking);

    if (duo) {
      drawIllustratedCharacter(ctx, {
        cx: w * 0.29,
        baseY: baseY + (spk === 0 ? -8 : 8),
        scale: baseScale * (spk === 0 ? 1.06 : 0.92),
        config: cfg0,
        emotion: spk === 0 ? (props.emotion ?? "TENSE") : "TENSE",
        isSpeaking: isTalking && spk === 0,
        talkPhase,
        rimColor: palette.keyLight,
        dimFactor: spk === 1 ? 0.72 : 1,
        gazeDir: 1,
      });
      drawIllustratedCharacter(ctx, {
        cx: w * 0.73,
        baseY: baseY + (spk === 1 ? -8 : 8),
        scale: baseScale * (spk === 1 ? 1.06 : 0.92),
        config: cfg1,
        emotion: spk === 1 ? (props.emotion ?? "TENSE") : "TENSE",
        isSpeaking: isTalking && spk === 1,
        talkPhase,
        rimColor: palette.rimLight,
        dimFactor: spk === 0 ? 0.72 : 1,
        gazeDir: -1,
      });
    } else {
      drawIllustratedCharacter(ctx, {
        cx: w * 0.5,
        baseY: baseY - 4,
        scale: baseScale * 1.24,
        config: cfg0,
        emotion: props.emotion ?? "TENSE",
        isSpeaking: isTalking,
        talkPhase,
        rimColor: palette.rimLight,
        dimFactor: 1,
        gazeDir: 0,
      });
    }
  }

  ctx.restore();

  // Layer 4: Cinematic Scrim & Vignette
  const scrim = ctx.createLinearGradient(0, 0, 0, h);
  scrim.addColorStop(0, "rgba(5,5,7,0.4)");
  scrim.addColorStop(0.24, "rgba(5,5,7,0)");
  scrim.addColorStop(0.58, "rgba(5,5,7,0.12)");
  scrim.addColorStop(0.8, "rgba(5,5,7,0.78)");
  scrim.addColorStop(1, "rgba(5,5,7,0.96)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, h);

  const vig = ctx.createRadialGradient(w * 0.5, h * 0.44, w * 0.25, w * 0.5, h * 0.46, h * 0.68);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.58)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  if (props.mood === "CLIFFHANGER_RED") {
    const redEdge = ctx.createRadialGradient(w / 2, h / 2, w * 0.22, w / 2, h / 2, h * 0.65);
    redEdge.addColorStop(0, "rgba(0,0,0,0)");
    redEdge.addColorStop(1, "rgba(220,38,38,0.28)");
    ctx.fillStyle = redEdge;
    ctx.fillRect(0, 0, w, h);
  }

  // Layer 5: 35mm Film Grain
  const grain = getGrainCanvas();
  if (grain) {
    const pat = ctx.createPattern(grain, "repeat");
    if (pat) {
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }
}

function splitCoverTitle(title: string): { lead: string; accent: string } {
  const words = title.trim().split(/\s+/);
  if (words.length <= 2) {
    return { lead: words[0] ?? title, accent: words.slice(1).join(" ") };
  }
  const splitIdx = Math.ceil(words.length / 2);
  return {
    lead: words.slice(0, splitIdx).join(" "),
    accent: words.slice(splitIdx).join(" "),
  };
}

export const CinematicArtCanvas: React.FC<CinematicArtCanvasProps> = ({
  variant,
  posterTheme,
  posterUrl = null,
  title = "",
  totalEpisodes = 25,
  badgeTag = null,
  locationKey,
  mood,
  cameraMotion = "ZOOM_IN",
  emotion = "TENSE",
  progress = 0,
  timeSec = 0,
  speakerSlot = -1,
  duoShot = true,
  isTalking = false,
  featuredCharacters,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (variant === "poster" && posterUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = variant === "poster" ? 360 : 540;
    const h = variant === "poster" ? 540 : 960;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    drawCinematicFrame(ctx, w, h, {
      posterTheme,
      locationKey,
      mood,
      cameraMotion,
      emotion,
      progress,
      timeSec,
      speakerSlot,
      duoShot,
      isTalking,
      featuredCharacters,
      isPoster: variant === "poster",
    });
  }, [
    variant,
    posterTheme,
    posterUrl,
    locationKey,
    mood,
    cameraMotion,
    emotion,
    progress,
    timeSec,
    speakerSlot,
    duoShot,
    isTalking,
    featuredCharacters,
  ]);

  if (variant === "scene") {
    return (
      <canvas
        ref={canvasRef}
        className={`block w-full h-full object-cover ${className}`}
      />
    );
  }

  const { lead, accent } = splitCoverTitle(title);

  return (
    <div
      className={`relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#111113] select-none ${className}`}
    >
      {posterUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={posterUrl}
            alt={title}
            className="absolute inset-0 w-full h-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent via-50% to-black/95 pointer-events-none" />
        </>
      ) : (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover transition duration-500 group-hover:scale-105"
        />
      )}

      {badgeTag && (
        <div className="absolute top-1.5 left-1.5 z-10">
          <span
            className={`inline-block rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider shadow ${
              badgeTag === "EXCLUSIVE"
                ? "bg-[#F5C518] text-[#0A0A0A]"
                : badgeTag === "HOT"
                  ? "bg-[#E11D48] text-white"
                  : "bg-[#10B981] text-[#05140E]"
            }`}
          >
            {badgeTag}
          </span>
        </div>
      )}

      <div className="absolute inset-x-2 bottom-6 z-10 pointer-events-none text-center">
        <div className="font-serif-drama text-[13px] leading-[1.08] font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          {lead}
        </div>
        {accent && (
          <div className="font-serif-drama italic text-[13px] leading-[1.08] font-semibold text-[#F5C518] drop-shadow-[0_2px_10px_rgba(0,0,0,0.98)] mt-0.5">
            {accent}
          </div>
        )}
      </div>

      <div className="absolute right-1.5 bottom-1.5 z-10">
        <span className="inline-block rounded bg-black/65 backdrop-blur-sm px-1.5 py-0.5 text-[9px] font-semibold tracking-tight text-white/95">
          Total EP{totalEpisodes}
        </span>
      </div>
    </div>
  );
};
