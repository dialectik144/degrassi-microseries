import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getPrismaClient } from "@/lib/prisma";
import { memoryStore } from "@/lib/memory-store";

/**
 * Allows uploading an externally generated MP4/WebM vertical video clip onto any scene.
 * Saves to public/uploads locally, or cleanly encodes as a data URI on Vercel's read-only filesystem.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sceneId } = await context.params;
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an MP4 or WebM video clip to upload." },
        { status: 400 }
      );
    }

    const maxBytes = 25 * 1024 * 1024; // 25MB safety guard
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: "Video clip must be under 25MB." },
        { status: 413 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const mimeType =
      file.type && file.type.startsWith("video/") ? file.type : "video/mp4";
    const ext = mimeType.includes("webm") ? "webm" : "mp4";
    const safeName = `${sceneId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28)}-${Date.now().toString(36)}.${ext}`;

    let videoUrl: string;
    if (process.env.VERCEL === "1") {
      videoUrl = `data:${mimeType};base64,${bytes.toString("base64")}`;
    } else {
      try {
        const uploadDir = path.join(process.cwd(), "public", "uploads");
        await mkdir(uploadDir, { recursive: true });
        await writeFile(path.join(uploadDir, safeName), bytes);
        videoUrl = `/uploads/${safeName}`;
      } catch {
        videoUrl = `data:${mimeType};base64,${bytes.toString("base64")}`;
      }
    }

    const db = getPrismaClient();
    if (db) {
      try {
        await db.scene.update({
          where: { id: sceneId },
          data: { videoUrl },
        });
      } catch {
        // Scene may exist only in memoryStore
      }
    }
    memoryStore.updateSceneMedia(sceneId, { videoUrl });

    return NextResponse.json({ sceneId, videoUrl });
  } catch (error) {
    console.error("POST /api/scenes/[id]/upload-clip failed:", error);
    return NextResponse.json(
      { error: "Failed to upload MP4 clip" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sceneId } = await context.params;
    const db = getPrismaClient();
    if (db) {
      try {
        await db.scene.update({
          where: { id: sceneId },
          data: { videoUrl: null },
        });
      } catch {
        // Scene may exist only in memoryStore
      }
    }
    memoryStore.updateSceneMedia(sceneId, { videoUrl: null });
    return NextResponse.json({ sceneId, videoUrl: null });
  } catch (error) {
    console.error("DELETE /api/scenes/[id]/upload-clip failed:", error);
    return NextResponse.json(
      { error: "Failed to remove MP4 clip" },
      { status: 500 }
    );
  }
}
