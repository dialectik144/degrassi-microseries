import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serializeRelationship } from "@/lib/serializers";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: seriesId } = await context.params;
    const body = await request.json();

    if (!body.fromCharId || !body.toCharId || body.fromCharId === body.toCharId) {
      return NextResponse.json(
        { error: "Select two distinct characters for a relationship." },
        { status: 400 }
      );
    }

    const created = await prisma.relationship.upsert({
      where: {
        seriesId_fromCharId_toCharId: {
          seriesId,
          fromCharId: body.fromCharId,
          toCharId: body.toCharId,
        },
      },
      update: {
        status: body.status || "COMPLICATED",
        trustScore: typeof body.trustScore === "number" ? body.trustScore : 0,
        tensionLevel:
          typeof body.tensionLevel === "number" ? body.tensionLevel : 50,
        secretHolder: body.secretHolder || null,
        historyNote: body.historyNote || "Newly formed tension in the hallway.",
      },
      create: {
        seriesId,
        fromCharId: body.fromCharId,
        toCharId: body.toCharId,
        status: body.status || "COMPLICATED",
        trustScore: typeof body.trustScore === "number" ? body.trustScore : 0,
        tensionLevel:
          typeof body.tensionLevel === "number" ? body.tensionLevel : 50,
        secretHolder: body.secretHolder || null,
        historyNote: body.historyNote || "Newly formed tension in the hallway.",
      },
      include: { fromChar: true, toChar: true },
    });

    return NextResponse.json(
      { relationship: serializeRelationship(created) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/series/[id]/relationships failed:", error);
    return NextResponse.json(
      { error: "Failed to save relationship" },
      { status: 500 }
    );
  }
}
