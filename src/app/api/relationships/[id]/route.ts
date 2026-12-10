import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { serializeRelationship } from "@/lib/serializers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const db = getPrismaClient();
    if (db) {
      try {
        const updated = await db.relationship.update({
          where: { id },
          data: {
            ...(typeof body.status === "string" ? { status: body.status } : {}),
            ...(typeof body.trustScore === "number"
              ? {
                  trustScore: Math.max(
                    -100,
                    Math.min(100, Math.round(body.trustScore))
                  ),
                }
              : {}),
            ...(typeof body.tensionLevel === "number"
              ? {
                  tensionLevel: Math.max(
                    0,
                    Math.min(100, Math.round(body.tensionLevel))
                  ),
                }
              : {}),
            ...(body.secretHolder !== undefined
              ? { secretHolder: body.secretHolder || null }
              : {}),
            ...(typeof body.historyNote === "string"
              ? { historyNote: body.historyNote }
              : {}),
          },
          include: { fromChar: true, toChar: true },
        });

        return NextResponse.json({
          relationship: serializeRelationship(updated),
        });
      } catch (dbErr) {
        console.warn("PATCH /api/relationships/[id] DB fallback:", dbErr);
      }
    }

    return NextResponse.json({
      relationship: { id, ...body },
      mode: "memory",
    });
  } catch (error) {
    console.error("PATCH /api/relationships/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update relationship" },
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
    const db = getPrismaClient();
    if (db) {
      try {
        await db.relationship.delete({ where: { id } });
      } catch {
        // Relationship may exist only in memory store
      }
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/relationships/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete relationship" },
      { status: 500 }
    );
  }
}
