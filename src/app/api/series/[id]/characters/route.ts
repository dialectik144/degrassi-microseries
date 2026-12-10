import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_AVATAR_CONFIG, serializeCharacter } from "@/lib/serializers";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: seriesId } = await context.params;
    const body = await request.json();

    const created = await prisma.character.create({
      data: {
        seriesId,
        name: body.name || "New Transfer Student",
        gradeOrRole: body.gradeOrRole || "Grade 11 · New Transfer",
        socialCircle: body.socialCircle || "Outsiders",
        flaw:
          body.flaw ||
          "Keeps people at arm's length until they feel cornered.",
        familyPressure:
          body.familyPressure ||
          "Balancing part-time shifts with keeping a spot on the roster.",
        baggage:
          body.baggage || "Left their previous school mid-semester without explanation.",
        voicePitch: typeof body.voicePitch === "number" ? body.voicePitch : 1.0,
        voiceRate: typeof body.voiceRate === "number" ? body.voiceRate : 1.04,
        avatarConfigJson: JSON.stringify(
          body.avatarConfig ?? DEFAULT_AVATAR_CONFIG
        ),
      },
    });

    return NextResponse.json(
      { character: serializeCharacter(created) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/series/[id]/characters failed:", error);
    return NextResponse.json(
      { error: "Failed to create character" },
      { status: 500 }
    );
  }
}
