import { GoogleGenAI, Type } from "@google/genai";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import type {
  BeatType,
  CameraMotion,
  LineEmotion,
  LocationKey,
  PosterThemeKey,
  SceneMood,
} from "@/types/studio";
import { createGeneratedSeries } from "./narrative/generator";
import { DEFAULT_AVATAR_CONFIG } from "@/lib/serializers";

export const AI_MODELS = {
  script: "gemini-2.5-flash",
  image: "imagen-3.0-generate-002",
  video: "gemini-omni-1.2-flash",
} as const;

export interface GenerateSeriesPipelineInput {
  premise: string;
  title?: string;
  setting?: string;
  themes?: string[];
  posterTheme?: PosterThemeKey;
  episodeCount?: number; // playable episodes to generate (default 3, max 5)
  totalEpisodes?: number; // catalog total listed episodes (e.g. 25)
  generateVideos?: boolean; // Full AI Video Mode via gemini-omni-1.2-flash
  maxVideoScenes?: number; // default 4 (Episode 1's 4 scenes) for low cost
}

export interface PipelineStepReport {
  mode: "google_genai" | "procedural_fallback";
  script: "gemini-2.5-flash" | "procedural_fallback";
  poster: "imagen-3.0-generate-002" | "procedural_fallback";
  portraits: "imagen-3.0-generate-002" | "partial_imagen" | "procedural_fallback";
  videos:
    | "gemini-omni-1.2-flash"
    | "partial_omni"
    | "skipped"
    | "procedural_fallback";
  generatedVideoCount: number;
  notes: string[];
}

interface GeminiCharacterOut {
  name: string;
  age: number;
  role: string;
  flaw: string;
  familyPressure: string;
  baggage: string;
  visualDescription: string;
}

interface GeminiSceneOut {
  sceneOrder: number;
  beatType: BeatType;
  locationKey: LocationKey;
  locationTag: string;
  cameraMotion: CameraMotion;
  mood: SceneMood;
  visualPrompt: string;
  stageDirection: string;
  speakerName: string;
  dialogue: string;
  emotion: LineEmotion;
  cliffhangerHook: string;
}

interface GeminiEpisodeOut {
  episodeNumber: number;
  title: string;
  aPlotTitle: string;
  aPlotSummary: string;
  bPlotTitle: string;
  bPlotSummary: string;
  cliffhangerHook: string;
  scenes: GeminiSceneOut[];
}

interface GeminiSeriesScriptOut {
  title: string;
  themeTag: string;
  synopsis: string;
  characters: GeminiCharacterOut[];
  episodes: GeminiEpisodeOut[];
}

export function hasGeminiApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 42) || "drama"
  );
}

async function saveGeneratedAsset(
  folderSlug: string,
  filename: string,
  bytes: Buffer,
  mimeType = "image/png"
): Promise<string> {
  // Vercel serverless functions have a read-only deployment filesystem (EROFS).
  // Try saving to public/generated locally, and gracefully fall back to a data URI on Vercel.
  if (process.env.VERCEL === "1") {
    return `data:${mimeType};base64,${bytes.toString("base64")}`;
  }
  try {
    const dir = path.join(process.cwd(), "public", "generated", folderSlug);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), bytes);
    return `/generated/${folderSlug}/${filename}`;
  } catch {
    return `data:${mimeType};base64,${bytes.toString("base64")}`;
  }
}

function pickPosterTheme(themeTag: string, requested?: PosterThemeKey): PosterThemeKey {
  if (requested) return requested;
  const low = themeTag.toLowerCase();
  if (low.includes("prom") || low.includes("class")) return "scholarship_prom";
  if (low.includes("family") || low.includes("step")) return "stepbrother_secret";
  if (low.includes("pill") || low.includes("substance")) return "midterm_pills";
  if (low.includes("blackmail") || low.includes("academic")) return "valedictorian_blackmail";
  if (low.includes("toxic") || low.includes("varsity")) return "varsity_broke";
  if (low.includes("crisis") || low.includes("pregnan")) return "two_lines";
  if (low.includes("evict") || low.includes("fall")) return "evicted_prom";
  return "group_chat";
}

function sanitizeLocationKey(raw: string): LocationKey {
  const allowed: LocationKey[] = [
    "HALLWAY",
    "MEDIA_LAB",
    "CAFETERIA",
    "BLEACHERS",
    "LOCKER_ROOM",
    "STAIRWELL",
    "GROUP_CHAT",
    "BAND_ROOM",
    "BUS_STOP",
    "COUNSELOR_OFFICE",
  ];
  const up = (raw || "").toUpperCase() as LocationKey;
  return allowed.includes(up) ? up : "HALLWAY";
}

