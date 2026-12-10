import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serializeEpisode } from "@/lib/serializers";
import type { SceneDTO } from "@/types/studio";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const scenesInput: SceneDTO[] | undefined = Array.isArray(body.scenes)
      ? body.scenes
      : undefined;

    const totalDuration = scenesInput
      ? Math.round(
          scenesInput.reduce(
            (sum, s) => sum + (Number(s.durationSeconds) || 6),
            0
          )
        )
      : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      if (scenesInput) {
        await tx.scene.deleteMany({ where: { episodeId: id } });
      }

      return tx.episode.update({
        where: { id },
        data: {
          ...(typeof body.title === "string" ? { title: body.title } : {}),
          ...(typeof body.logline === "string" ? { logline: body.logline } : {}),
          ...(typeof body.aPlotTitle === "string"
            ? { aPlotTitle: body.aPlotTitle }
            : {}),
          ...(typeof body.aPlotSummary === "string"
            ? { aPlotSummary: body.aPlotSummary }
            : {}),
          ...(typeof body.aPlotTheme === "string"
            ? { aPlotTheme: body.aPlotTheme }
            : {}),
          ...(typeof body.bPlotTitle === "string"
            ? { bPlotTitle: body.bPlotTitle }
            : {}),
          ...(typeof body.bPlotSummary === "string"
            ? { bPlotSummary: body.bPlotSummary }
            : {}),
          ...(typeof body.coldOpenHook === "string"
            ? { coldOpenHook: body.coldOpenHook }
            : {}),
          ...(typeof body.cliffhanger === "string"
            ? { cliffhanger: body.cliffhanger }
            : {}),
          ...(typeof body.nextEpisodeTease === "string"
            ? { nextEpisodeTease: body.nextEpisodeTease }
            : {}),
          ...(typeof body.status === "string" ? { status: body.status } : {}),
          ...(typeof totalDuration === "number"
            ? { durationSeconds: totalDuration }
            : {}),
          ...(scenesInput
            ? {
                scenes: {
                  create: scenesInput.map((scene, sIdx) => ({
                    sceneOrder: sIdx + 1,
                    beatType: scene.beatType || "A_PLOT",
                    locationKey: scene.locationKey || "HALLWAY",
                    locationTag: scene.locationTag || "MAIN HALLWAY · 12:00 PM",
                    timeOfDay: scene.timeOfDay || "MIDDAY",
                    cameraMotion: scene.cameraMotion || "HANDHELD_PUSH",
                    mood: scene.mood || "FLUORESCENT_TENSE",
                    stageDirection: scene.stageDirection || "",
                    durationSeconds: Math.max(
                      2,
                      Math.min(25, Number(scene.durationSeconds) || 8)
                    ),
                    featuredCharIdsJson: JSON.stringify(
                      Array.isArray(scene.featuredCharIds)
                        ? scene.featuredCharIds
                        : []
                    ),
                    lines: {
                      create: (Array.isArray(scene.lines) ? scene.lines : []).map(
                        (line, lIdx) => ({
                          lineOrder: lIdx + 1,
                          characterId: line.characterId || null,
                          speakerLabel: line.speakerLabel || "SPEAKER",
                          text: line.text || "",
                          emotion: line.emotion || "TENSE",
                          deliveryCue: line.deliveryCue || "",
                        })
                      ),
                    },
                  })),
                },
              }
            : {}),
        },
        include: {
          consequences: true,
          scenes: {
            orderBy: { sceneOrder: "asc" },
            include: { lines: { orderBy: { lineOrder: "asc" } } },
          },
        },
      });
    });

    return NextResponse.json({ episode: serializeEpisode(updated) });
  } catch (error) {
    console.error("PATCH /api/episodes/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to save episode script" },
      { status: 500 }
    );
  }
}
