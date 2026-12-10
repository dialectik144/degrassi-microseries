import type { CharacterDTO, EpisodeDTO } from "@/types/studio";
import type { IVideoProvider, VideoExportBundle } from "./types";

export class RemotionVideoProvider implements IVideoProvider {
  readonly name = "Remotion 9:16 Vertical Composition (1080x1920 @ 30fps)";
  readonly isPaid = false;

  buildRemotionRenderBundle(
    seriesTitle: string,
    episode: EpisodeDTO,
    characters: CharacterDTO[]
  ): VideoExportBundle {
    const slug = `${seriesTitle}-ep${episode.episodeNumber}-${episode.title}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const payload = {
      schemaVersion: "degrassigen.render.v1",
      compositionId: "DegrassiEpisode9x16",
      width: 1080,
      height: 1920,
      fps: 30,
      totalDurationSeconds: episode.scenes.reduce(
        (sum, s) => sum + s.durationSeconds,
        0
      ),
      phase: "PHASE_1_PROCEDURAL",
      seriesTitle,
      episode,
      characters,
      phase2Hooks: {
        imageProvider: "swap_with_flux_or_openai",
        voiceProvider: "swap_with_elevenlabs",
        videoProvider: "swap_with_remotion_lambda_or_veo",
      },
    };

    return {
      provider: this.name,
      format: "remotion-json",
      filename: `${slug}-remotion-bundle.json`,
      mimeType: "application/json",
      content: JSON.stringify(payload, null, 2),
    };
  }

  buildFountainScript(
    seriesTitle: string,
    episode: EpisodeDTO
  ): VideoExportBundle {
    const slug = `${seriesTitle}-ep${episode.episodeNumber}-${episode.title}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const lines: string[] = [
      `Title: ${seriesTitle.toUpperCase()} — EPISODE ${episode.episodeNumber}: "${episode.title.toUpperCase()}"`,
      `Format: 60s Vertical Micro-Series (9:16)`,
      `A-Plot: ${episode.aPlotTitle} (${episode.aPlotTheme})`,
      `B-Plot: ${episode.bPlotTitle}`,
      ``,
      `===`,
      ``,
    ];

    let elapsed = 0;
    for (const scene of episode.scenes) {
      const startSec = elapsed.toFixed(1);
      const endSec = (elapsed + scene.durationSeconds).toFixed(1);
      elapsed += scene.durationSeconds;

      lines.push(
        `INT./EXT. ${scene.locationTag.toUpperCase()} [${scene.beatType} · ${startSec}s–${endSec}s · ${scene.cameraMotion}]`
      );
      lines.push(``);
      lines.push(scene.stageDirection);
      lines.push(``);

      for (const dl of scene.lines) {
        lines.push(`    ${dl.speakerLabel.toUpperCase()}`);
        if (dl.deliveryCue) {
          lines.push(`    (${dl.emotion.toLowerCase()} — ${dl.deliveryCue})`);
        }
        lines.push(`  ${dl.text}`);
        lines.push(``);
      }
    }

    lines.push(`SMASH CUT TO BLACK.`);
    lines.push(``);
    lines.push(`> NEXT EPISODE: ${episode.nextEpisodeTease} <`);

    if (episode.consequences.length > 0) {
      lines.push(``);
      lines.push(`/* SERIALIZED CONSEQUENCES CARRIED FORWARD:`);
      for (const c of episode.consequences) {
        lines.push(
          ` * ${c.fromCharName} -> ${c.toCharName}: Trust ${c.trustDelta >= 0 ? "+" : ""}${c.trustDelta} (${c.previousStatus} -> ${c.newStatus}) — ${c.summary}`
        );
      }
      lines.push(` */`);
    }

    return {
      provider: this.name,
      format: "fountain-script",
      filename: `${slug}.fountain`,
      mimeType: "text/plain;charset=utf-8",
      content: lines.join("\n"),
    };
  }
}
