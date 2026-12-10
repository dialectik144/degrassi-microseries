import type { CharacterDTO, EpisodeDTO } from "@/types/studio";
import { computeEpisodeTimeline, formatTimecode } from "./constants";
import { getMediaServices } from "@/services/media";

/**
 * Zero-cost client-side 9:16 WebM video exporter using HTML5 Canvas + MediaRecorder.
 * Renders the storyboard frames at 720x1280 (smooth 15fps export speed) so users
 * can download a real playable vertical video immediately in Phase 1.
 */
export async function exportEpisodeToWebM(
  seriesTitle: string,
  episode: EpisodeDTO,
  characters: CharacterDTO[],
  onProgress?: (pct: number) => void
): Promise<Blob> {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    throw new Error("MediaRecorder is not supported in this browser.");
  }

  const width = 720;
  const height = 1280;
  const exportFps = 15;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize 2D canvas context.");

  const timeline = computeEpisodeTimeline(episode);
  const charMap = new Map(characters.map((c) => [c.id, c]));
  const imageProvider = getMediaServices().image;

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";

  const stream = canvas.captureStream(exportFps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 2_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error("Video recording failed."));
  });

  recorder.start();

  // Render at 2x realtime step (every 2 Remotion frames = 15fps)
  const step = 2;
  const totalSteps = Math.ceil(timeline.totalFrames / step);

  function wrapLines(text: string, maxWidth: number): string[] {
    const words = text.split(/\s+/);
    const out: string[] = [];
    let current = "";
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx!.measureText(test).width > maxWidth && current) {
        out.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) out.push(current);
    return out;
  }

  for (let s = 0; s < totalSteps; s++) {
    const frame = s * step;
    if (frame >= timeline.outroStartFrame) {
      ctx.fillStyle = "#090808";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#E03E2D";
      ctx.font = "bold 20px monospace";
      ctx.textAlign = "center";
      ctx.fillText("IT GOES THERE", width / 2, height / 2 - 110);

      ctx.fillStyle = "#F5F2EB";
      ctx.font = "900 50px system-ui, sans-serif";
      ctx.fillText(seriesTitle.toUpperCase(), width / 2, height / 2 - 42);

      ctx.fillStyle = "#E03E2D";
      ctx.fillRect(width / 2 - 140, height / 2 - 18, 280, 5);

      ctx.fillStyle = "#BDB8AE";
      ctx.font = "bold 22px monospace";
      ctx.fillText(
        `EPISODE ${episode.episodeNumber} · "${episode.title}"`,
        width / 2,
        height / 2 + 26
      );

      ctx.fillStyle = "#E5A93B";
      ctx.font = "bold 16px monospace";
      ctx.fillText("NEXT EPISODE", width / 2, height / 2 + 95);

      ctx.fillStyle = "#F4F1EA";
      ctx.font = "600 22px system-ui, sans-serif";
      const teaseLines = wrapLines(
        episode.nextEpisodeTease || episode.cliffhanger,
        width - 120
      );
      teaseLines.slice(0, 4).forEach((ln, idx) => {
        ctx.fillText(ln, width / 2, height / 2 + 132 + idx * 30);
      });
    } else {
      const slot =
        timeline.scenes.find((sc) => frame >= sc.startFrame && frame < sc.endFrame) ??
        timeline.scenes[0];
      const palette = imageProvider.resolveStoryboardFrame({
        locationKey: slot.scene.locationKey,
        timeOfDay: slot.scene.timeOfDay,
        mood: slot.scene.mood,
        stageDirection: slot.scene.stageDirection,
        aspectRatio: "9:16",
      }).palette;

      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, palette.skyTop);
      grad.addColorStop(0.65, palette.skyBottom);
      grad.addColorStop(1, "#0B0B0A");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural stripes
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 2;
      for (let x = 60; x < width; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, 180);
        ctx.lineTo(x, 820);
        ctx.stroke();
      }

      // Top HUD
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(14,14,13,0.84)";
      ctx.fillRect(32, 38, width - 64, 52);
      ctx.fillStyle = "#E03E2D";
      ctx.beginPath();
      ctx.arc(58, 64, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F4F1EA";
      ctx.font = "bold 17px monospace";
      ctx.fillText(
        `${seriesTitle.toUpperCase()} · EP 0${episode.episodeNumber}`,
        78,
        70
      );
      ctx.textAlign = "right";
      ctx.fillStyle = "#CFCAC0";
      ctx.fillText(formatTimecode(frame), width - 48, 70);

      // Location Tag
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(14,14,13,0.86)";
      ctx.fillRect(32, 102, width - 64, 44);
      ctx.fillStyle = "#E03E2D";
      ctx.fillRect(32, 102, 6, 44);
      ctx.fillStyle = "#F4F1EA";
      ctx.font = "bold 18px monospace";
      ctx.fillText(slot.scene.locationTag.toUpperCase(), 50, 130);

      // Active line & character portraits (clean stylized busts)
      const activeLineSlot = slot.lineSlots.find(
        (l) => frame >= l.startFrame && frame < l.endFrame
      );
      const activeLine = activeLineSlot?.line ?? slot.lineSlots[0]?.line;
      const featured = slot.scene.featuredCharIds
        .map((id) => charMap.get(id))
        .filter((c): c is CharacterDTO => Boolean(c))
        .slice(0, 2);

      featured.forEach((ch, idx) => {
        const cx =
          featured.length === 1 ? width / 2 : idx === 0 ? width * 0.3 : width * 0.7;
        const cy = 540;
        const isSpeaker = activeLine?.characterId === ch.id;
        ctx.save();
        ctx.globalAlpha = activeLine?.characterId && !isSpeaker ? 0.55 : 1;

        // Aura
        if (isSpeaker) {
          ctx.fillStyle = ch.avatarConfig.accentColor;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.arc(cx, cy, 135, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        // Shoulders
        ctx.fillStyle = ch.avatarConfig.outfitColor;
        ctx.beginPath();
        ctx.arc(cx, cy + 150, 115, Math.PI, 0);
        ctx.fill();
        // Head
        ctx.fillStyle = ch.avatarConfig.skinTone;
        ctx.beginPath();
        ctx.arc(cx, cy - 10, 74, 0, Math.PI * 2);
        ctx.fill();
        // Hair cap
        ctx.fillStyle = ch.avatarConfig.hairColor;
        ctx.beginPath();
        ctx.arc(cx, cy - 28, 76, Math.PI, 0);
        ctx.fill();
        // Name badge
        ctx.fillStyle = isSpeaker ? ch.avatarConfig.accentColor : "#201F1D";
        ctx.fillRect(cx - 75, cy - 125, 150, 32);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 16px monospace";
        ctx.textAlign = "center";
        ctx.fillText(ch.name.split(" ")[0].toUpperCase(), cx, cy - 103);
        ctx.restore();
      });

      // Stage Direction
      if (slot.scene.stageDirection) {
        ctx.fillStyle = "rgba(14,14,13,0.75)";
        ctx.fillRect(36, 810, width - 72, 68);
        ctx.fillStyle = "#CFCAC0";
        ctx.font = "italic 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        const dirLines = wrapLines(slot.scene.stageDirection, width - 108);
        dirLines.slice(0, 2).forEach((ln, idx) => {
          ctx.fillText(ln, width / 2, 838 + idx * 22);
        });
      }

      // Karaoke Caption Box
      if (activeLine) {
        const accent =
          (activeLine.characterId
            ? charMap.get(activeLine.characterId)?.avatarConfig.accentColor
            : "#E03E2D") || "#E03E2D";

        ctx.fillStyle = "rgba(13,13,12,0.92)";
        ctx.fillRect(32, 905, width - 64, 295);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        ctx.strokeRect(32, 905, width - 64, 295);

        ctx.textAlign = "left";
        ctx.fillStyle = "#F4F1EA";
        ctx.font = "900 20px monospace";
        ctx.fillText(activeLine.speakerLabel.toUpperCase(), 58, 945);

        ctx.textAlign = "right";
        ctx.fillStyle = "#E5A93B";
        ctx.font = "bold 16px monospace";
        ctx.fillText(activeLine.emotion, width - 58, 945);

        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 31px system-ui, sans-serif";
        const capLines = wrapLines(activeLine.text, width - 118);
        capLines.slice(0, 4).forEach((ln, idx) => {
          ctx.fillText(ln, 58, 998 + idx * 42);
        });

        if (activeLine.deliveryCue) {
          ctx.fillStyle = "#9E9A90";
          ctx.font = "16px monospace";
          ctx.fillText(`[${activeLine.deliveryCue}]`, 58, 1175);
        }
      }

      // Progress bar
      ctx.fillStyle = "#E03E2D";
      ctx.fillRect(0, height - 8, (frame / timeline.totalFrames) * width, 8);
    }

    if (onProgress && s % 5 === 0) {
      onProgress(Math.round((s / totalSteps) * 100));
    }

    // Pace frames cleanly for MediaRecorder
    await new Promise((r) => setTimeout(r, 1000 / exportFps / 2));
  }

  onProgress?.(100);
  recorder.stop();
  return stopped;
}
