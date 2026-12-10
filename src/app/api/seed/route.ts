import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { seedLakehurstTransfer } from "@/services/narrative/lakehurst-seed";
import { getFullSeriesById } from "@/lib/queries";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const forceReset = Boolean(body.forceReset);
    const id = await seedLakehurstTransfer(prisma, forceReset);
    const series = await getFullSeriesById(id);
    return NextResponse.json({ series });
  } catch (error) {
    console.error("POST /api/seed failed:", error);
    return NextResponse.json(
      { error: "Failed to seed sample season" },
      { status: 500 }
    );
  }
}
