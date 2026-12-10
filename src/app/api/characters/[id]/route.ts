import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serializeCharacter } from "@/lib/serializers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const updated = await prisma.character.update({
      where: { id },
      data: {
        ...(typeof body.name === "string" ? { name: body.name } : {}),
        ...(typeof body.gradeOrRole === "string"
          ? { gradeOrRole: body.gradeOrRole }
          : {}),
        ...(typeof body.socialCircle === "string"
          ? { socialCircle: body.socialCircle }
          : {}),
        ...(typeof body.flaw === "string" ? { flaw: body.flaw } : {}),
        ...(typeof body.familyPressure === "string"
          ? { familyPressure: body.familyPressure }
          : {}),
        ...(typeof body.baggage === "string" ? { baggage: body.baggage } : {}),
        ...(typeof body.voicePitch === "number"
          ? { voicePitch: body.voicePitch }
          : {}),
        ...(typeof body.voiceRate === "number"
          ? { voiceRate: body.voiceRate }
          : {}),
        ...(body.avatarConfig
          ? { avatarConfigJson: JSON.stringify(body.avatarConfig) }
          : {}),
      },
    });

    return NextResponse.json({ character: serializeCharacter(updated) });
  } catch (error) {
    console.error("PATCH /api/characters/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update character" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.character.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/characters/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete character" },
      { status: 500 }
    );
  }
}