function sanitizeCameraMotion(raw: string): CameraMotion {
  const allowed: CameraMotion[] = [
    "PAN_LEFT",
    "PAN_RIGHT",
    "ZOOM_IN",
    "ZOOM_OUT",
    "HANDHELD_PUSH",
    "STATIC_TENSION",
  ];
  const up = (raw || "").toUpperCase() as CameraMotion;
  return allowed.includes(up) ? up : "HANDHELD_PUSH";
}

function sanitizeMood(raw: string): SceneMood {
  const allowed: SceneMood[] = [
    "FLUORESCENT_TENSE",
    "WARM_AWKWARD",
    "COLD_EXPOSURE",
    "LOCKER_SHADOW",
    "GROUP_CHAT_GLOW",
    "CLIFFHANGER_RED",
  ];
  const up = (raw || "").toUpperCase() as SceneMood;
  return allowed.includes(up) ? up : "FLUORESCENT_TENSE";
}

function sanitizeEmotion(raw: string): LineEmotion {
  const allowed: LineEmotion[] = [
    "TENSE",
    "DEFENSIVE",
    "VULNERABLE",
    "ANGRY",
    "SMUG",
    "SHOCKED",
    "WHISPER",
    "AWKWARD",
  ];
  const up = (raw || "").toUpperCase() as LineEmotion;
  return allowed.includes(up) ? up : "TENSE";
}

function sanitizeBeatType(raw: string, idx: number, total: number): BeatType {
  if (idx === 0) return "COLD_OPEN";
  if (idx === total - 1) return "CLIFFHANGER";
  const allowed: BeatType[] = [
    "COLD_OPEN",
    "A_PLOT",
    "B_PLOT",
    "CONVERGENCE",
    "CLIFFHANGER",
  ];
  const up = (raw || "").toUpperCase() as BeatType;
  return allowed.includes(up) ? up : idx === 1 ? "A_PLOT" : "B_PLOT";
}

