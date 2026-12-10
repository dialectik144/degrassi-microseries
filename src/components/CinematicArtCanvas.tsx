"use client";

import React, { useEffect, useRef } from "react";
import {
  mediaProvider,
  type CinematicGradePalette,
} from "@/services/mediaProvider";
import type {
  CameraMotion,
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
  timeSec?: number; // continuous clock for bokeh/rain/shake
  speakerSlot?: 0 | 1 | -1; // -1 none, 0 left, 1 right
  duoShot?: boolean;
  className?: string;
}

// Offscreen 35mm film-grain tile cached once across all canvases for 60fps perf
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
    img.data[i + 3] = 18;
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

/**
 * Draws a sculpted, realistic chiaroscuro portrait silhouette with directional rim light.
 * Zero cartoon faces or stick figures — pure backlit prestige-drama cinematography.
 */
function drawDramaticSilhouette(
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

  // Soft volumetric aura behind shoulders & head
  const aura = ctx.createRadialGradient(14, -170, 8, 10, -165, 130);
  aura.addColorStop(0, hexToRgba(rimColor, 0.36 * rimIntensity));
  aura.addColorStop(0.55, hexToRgba(keyColor, 0.14 * rimIntensity));
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(10, -165, 130, 0, Math.PI * 2);
  ctx.fill();

  // Construct sculpted human head + neck + shoulders path
  const buildBodyPath = () => {
    ctx.beginPath();
    // Left shoulder sweep up to neck
    ctx.moveTo(-125, 45);
    ctx.bezierCurveTo(-118, -32, -88, -76, -34, -92);
    ctx.quadraticCurveTo(-22, -108, -24, -132);

    // Back of head & hair volume
    if (hairVariant === "long") {
      ctx.bezierCurveTo(-58, -136, -64, -206, -36, -242);
      ctx.bezierCurveTo(-12, -268, 28, -266, 46, -236);
    } else if (hairVariant === "updo") {
      ctx.bezierCurveTo(-48, -148, -56, -206, -42, -234);
      ctx.arc(-44, -238, 18, Math.PI * 0.9, Math.PI * 2.1);
      ctx.bezierCurveTo(-10, -266, 28, -262, 46, -232);
    } else if (hairVariant === "wavy") {
      ctx.bezierCurveTo(-56, -120, -68, -196, -38, -238);
      ctx.bezierCurveTo(-10, -268, 30, -264, 48, -230);
    } else {
      ctx.bezierCurveTo(-46, -158, -48, -214, -26, -242);
      ctx.bezierCurveTo(-4, -266, 30, -260, 44, -228);
    }

    // Sculpted facial profile (brow -> nose bridge -> lips -> chin -> jawline)
    if (facing === "front") {
      ctx.bezierCurveTo(54, -202, 54, -166, 42, -140);
      ctx.quadraticCurveTo(32, -124, 24, -120);
    } else {
      // Dramatic 3/4 profile ridge
      ctx.quadraticCurveTo(50, -212, 48, -198); // forehead
      ctx.lineTo(56, -180); // nose tip
      ctx.lineTo(48, -173); // philtrum
      ctx.quadraticCurveTo(52, -165, 46, -158); // lips
      ctx.quadraticCurveTo(46, -144, 34, -138); // chin
      ctx.quadraticCurveTo(24, -132, 22, -118); // throat
    }

    // Front collarbone & right shoulder sweep
    ctx.quadraticCurveTo(26, -98, 42, -90);
    ctx.bezierCurveTo(92, -74, 118, -28, 126, 45);
    ctx.closePath();
  };

  // Fill deep obsidian/tinted body silhouette
  buildBodyPath();
  const bodyGrad = ctx.createLinearGradient(58, -240, -70, 20);
  bodyGrad.addColorStop(0, hexToRgba(rimColor, 0.22 * rimIntensity));
  bodyGrad.addColorStop(0.28, fillColor);
  bodyGrad.addColorStop(1, "#040406");
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Long hair trailing shoulder silhouette layer
  if (hairVariant === "long" || hairVariant === "wavy") {
    ctx.beginPath();
    ctx.moveTo(-48, -190);
    ctx.bezierCurveTo(-76, -130, -74, -40, -56, 20);
    ctx.lineTo(-18, -88);
    ctx.closePath();
    ctx.fillStyle = "#060609";
    ctx.fill();
  }

  // Razor-sharp directional rim light along the front profile & shoulder ridge
  ctx.save();
  ctx.beginPath();
  if (facing === "front") {
    ctx.moveTo(26, -254);
    ctx.bezierCurveTo(54, -222, 56, -168, 38, -134);
    ctx.quadraticCurveTo(28, -112, 46, -88);
    ctx.bezierCurveTo(88, -72, 110, -32, 118, 28);
  } else {
    ctx.moveTo(24, -252);
    ctx.quadraticCurveTo(48, -228, 48, -198);
    ctx.lineTo(56, -180);
    ctx.lineTo(48, -173);
    ctx.quadraticCurveTo(52, -165, 46, -158);
    ctx.quadraticCurveTo(46, -144, 34, -138);
    ctx.quadraticCurveTo(24, -124, 36, -94);
    ctx.bezierCurveTo(82, -76, 108, -34, 118, 22);
  }
  ctx.strokeStyle = hexToRgba(rimColor, 0.92 * rimIntensity);
  ctx.lineWidth = 3.2;
  ctx.shadowColor = rimColor;
  ctx.shadowBlur = 16;
  ctx.stroke();

  // Secondary tight specular highlight
  ctx.strokeStyle = hexToRgba("#FFFFFF", 0.55 * rimIntensity);
  ctx.lineWidth = 1.2;
  ctx.shadowBlur = 4;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawAtmosphericBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: CinematicGradePalette,
  timeSec: number,
  locationKey?: LocationKey
) {
  // 1. Deep multi-stop moody base gradient
  const base = ctx.createLinearGradient(0, 0, w * 0.25, h);
  base.addColorStop(0, palette.bgTop);
  base.addColorStop(0.52, palette.bgMid);
  base.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // 2. Key directional light bloom
  const keyX =
    palette.atmosphere === "sunset_corridor" || palette.atmosphere === "desk_lamp"
      ? w * 0.78
      : w * 0.5;
  const keyY =
    palette.atmosphere === "phone_glow" ? h * 0.56 : h * 0.28;
  const keyRad = ctx.createRadialGradient(keyX, keyY, w * 0.04, keyX, keyY, w * 0.85);
  keyRad.addColorStop(0, hexToRgba(palette.keyLight, 0.34));
  keyRad.addColorStop(0.45, hexToRgba(palette.accentGlow, 0.12));
  keyRad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = keyRad;
  ctx.fillRect(0, 0, w, h);

  // 3. Environment-specific architectural light geometry (subtle, photographic)
  ctx.save();
  const mode = locationKey === "BUS_STOP"
    ? "rainy_street"
    : locationKey === "BLEACHERS"
      ? "stadium_mist"
      : locationKey === "GROUP_CHAT"
        ? "phone_glow"
        : palette.atmosphere;

  if (mode === "sunset_corridor" || mode === "library_arch") {
    // Diagonal volumetric god-rays slicing through shadow
    for (let i = 0; i < 4; i++) {
      const x0 = w * (0.15 + i * 0.24);
      const rayGrad = ctx.createLinearGradient(x0, 0, x0 - w * 0.35, h * 0.85);
      rayGrad.addColorStop(0, hexToRgba(palette.keyLight, 0.16));
      rayGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + w * 0.11, 0);
      ctx.lineTo(x0 - w * 0.22, h * 0.85);
      ctx.lineTo(x0 - w * 0.34, h * 0.85);
      ctx.closePath();
      ctx.fill();
    }
    // Tall shadowed architectural mullions
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = w * 0.018;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo((w / 5) * i, 0);
      ctx.lineTo((w / 5) * i, h * 0.82);
      ctx.stroke();
    }
  } else if (mode === "prom_chandelier") {
    // Overhead crystal golden spotlight cone + sparkling chandelier bokeh
    const cone = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, h * 0.8);
    cone.addColorStop(0, hexToRgba(palette.keyLight, 0.38));
    cone.addColorStop(0.55, hexToRgba(palette.rimLight, 0.12));
    cone.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(w * 0.36, 0);
    ctx.lineTo(w * 0.64, 0);
    ctx.lineTo(w * 0.94, h * 0.85);
    ctx.lineTo(w * 0.06, h * 0.85);
    ctx.closePath();
    ctx.fill();
  } else if (mode === "phone_glow") {
    // Cool smartphone screen uplight + perspective locker shadows
    for (let i = 0; i < 6; i++) {
      const lx = (w / 6) * i;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.22)";
      ctx.fillRect(lx, h * 0.12, w / 6 - 3, h * 0.65);
    }
    const uplight = ctx.createRadialGradient(w * 0.5, h * 0.62, 6, w * 0.5, h * 0.55, w * 0.55);
    uplight.addColorStop(0, hexToRgba("#38BDF8", 0.42));
    uplight.addColorStop(0.5, hexToRgba("#2563EB", 0.14));
    uplight.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = uplight;
    ctx.fillRect(0, 0, w, h);
  } else if (mode === "stadium_mist") {
    // Dual blinding stadium floodlights + atmospheric fog band
    [0.2, 0.8].forEach((fx) => {
      const g = ctx.createRadialGradient(w * fx, h * 0.16, 4, w * fx, h * 0.16, w * 0.46);
      g.addColorStop(0, "rgba(255,255,255,0.52)");
      g.addColorStop(0.35, hexToRgba(palette.rimLight, 0.22));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  } else if (mode === "rainy_street" || mode === "window_rain") {
    // Diagonal shimmering rain streaks
    ctx.strokeStyle = hexToRgba("#E2E8F0", 0.22);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 34; i++) {
      const rx = ((i * 59 + timeSec * 42) % (w + 60)) - 30;
      const ry = ((i * 97 + timeSec * 190) % (h + 80)) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 34);
      ctx.stroke();
    }
  } else if (mode === "rooftop_dusk") {
    // Horizon city skyline silhouette + glowing distant windows
    ctx.fillStyle = "rgba(6,6,10,0.8)";
    const heights = [0.22, 0.34, 0.28, 0.42, 0.25, 0.36, 0.3, 0.19];
    const bw = w / heights.length;
    heights.forEach((bh, idx) => {
      const top = h * (0.76 - bh * 0.45);
      ctx.fillRect(idx * bw - 1, top, bw + 2, h - top);
    });
  } else if (mode === "desk_lamp") {
    // Sharp tungsten lamp cone in pitch black room
    const cone = ctx.createLinearGradient(w * 0.78, h * 0.14, w * 0.38, h * 0.85);
    cone.addColorStop(0, hexToRgba("#FBBF24", 0.42));
    cone.addColorStop(0.6, hexToRgba("#F97316", 0.12));
    cone.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(w * 0.72, h * 0.12);
    ctx.lineTo(w * 0.86, h * 0.16);
    ctx.lineTo(w * 0.95, h * 0.85);
    ctx.lineTo(w * 0.08, h * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 4. Floating out-of-focus cinematic bokeh orbs
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const seedX = ((i * 73 + 19) % 100) / 100;
    const seedY = ((i * 41 + 11) % 72) / 100;
    const driftX = Math.sin(timeSec * 0.35 + i * 1.4) * w * 0.025;
    const driftY = Math.cos(timeSec * 0.28 + i * 0.9) * h * 0.015;
    const bx = seedX * w + driftX;
    const by = seedY * h + driftY;
    const br = (0.022 + ((i * 17) % 10) * 0.0065) * w;
    const color = palette.bokehColors[i % 3];
    const bGrad = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    bGrad.addColorStop(0, hexToRgba(color, 0.32));
    bGrad.addColorStop(0.6, hexToRgba(color, 0.09));
    bGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Horizontal anamorphic cinema lens flare streak
  ctx.save();
  const flareY = h * 0.27;
  const flare = ctx.createLinearGradient(0, flareY, w, flareY);
  flare.addColorStop(0, "rgba(0,0,0,0)");
  flare.addColorStop(0.45, hexToRgba(palette.rimLight, 0.24));
  flare.addColorStop(0.55, "rgba(255,255,255,0.34)");
  flare.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = flare;
  ctx.fillRect(0, flareY - 1.5, w, 3);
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
    isPoster?: boolean;
  }
) {
  const palette = mediaProvider.getPalette(props.posterTheme);
  const progress = props.progress ?? 0;
  const timeSec = props.timeSec ?? 0;
  const isPoster = Boolean(props.isPoster);

  // Camera transform for 9:16 animated scenes
  ctx.save();
  if (!isPoster) {
    let scale = 1.03;
    let tx = 0;
    let ty = 0;
    switch (props.cameraMotion) {
      case "ZOOM_IN":
        scale = 1.01 + progress * 0.1;
        break;
      case "ZOOM_OUT":
        scale = 1.11 - progress * 0.1;
        break;
      case "PAN_LEFT":
        scale = 1.08;
        tx = w * (0.035 - progress * 0.07);
        break;
      case "PAN_RIGHT":
        scale = 1.08;
        tx = w * (-0.035 + progress * 0.07);
        break;
      case "HANDHELD_PUSH":
        scale = 1.03 + progress * 0.08;
        tx = Math.sin(timeSec * 3.1) * 4;
        ty = Math.cos(timeSec * 2.4) * 3;
        break;
      default:
        scale = 1.01 + progress * 0.04;
    }

    // Subtle micro-shake on high-drama beats
    if (props.emotion === "ANGRY" || props.emotion === "SHOCKED") {
      tx += Math.sin(timeSec * 22) * 2.5;
      ty += Math.cos(timeSec * 19) * 2.0;
    }

    ctx.translate(w / 2 + tx, h / 2 + ty);
    ctx.scale(scale, scale);
    ctx.translate(-w / 2, -h / 2);
  }

  // Layer 1-3: Atmospheric backdrop + architectural light + bokeh
  drawAtmosphericBackdrop(ctx, w, h, palette, timeSec, props.locationKey);

  // Layer 4: Foreground dramatic chiaroscuro silhouettes with distinct framing per poster theme
  const baseScale = (w / 320) * (isPoster ? 1.04 : 1.12);
  const baseY = isPoster ? h * 0.92 : h * 0.78;
  const duo = props.duoShot !== false;
  const spk = props.speakerSlot ?? -1;

  if (isPoster) {
    switch (props.posterTheme) {
      case "group_chat":
        // Dramatic solo close-up looking down toward glowing phone light + shadowed eavesdropper behind
        drawDramaticSilhouette(ctx, {
          cx: w * 0.76,
          baseY: baseY - 22,
          scale: baseScale * 0.72,
          facing: "left",
          hairVariant: "short",
          rimColor: palette.accentGlow,
          keyColor: palette.keyLight,
          fillColor: palette.silhouetteTint,
          rimIntensity: 0.65,
          dimFactor: 0.62,
        });
        drawDramaticSilhouette(ctx, {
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
        break;

      case "scholarship_prom":
        // Iconic centered solitary figure bathed in golden prom spotlight
        drawDramaticSilhouette(ctx, {
          cx: w * 0.5,
          baseY: baseY + 8,
          scale: baseScale * 1.26,
          facing: "front",
          hairVariant: "long",
          rimColor: palette.keyLight,
          keyColor: palette.rimLight,
          fillColor: palette.silhouetteTint,
          rimIntensity: 1.35,
          dimFactor: 1,
        });
        break;

      case "stepbrother_secret":
        // Noir over-the-shoulder profile in rainy alley
        drawDramaticSilhouette(ctx, {
          cx: w * 0.58,
          baseY: baseY + 12,
          scale: baseScale * 1.28,
          facing: "left",
          hairVariant: "short",
          rimColor: palette.rimLight,
          keyColor: palette.keyLight,
          fillColor: palette.silhouetteTint,
          rimIntensity: 1.25,
          dimFactor: 1,
        });
        break;

      case "midterm_pills":
        // High-tension looming shadow behind seated/lower solo profile under desk lamp
        drawDramaticSilhouette(ctx, {
          cx: w * 0.44,
          baseY: baseY + 24,
          scale: baseScale * 1.18,
          facing: "right",
          hairVariant: "updo",
          rimColor: palette.keyLight,
          keyColor: palette.rimLight,
          fillColor: palette.silhouetteTint,
          rimIntensity: 1.25,
          dimFactor: 1,
        });
        break;

      case "two_lines":
        // Back-to-back estranged lovers facing opposite edges in rain
        drawDramaticSilhouette(ctx, {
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
        drawDramaticSilhouette(ctx, {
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
        break;

      case "valedictorian_blackmail":
        // Power-play framing: looming foreground villain on right, smaller target in midground left
        drawDramaticSilhouette(ctx, {
          cx: w * 0.28,
          baseY: baseY - 26,
          scale: baseScale * 0.78,
          facing: "right",
          hairVariant: "wavy",
          rimColor: palette.rimLight,
          keyColor: palette.keyLight,
          fillColor: palette.silhouetteTint,
          rimIntensity: 0.8,
          dimFactor: 0.75,
        });
        drawDramaticSilhouette(ctx, {
          cx: w * 0.68,
          baseY: baseY + 22,
          scale: baseScale * 1.3,
          facing: "left",
          hairVariant: "updo",
          rimColor: palette.keyLight,
          keyColor: palette.rimLight,
          fillColor: palette.silhouetteTint,
          rimIntensity: 1.3,
          dimFactor: 1,
        });
        break;

      case "varsity_broke":
        // Isolated centered athlete silhouette under blinding stadium floodlights
        drawDramaticSilhouette(ctx, {
          cx: w * 0.5,
          baseY: baseY + 6,
          scale: baseScale * 1.25,
          facing: "front",
          hairVariant: "short",
          rimColor: palette.keyLight,
          keyColor: palette.rimLight,
          fillColor: palette.silhouetteTint,
          rimIntensity: 1.35,
          dimFactor: 1,
        });
        break;

      case "evicted_prom":
        // Dramatic wide-shoulder couple silhouette overlooking the twilight skyline
        drawDramaticSilhouette(ctx, {
          cx: w * 0.37,
          baseY: baseY + 12,
          scale: baseScale * 0.96,
          facing: "right",
          hairVariant: "long",
          rimColor: palette.keyLight,
          keyColor: palette.rimLight,
          fillColor: palette.silhouetteTint,
          rimIntensity: 1.2,
          dimFactor: 1,
        });
        drawDramaticSilhouette(ctx, {
          cx: w * 0.64,
          baseY: baseY + 14,
          scale: baseScale * 0.92,
          facing: "left",
          hairVariant: "short",
          rimColor: palette.rimLight,
          keyColor: palette.keyLight,
          fillColor: palette.silhouetteTint,
          rimIntensity: 1.05,
          dimFactor: 0.9,
        });
        break;

      case "lakehurst_transfer":
      default:
        // Classic confrontational twin face-off in golden corridor
        drawDramaticSilhouette(ctx, {
          cx: w * 0.27,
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
        drawDramaticSilhouette(ctx, {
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
        break;
    }
  } else if (duo) {
    // 9:16 Scene Two-Shot with active speaker depth parallax & rim boost
    drawDramaticSilhouette(ctx, {
      cx: w * 0.29,
      baseY: baseY + (spk === 0 ? -8 : 6),
      scale: baseScale * (spk === 0 ? 1.08 : 0.95),
      facing: "right",
      hairVariant:
        props.posterTheme === "scholarship_prom" ||
        props.posterTheme === "two_lines"
          ? "long"
          : "wavy",
      rimColor: palette.keyLight,
      keyColor: palette.rimLight,
      fillColor: palette.silhouetteTint,
      rimIntensity: spk === 0 ? 1.3 : spk === 1 ? 0.6 : 1.0,
      dimFactor: spk === 1 ? 0.68 : 1,
    });

    drawDramaticSilhouette(ctx, {
      cx: w * 0.75,
      baseY: baseY + (spk === 1 ? -10 : 4),
      scale: baseScale * (spk === 1 ? 1.1 : 0.96),
      facing: "left",
      hairVariant:
        props.posterTheme === "midterm_pills" ||
        props.posterTheme === "valedictorian_blackmail"
          ? "updo"
          : "short",
      rimColor: palette.rimLight,
      keyColor: palette.keyLight,
      fillColor: palette.silhouetteTint,
      rimIntensity: spk === 1 ? 1.3 : spk === 0 ? 0.6 : 1.0,
      dimFactor: spk === 0 ? 0.68 : 1,
    });
  } else {
    // 9:16 Solo Dramatic Close-Up
    drawDramaticSilhouette(ctx, {
      cx: w * 0.52,
      baseY: baseY - 6,
      scale: baseScale * 1.2,
      facing: "right",
      hairVariant: "wavy",
      rimColor: palette.rimLight,
      keyColor: palette.keyLight,
      fillColor: palette.silhouetteTint,
      rimIntensity: 1.25,
      dimFactor: 1,
    });
  }

  ctx.restore();

  // Layer 5: Deep moody cinematic scrim & radial edge vignette
  const scrim = ctx.createLinearGradient(0, 0, 0, h);
  scrim.addColorStop(0, "rgba(5,5,7,0.42)");
  scrim.addColorStop(0.24, "rgba(5,5,7,0)");
  scrim.addColorStop(0.56, "rgba(5,5,7,0.14)");
  scrim.addColorStop(0.78, "rgba(5,5,7,0.78)");
  scrim.addColorStop(1, "rgba(5,5,7,0.96)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, h);

  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.44,
    w * 0.25,
    w * 0.5,
    h * 0.46,
    h * 0.68
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.62)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Red tension edge tint on cliffhanger mood
  if (props.mood === "CLIFFHANGER_RED") {
    const redEdge = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, h * 0.65);
    redEdge.addColorStop(0, "rgba(0,0,0,0)");
    redEdge.addColorStop(1, "rgba(220,38,38,0.28)");
    ctx.fillStyle = redEdge;
    ctx.fillRect(0, 0, w, h);
  }

  // Layer 6: Subtle 35mm film grain texture
  const grain = getGrainCanvas();
  if (grain) {
    const pat = ctx.createPattern(grain, "repeat");
    if (pat) {
      ctx.save();
      ctx.globalAlpha = 0.65;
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

      {/* Top-Left Subtle Drama Tag (HOT / NEW / EXCLUSIVE) */}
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

      {/* Bottom-Third High-Contrast Mixed-Weight Cover Title Overlay */}
      <div className="absolute inset-x-2 bottom-6 z-10 pointer-events-none text-center">
        <div
          className="font-serif-drama text-[13px] leading-[1.08] font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
        >
          {lead}
        </div>
        {accent && (
          <div className="font-serif-drama italic text-[13px] leading-[1.08] font-semibold text-[#F5C518] drop-shadow-[0_2px_10px_rgba(0,0,0,0.98)] mt-0.5">
            {accent}
          </div>
        )}
      </div>

      {/* Bottom-Right White Total EP Badge */}
      <div className="absolute right-1.5 bottom-1.5 z-10">
        <span className="inline-block rounded bg-black/65 backdrop-blur-sm px-1.5 py-0.5 text-[9px] font-semibold tracking-tight text-white/95">
          Total EP{totalEpisodes}
        </span>
      </div>
    </div>
  );
};