// ============================================================================
// STEP 1: Gemini 2.5 Flash — Degrassi-Style Structured JSON Drama Script
// ============================================================================
async function generateDramaScriptWithGemini(
  ai: GoogleGenAI,
  input: GenerateSeriesPipelineInput
): Promise<GeminiSeriesScriptOut> {
  const epCount = Math.max(1, Math.min(5, input.episodeCount ?? 3));
  const setting = input.setting || "Public High School";
  const themesText =
    input.themes && input.themes.length > 0
      ? input.themes.join(", ")
      : "betrayal, class divide, leaked secrets, family fallout";

  const prompt = `You are a prestige showrunner writing a grounded, serialized vertical micro-drama modeled after "Degrassi: The Next Generation" for a BlinkDrama-style mobile streaming app.

Premise: "${input.premise}"
${input.title ? `Preferred Title: "${input.title}"` : ""}
Setting: ${setting}
Core Real-Life Themes: ${themesText}
Playable Episodes to Write: ${epCount}

STORYTELLING RULES:
- Grounded, emotionally raw, high-stakes human drama (NO cartoon tropes, NO supernatural gimmicks).
- Create exactly 3 recurring characters with messy human flaws, real family/financial pressure, and ongoing baggage.
- For EVERY character, write a hyper-specific "visualDescription" locking their exact ethnicity, age (17-20), hairstyle/color, distinctive facial features, and exact signature wardrobe so image/video models keep them 100% consistent across scenes.
- Write ${epCount} serialized episodes where Episode 2+ permanently carry the emotional fallout from Episode 1.
- Break EACH episode into exactly 4 punchy 6-second vertical scenes:
  1. COLD_OPEN (high-tension hook / leaked secret)
  2. A_PLOT (confrontation over real stakes)
  3. B_PLOT (emotional vulnerability or social fallout)
  4. CLIFFHANGER (raw unresolved twist right before cut to black)
- For each scene, write a vivid cinematic "visualPrompt" describing moody lighting, camera framing, and referencing the characters' exact visualDescriptions (NO text overlays in the visualPrompt).
- Dialogue must be crisp, punchy, speakable in under 5 seconds per scene.`;

  const response = await ai.models.generateContent({
    model: AI_MODELS.script,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        required: ["title", "themeTag", "synopsis", "characters", "episodes"],
        properties: {
          title: { type: Type.STRING },
          themeTag: { type: Type.STRING },
          synopsis: { type: Type.STRING },
          characters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: [
                "name",
                "age",
                "role",
                "flaw",
                "familyPressure",
                "baggage",
                "visualDescription",
              ],
              properties: {
                name: { type: Type.STRING },
                age: { type: Type.INTEGER },
                role: { type: Type.STRING },
                flaw: { type: Type.STRING },
                familyPressure: { type: Type.STRING },
                baggage: { type: Type.STRING },
                visualDescription: { type: Type.STRING },
              },
            },
          },
          episodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: [
                "episodeNumber",
                "title",
                "aPlotTitle",
                "aPlotSummary",
                "bPlotTitle",
                "bPlotSummary",
                "cliffhangerHook",
                "scenes",
              ],
              properties: {
                episodeNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                aPlotTitle: { type: Type.STRING },
                aPlotSummary: { type: Type.STRING },
                bPlotTitle: { type: Type.STRING },
                bPlotSummary: { type: Type.STRING },
                cliffhangerHook: { type: Type.STRING },
                scenes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: [
                      "sceneOrder",
                      "beatType",
                      "locationKey",
                      "locationTag",
                      "cameraMotion",
                      "mood",
                      "visualPrompt",
                      "stageDirection",
                      "speakerName",
                      "dialogue",
                      "emotion",
                      "cliffhangerHook",
                    ],
                    properties: {
                      sceneOrder: { type: Type.INTEGER },
                      beatType: { type: Type.STRING },
                      locationKey: { type: Type.STRING },
                      locationTag: { type: Type.STRING },
                      cameraMotion: { type: Type.STRING },
                      mood: { type: Type.STRING },
                      visualPrompt: { type: Type.STRING },
                      stageDirection: { type: Type.STRING },
                      speakerName: { type: Type.STRING },
                      dialogue: { type: Type.STRING },
                      emotion: { type: Type.STRING },
                      cliffhangerHook: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini 2.5 Flash returned an empty script payload.");
  }
  return JSON.parse(text) as GeminiSeriesScriptOut;
}

// ============================================================================
// STEP 2: Imagen 3 — Dramatic 2:3 Series Poster (saved to public/generated/)
// ============================================================================
async function generatePosterWithImagen(
  ai: GoogleGenAI,
  folderSlug: string,
  script: GeminiSeriesScriptOut
): Promise<string | null> {
  const leads = script.characters
    .slice(0, 2)
    .map((c) => `${c.name}: ${c.visualDescription}`)
    .join(" | ");

  const prompt = `Moody high-contrast vertical prestige teen drama streaming poster photograph. Dramatic obsidian shadows, warm golden-amber and cool cyan directional rim lighting, shallow depth of field, 35mm film grain, emotional close-up composition capturing tension from "${script.synopsis}". Featuring: ${leads}. Strictly NO text, NO letters, NO logos, NO watermarks.`;

  const res = await ai.models.generateImages({
    model: AI_MODELS.image,
    prompt,
    config: {
      numberOfImages: 1,
      aspectRatio: "3:4", // Imagen 3 closest vertical portrait ratio, cleanly framed 2:3 via object-cover
      outputMimeType: "image/png",
    },
  });

  const b64 = res?.generatedImages?.[0]?.image?.imageBytes;
  if (!b64) return null;
  return saveGeneratedAsset(folderSlug, "poster.png", Buffer.from(b64, "base64"));
}

// ============================================================================
// STEP 3: Imagen 3 — Consistent 9:16 Character Portraits
// ============================================================================
async function generateCharacterPortraitWithImagen(
  ai: GoogleGenAI,
  folderSlug: string,
  charIdx: number,
  char: GeminiCharacterOut
): Promise<{ url: string; base64: string } | null> {
  const prompt = `Cinematic 9:16 vertical character still photograph for a realistic prestige teen drama series. ${char.visualDescription}. Moody obsidian background, warm gold rim light, intense candid expression, 85mm lens portrait, 35mm film grain. Strictly NO text, NO letters, NO watermark.`;

  const res = await ai.models.generateImages({
    model: AI_MODELS.image,
    prompt,
    config: {
      numberOfImages: 1,
      aspectRatio: "9:16",
      outputMimeType: "image/png",
    },
  });

  const b64 = res?.generatedImages?.[0]?.image?.imageBytes;
  if (!b64) return null;
  const url = await saveGeneratedAsset(
    folderSlug,
    `char-${charIdx + 1}.png`,
    Buffer.from(b64, "base64"),
    "image/png"
  );
  return { url, base64: b64 };
}

// ============================================================================
// STEP 4: Gemini Omni 1.2 Flash — 9:16 Vertical Scene Videos via Interactions API
// Generates live-action vertical MP4 with native synchronized dialogue & SFX.
// ============================================================================
async function generateSceneVideoWithGeminiOmni(
  ai: GoogleGenAI,
  apiKey: string,
  folderSlug: string,
  epNum: number,
  sceneOrder: number,
  scene: GeminiSceneOut,
  characters: GeminiCharacterOut[],
  speakerPortraitBase64: string | null
): Promise<string | null> {
  const charGuide = characters
    .map((c) => `${c.name} (Age ${c.age}): ${c.visualDescription}`)
    .join("; ");

  const spokenLine = scene.dialogue?.trim() || scene.cliffhangerHook?.trim() || "";
  const speaker = scene.speakerName?.trim() || characters[0]?.name || "Lead";

  const promptText = [
    `Generate a 6-second 9:16 vertical live-action prestige teen drama scene with native synchronized human dialogue and realistic ambient sound effects.`,
    `Visual Direction: 35mm film grain, moody obsidian shadows with warm amber/gold rim lighting, ${scene.cameraMotion.toLowerCase().replace(/_/g, " ")} camera motion. ${scene.visualPrompt}`,
    `Setting & Action: ${scene.locationTag}. ${scene.stageDirection}`,
    `Character Consistency Reference: ${charGuide}`,
    `Synchronized Spoken Dialogue (must be naturally spoken aloud by ${speaker} with ${scene.emotion.toLowerCase()} emotional delivery and lip-synced realism): "${spokenLine}"`,
    `Audio & SFX: Realistic room tone, subtle dramatic ambience matching ${scene.locationKey.toLowerCase().replace(/_/g, " ")}, natural footsteps/locker/phone cues as appropriate. No background music drowning out the voice. Strictly NO on-screen text, captions, or watermarks.`,
  ].join("\n\n");

  const inputBlocks: Array<
    | { type: "image"; data: string; mime_type: "image/png" }
    | { type: "text"; text: string }
  > = [];

  if (speakerPortraitBase64) {
    inputBlocks.push({
      type: "image",
      data: speakerPortraitBase64,
      mime_type: "image/png",
    });
  }
  inputBlocks.push({
    type: "text",
    text: promptText,
  });

  let interaction = await ai.interactions.create({
    model: AI_MODELS.video,
    input: inputBlocks,
    response_format: {
      type: "video",
      aspect_ratio: "9:16",
      duration: "6s",
      resolution: "720p",
    },
    background: true,
  });

  // Poll cleanly until interaction completes (120s safety cap per clip)
  const deadline = Date.now() + 120_000;
  while (
    interaction.status === "in_progress" ||
    interaction.status === "queued"
  ) {
    if (Date.now() > deadline) {
      throw new Error("gemini-omni-1.2-flash video generation timed out after 120s.");
    }
    await new Promise((r) => setTimeout(r, 5000));
    interaction = await ai.interactions.get(interaction.id);
  }

  if (interaction.status !== "completed") {
    throw new Error(
      `gemini-omni-1.2-flash interaction ended with status: ${interaction.status}`
    );
  }

  // Extract generated VideoContent from SDK convenience field or raw steps
  const videoBlock =
    interaction.output_video ??
    (() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const steps = (interaction.steps ?? []) as Array<any>;
      for (const step of steps) {
        const contents = Array.isArray(step?.content)
          ? step.content
          : step?.content
            ? [step.content]
            : [];
        for (const item of contents) {
          if (item?.type === "video") return item;
        }
      }
      return null;
    })();

  if (!videoBlock) return null;

  const filename = `ep${epNum}-sc${sceneOrder}.mp4`;

  if (videoBlock.data) {
    return saveGeneratedAsset(
      folderSlug,
      filename,
      Buffer.from(videoBlock.data, "base64"),
      videoBlock.mime_type || "video/mp4"
    );
  }

  if (videoBlock.uri) {
    const dlRes = await fetch(videoBlock.uri, {
      headers: { "x-goog-api-key": apiKey },
    });
    if (!dlRes.ok) {
      throw new Error(
        `Failed downloading gemini-omni-1.2-flash clip (${dlRes.status})`
      );
    }
    const arrayBuf = await dlRes.arrayBuffer();
    return saveGeneratedAsset(
      folderSlug,
      filename,
      Buffer.from(arrayBuf),
      videoBlock.mime_type || "video/mp4"
    );
  }

  return null;
}

import { memoryStore } from "@/lib/memory-store";
import { getFullSeriesById } from "@/lib/queries";
import type { SeriesDTO } from "@/types/studio";

function buildInMemorySeriesFromGemini(
  script: GeminiSeriesScriptOut,
  input: GenerateSeriesPipelineInput,
  totalEpisodes: number,
  posterTheme: PosterThemeKey,
  posterUrl: string | null,
  charList: GeminiCharacterOut[],
  portraitUrls: Array<string | null>,
  videoUrlMap: Map<string, string>
): SeriesDTO {
  const nowIso = new Date().toISOString();
  const sid = `mem-ai-${Date.now().toString(36)}`;
  const accentPool = ["#F5C518", "#E11D48", "#38BDF8"];

  const characters = charList.map((ch, i) => ({
    id: `${sid}-c${i + 1}`,
    seriesId: sid,
    name: ch.name,
    age: Math.max(15, Math.min(24, Number(ch.age) || 17)),
    gradeOrRole: ch.role || "Lead",
    socialCircle: script.themeTag || "Campus",
    flaw: ch.flaw || "Hides panic behind sharp defenses.",
    familyPressure: ch.familyPressure || "Carrying heavy pressure at home.",
    baggage: ch.baggage || "Holding an explosive secret.",
    visualDescription: ch.visualDescription || "",
    portraitUrl: portraitUrls[i] ?? null,
    voicePitch: [1.08, 0.9, 1.15][i % 3],
    voiceRate: 1.05,
    avatarConfig: {
      ...DEFAULT_AVATAR_CONFIG,
      accentColor: accentPool[i % accentPool.length],
    },
  }));

  const episodes = script.episodes.map((ep, eIdx) => {
    const epNum = eIdx + 1;
    const epId = `${sid}-ep${epNum}`;
    const rawScenes = Array.isArray(ep.scenes) ? ep.scenes : [];
    return {
      id: epId,
      seriesId: sid,
      episodeNumber: epNum,
      title: ep.title || `Episode ${epNum}`,
      logline: ep.aPlotSummary || script.synopsis,
      aPlotTitle: ep.aPlotTitle || script.themeTag,
      aPlotSummary: ep.aPlotSummary || script.synopsis,
      aPlotTheme: script.themeTag || "Campus Scandal",
      bPlotTitle: ep.bPlotTitle || "Social Fallout",
      bPlotSummary: ep.bPlotSummary || "Old loyalties crack under pressure.",
      coldOpenHook: rawScenes[0]?.dialogue || ep.cliffhangerHook || "",
      cliffhanger: ep.cliffhangerHook || "",
      nextEpisodeTease:
        ep.cliffhangerHook || `Episode ${epNum + 1} escalates the fallout.`,
      durationSeconds: Math.max(24, rawScenes.length * 6),
      status: "READY",
      consequences: [],
      scenes: rawScenes.map((sc, sIdx) => {
        const matchedChar = characters.find((c) =>
          c.name
            .toLowerCase()
            .includes((sc.speakerName || "").toLowerCase().split(" ")[0] || "___")
        );
        const featuredIds = matchedChar
          ? [
              matchedChar.id,
              ...characters
                .filter((c) => c.id !== matchedChar.id)
                .slice(0, 1)
                .map((c) => c.id),
            ]
          : characters.slice(0, 2).map((c) => c.id);
        const scId = `${epId}-s${sIdx + 1}`;
        return {
          id: scId,
          episodeId: epId,
          sceneOrder: sIdx + 1,
          beatType: sanitizeBeatType(sc.beatType, sIdx, rawScenes.length),
          locationKey: sanitizeLocationKey(sc.locationKey),
          locationTag: sc.locationTag || `SCENE ${sIdx + 1}`,
          timeOfDay: (sIdx === rawScenes.length - 1 ? "NIGHT" : "AFTERNOON") as
            | "NIGHT"
            | "AFTERNOON",
          cameraMotion: sanitizeCameraMotion(sc.cameraMotion),
          mood:
            sIdx === rawScenes.length - 1
              ? ("CLIFFHANGER_RED" as const)
              : sanitizeMood(sc.mood),
          stageDirection: sc.stageDirection || sc.visualPrompt || "",
          visualPrompt: sc.visualPrompt || "",
          videoUrl: videoUrlMap.get(`${epNum}:${sIdx}`) ?? null,
          durationSeconds: 6,
          featuredCharIds: featuredIds,
          lines: [
            {
              id: `${scId}-l1`,
              sceneId: scId,
              lineOrder: 1,
              characterId: matchedChar?.id ?? null,
              speakerLabel: sc.speakerName || matchedChar?.name || "NARRATOR",
              text: sc.dialogue || sc.cliffhangerHook || "...",
              emotion: sanitizeEmotion(sc.emotion),
              deliveryCue: sc.cliffhangerHook || "",
            },
          ],
        };
      }),
    };
  });

  return memoryStore.addSeries({
    id: sid,
    title: script.title,
    tagline: script.synopsis,
    setting: input.setting || "Public High School",
    settingDetail: `${input.setting || "Public High School"} · BlinkDrama Original`,
    seasonLength: episodes.length,
    totalEpisodes,
    genreLabel: script.themeTag || "Campus Scandal",
    categories: ["Popular", "New", "Scandals", "School & Campus"],
    posterTheme,
    posterUrl,
    badgeTag: "NEW",
    likesCount: 1850,
    themes:
      input.themes && input.themes.length > 0 ? input.themes : [script.themeTag],
    createdAt: nowIso,
    updatedAt: nowIso,
    characters,
    relationships: [],
    episodes,
  });
}

// ============================================================================
// UNIFIED ORCHESTRATOR (Runs Steps 1 -> 4 with Automatic $0 Safe Fallback)
// ============================================================================
export async function runUnifiedSeriesPipeline(
  prisma: PrismaClient | null,
  input: GenerateSeriesPipelineInput
): Promise<{ series: SeriesDTO; report: PipelineStepReport }> {
  const report: PipelineStepReport = {
    mode: "procedural_fallback",
    script: "procedural_fallback",
    poster: "procedural_fallback",
    portraits: "procedural_fallback",
    videos: "procedural_fallback",
    generatedVideoCount: 0,
    notes: [],
  };

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const ai = getGenAIClient();
  const totalEpisodes =
    typeof input.totalEpisodes === "number" && input.totalEpisodes >= 10
      ? Math.min(40, Math.round(input.totalEpisodes))
      : 25;

  const fallbackProceduralPersist = async (): Promise<SeriesDTO> => {
    if (prisma) {
      try {
        const id = await createGeneratedSeries(prisma, {
          title: input.title?.trim() || input.premise.slice(0, 44),
          setting: input.setting || "Public High School",
          seasonLength: 5,
          themes:
            input.themes && input.themes.length > 0
              ? input.themes
              : ["Rumors & Viral Leaks", "Class Divide", "Loyalty & Betrayal"],
        });

        await prisma.series.update({
          where: { id },
          data: {
            tagline:
              input.premise.trim() ||
              "Original vertical micro-drama generated in $0 studio mode.",
            totalEpisodes,
            posterTheme: pickPosterTheme(
              input.themes?.[0] || "scandal",
              input.posterTheme
            ),
            genreLabel:
              input.themes?.[0]?.split("&")[0]?.trim() || "Campus Scandal",
            badgeTag: "NEW",
            categoriesJson: JSON.stringify([
              "Popular",
              "New",
              "Scandals",
              "School & Campus",
            ]),
          },
        });
        const loaded = await getFullSeriesById(id);
        if (loaded) return loaded;
      } catch (err) {
        report.notes.push(
          `Database unavailable (${err instanceof Error ? err.message : "connection error"}) — saved in memory.`
        );
      }
    }
    return memoryStore.createProceduralSeries({
      title: input.title,
      premise: input.premise,
      setting: input.setting,
      themes: input.themes,
      posterTheme: pickPosterTheme(
        input.themes?.[0] || "scandal",
        input.posterTheme
      ),
      totalEpisodes,
    });
  };

  // SAFE ZERO-COST FALLBACK when GEMINI_API_KEY is not configured
  if (!ai || !apiKey) {
    report.notes.push(
      "GEMINI_API_KEY is not set on server — used zero-cost procedural Degrassi engine + CinematicArtCanvas."
    );
    const series = await fallbackProceduralPersist();
    return { series, report };
  }

  report.mode = "google_genai";

  // STEP 1: Generate Structured Drama Script via Gemini 2.5 Flash
  let script: GeminiSeriesScriptOut;
  try {
    script = await generateDramaScriptWithGemini(ai, input);
    report.script = "gemini-2.5-flash";
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gemini script error";
    report.notes.push(`Step 1 fallback (${msg}) — switched to procedural engine.`);
    const series = await fallbackProceduralPersist();
    return { series, report };
  }

  const folderSlug = `${slugify(script.title)}-${Date.now().toString(36)}`;

  // STEP 2: Generate Dramatic 2:3 Series Poster via Imagen 3
  let posterUrl: string | null = null;
  try {
    posterUrl = await generatePosterWithImagen(ai, folderSlug, script);
    if (posterUrl) {
      report.poster = "imagen-3.0-generate-002";
    } else {
      report.notes.push(
        "Imagen poster returned empty bytes — using CinematicArtCanvas."
      );
    }
  } catch (err) {
    report.notes.push(
      `Step 2 poster fallback (${err instanceof Error ? err.message : "quota/error"}) — using CinematicArtCanvas.`
    );
  }

  // STEP 3: Generate Consistent 9:16 Character Portraits via Imagen 3
  const charList = script.characters.slice(0, 3);
  const portraitUrls: Array<string | null> = [];
  const portraitBase64s: Array<string | null> = [];
  let portraitSuccess = 0;

  for (let i = 0; i < charList.length; i++) {
    try {
      const portrait = await generateCharacterPortraitWithImagen(
        ai,
        folderSlug,
        i,
        charList[i]
      );
      portraitUrls.push(portrait?.url ?? null);
      portraitBase64s.push(portrait?.base64 ?? null);
      if (portrait) portraitSuccess++;
    } catch (err) {
      portraitUrls.push(null);
      portraitBase64s.push(null);
      report.notes.push(
        `Step 3 portrait ${i + 1} fallback (${err instanceof Error ? err.message : "quota/error"}).`
      );
      if (
        String(err).toLowerCase().includes("quota") ||
        String(err).includes("429")
      ) {
        while (portraitUrls.length < charList.length) {
          portraitUrls.push(null);
          portraitBase64s.push(null);
        }
        break;
      }
    }
  }

  if (portraitSuccess === charList.length && charList.length > 0) {
    report.portraits = "imagen-3.0-generate-002";
  } else if (portraitSuccess > 0) {
    report.portraits = "partial_imagen";
  }

  // STEP 4: Full AI Video Mode via gemini-omni-1.2-flash (Interactions API with native speech & SFX)
  const videoUrlMap = new Map<string, string>();
  const shouldGenVideos = input.generateVideos !== false;
  const maxVideos = Math.max(0, Math.min(4, input.maxVideoScenes ?? 4));

  if (!shouldGenVideos || maxVideos === 0) {
    report.videos = "skipped";
    report.notes.push(
      "Step 4 Full AI Video Mode skipped — scenes use CinematicArtCanvas + portraits."
    );
  } else {
    let quotaHit = false;
    const ep1 = script.episodes[0];
    if (ep1) {
      const targetScenes = ep1.scenes.slice(0, maxVideos);
      for (let sIdx = 0; sIdx < targetScenes.length; sIdx++) {
        const sc = targetScenes[sIdx];
        // Match speaking character's Imagen portrait for visual consistency
        const speakerIdx = charList.findIndex((c) =>
          c.name
            .toLowerCase()
            .includes((sc.speakerName || "").toLowerCase().split(" ")[0] || "___")
        );
        const speakerPortraitB64 =
          speakerIdx >= 0
            ? (portraitBase64s[speakerIdx] ?? portraitBase64s[0] ?? null)
            : (portraitBase64s[0] ?? null);

        try {
          const vUrl = await generateSceneVideoWithGeminiOmni(
            ai,
            apiKey,
            folderSlug,
            ep1.episodeNumber || 1,
            sc.sceneOrder || sIdx + 1,
            sc,
            charList,
            speakerPortraitB64
          );
          if (vUrl) {
            videoUrlMap.set(`${ep1.episodeNumber || 1}:${sIdx}`, vUrl);
            report.generatedVideoCount++;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Gemini Omni error";
          report.notes.push(
            `Step 4 gemini-omni-1.2-flash fallback on Ep1 Sc${sIdx + 1} (${msg}) — using CinematicArtCanvas.`
          );
          quotaHit = true;
          break;
        }
      }
      if (
        report.generatedVideoCount === targetScenes.length &&
        targetScenes.length > 0
      ) {
        report.videos = "gemini-omni-1.2-flash";
      } else if (report.generatedVideoCount > 0) {
        report.videos = "partial_omni";
      } else if (quotaHit) {
        report.videos = "procedural_fallback";
      }
    }
  }

  const posterTheme = pickPosterTheme(script.themeTag, input.posterTheme);

  // If PostgreSQL is not configured, persist seamlessly to in-memory store
  if (!prisma) {
    const series = buildInMemorySeriesFromGemini(
      script,
      input,
      totalEpisodes,
      posterTheme,
      posterUrl,
      charList,
      portraitUrls,
      videoUrlMap
    );
    return { series, report };
  }

  // PERSIST FULL SERIES TO POSTGRESQL VIA PRISMA (falling back to memory on DB error)
  try {
    const createdSeries = await prisma.series.create({
      data: {
        title: script.title,
        tagline: script.synopsis,
        setting: input.setting || "Public High School",
        settingDetail: `${input.setting || "Public High School"} · BlinkDrama Original`,
        seasonLength: script.episodes.length,
        totalEpisodes,
        genreLabel: script.themeTag || "Campus Scandal",
        categoriesJson: JSON.stringify([
          "Popular",
          "New",
          "Scandals",
          "School & Campus",
        ]),
        posterTheme,
        posterUrl,
        badgeTag: "NEW",
        likesCount: 1850,
        themesJson: JSON.stringify(
          input.themes && input.themes.length > 0
            ? input.themes
            : [script.themeTag]
        ),
      },
    });

    const createdChars: Array<{ id: string; name: string }> = [];
    const accentPool = ["#F5C518", "#E11D48", "#38BDF8"];
    for (let i = 0; i < charList.length; i++) {
      const ch = charList[i];
      const row = await prisma.character.create({
        data: {
          seriesId: createdSeries.id,
          name: ch.name,
          age: Math.max(15, Math.min(24, Number(ch.age) || 17)),
          gradeOrRole: ch.role || "Lead",
          socialCircle: script.themeTag || "Campus",
          flaw: ch.flaw || "Hides panic behind sharp defenses.",
          familyPressure: ch.familyPressure || "Carrying heavy pressure at home.",
          baggage: ch.baggage || "Holding an explosive secret.",
          visualDescription: ch.visualDescription || "",
          portraitUrl: portraitUrls[i] ?? null,
          voicePitch: [1.08, 0.9, 1.15][i % 3],
          voiceRate: 1.05,
          avatarConfigJson: JSON.stringify({
            ...DEFAULT_AVATAR_CONFIG,
            accentColor: accentPool[i % accentPool.length],
          }),
        },
      });
      createdChars.push({ id: row.id, name: row.name });
    }

    if (createdChars.length >= 2) {
      const pairs: Array<[number, number, string, number]> = [
        [0, 1, "COMPLICATED", -20],
        ...(createdChars.length >= 3
          ? ([
              [1, 2, "FEUDING", -45],
              [0, 2, "ALLIES", 30],
            ] as Array<[number, number, string, number]>)
          : []),
      ];
      for (const [aIdx, bIdx, status, trust] of pairs) {
        await prisma.relationship.create({
          data: {
            seriesId: createdSeries.id,
            fromCharId: createdChars[aIdx].id,
            toCharId: createdChars[bIdx].id,
            status,
            trustScore: trust,
            tensionLevel: 78,
            historyNote: `Core serialized tension inside "${script.title}".`,
          },
        });
      }
    }

    for (let eIdx = 0; eIdx < script.episodes.length; eIdx++) {
      const ep = script.episodes[eIdx];
      const epNum = eIdx + 1;
      const rawScenes = Array.isArray(ep.scenes) ? ep.scenes : [];

      await prisma.episode.create({
        data: {
          seriesId: createdSeries.id,
          episodeNumber: epNum,
          title: ep.title || `Episode ${epNum}`,
          logline: ep.aPlotSummary || script.synopsis,
          aPlotTitle: ep.aPlotTitle || script.themeTag,
          aPlotSummary: ep.aPlotSummary || script.synopsis,
          aPlotTheme: script.themeTag || "Campus Scandal",
          bPlotTitle: ep.bPlotTitle || "Social Fallout",
          bPlotSummary: ep.bPlotSummary || "Old loyalties crack under pressure.",
          coldOpenHook: rawScenes[0]?.dialogue || ep.cliffhangerHook || "",
          cliffhanger: ep.cliffhangerHook || "",
          nextEpisodeTease:
            ep.cliffhangerHook || `Episode ${epNum + 1} escalates the fallout.`,
          durationSeconds: Math.max(24, rawScenes.length * 6),
          status: "READY",
          scenes: {
            create: rawScenes.map((sc, sIdx) => {
              const matchedChar = createdChars.find((c) =>
                c.name
                  .toLowerCase()
                  .includes(
                    (sc.speakerName || "").toLowerCase().split(" ")[0] || "___"
                  )
              );
              const featuredIds = matchedChar
                ? [
                    matchedChar.id,
                    ...createdChars
                      .filter((c) => c.id !== matchedChar.id)
                      .slice(0, 1)
                      .map((c) => c.id),
                  ]
                : createdChars.slice(0, 2).map((c) => c.id);

              return {
                sceneOrder: sIdx + 1,
                beatType: sanitizeBeatType(sc.beatType, sIdx, rawScenes.length),
                locationKey: sanitizeLocationKey(sc.locationKey),
                locationTag: sc.locationTag || `SCENE ${sIdx + 1}`,
                timeOfDay: sIdx === rawScenes.length - 1 ? "NIGHT" : "AFTERNOON",
                cameraMotion: sanitizeCameraMotion(sc.cameraMotion),
                mood:
                  sIdx === rawScenes.length - 1
                    ? "CLIFFHANGER_RED"
                    : sanitizeMood(sc.mood),
                stageDirection: sc.stageDirection || sc.visualPrompt || "",
                visualPrompt: sc.visualPrompt || "",
                videoUrl: videoUrlMap.get(`${epNum}:${sIdx}`) ?? null,
                durationSeconds: 6,
                featuredCharIdsJson: JSON.stringify(featuredIds),
                lines: {
                  create: [
                    {
                      lineOrder: 1,
                      characterId: matchedChar?.id ?? null,
                      speakerLabel:
                        sc.speakerName || matchedChar?.name || "NARRATOR",
                      text: sc.dialogue || sc.cliffhangerHook || "...",
                      emotion: sanitizeEmotion(sc.emotion),
                      deliveryCue: sc.cliffhangerHook || "",
                    },
                  ],
                },
              };
            }),
          },
        },
      });
    }

    const loaded = await getFullSeriesById(createdSeries.id);
    if (loaded) return { series: loaded, report };
  } catch (err) {
    report.notes.push(
      `PostgreSQL write fallback (${err instanceof Error ? err.message : "DB error"}) — served via memory store.`
    );
  }

  const memSeries = buildInMemorySeriesFromGemini(
    script,
    input,
    totalEpisodes,
    posterTheme,
    posterUrl,
    charList,
    portraitUrls,
    videoUrlMap
  );
  return { series: memSeries, report };
}
