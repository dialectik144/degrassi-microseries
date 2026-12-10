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
  tts: "gemini-2.5-flash-preview-tts",
  image: "imagen-3.0-generate-002",
  video: "gemini-omni-1.2-flash",
} as const;

export const GEMINI_TTS_VOICES = ["Zephyr", "Puck", "Kore", "Fenrir"] as const;
export type GeminiTtsVoice = (typeof GEMINI_TTS_VOICES)[number];

export interface GenerateSeriesPipelineInput {
  premise: string;
  title?: string;
  setting?: string;
  themes?: string[];
  posterTheme?: PosterThemeKey;
  episodeCount?: number; // playable episodes to generate (default 3, max 5)
  totalEpisodes?: number; // catalog total listed episodes (e.g. 25)
  generateVideos?: boolean; // Optional Full AI Video Mode (defaults false for $0 Free Tier)
  generateTts?: boolean; // Free Tier multi-speaker Gemini TTS (defaults true)
  maxVideoScenes?: number; // default 4 (Episode 1's 4 scenes) when Full AI Video Mode is on
}

export interface PipelineStepReport {
  mode: "google_genai" | "procedural_fallback";
  script: "gemini-2.5-flash" | "procedural_fallback";
  audio:
    | "gemini-2.5-flash-preview-tts"
    | "partial_tts"
    | "skipped"
    | "none";
  poster: "imagen-3.0-generate-002" | "procedural_fallback";
  portraits: "imagen-3.0-generate-002" | "partial_imagen" | "procedural_fallback";
  videos:
    | "gemini-omni-1.2-flash"
    | "partial_omni"
    | "skipped"
    | "procedural_fallback";
  generatedAudioCount: number;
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
    "BEDROOM",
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

/**
 * Wraps Gemini TTS raw 24kHz 16-bit mono PCM audio in a standard 44-byte RIFF/WAVE header
 * so HTML5 <audio> plays it natively in every browser. If bytes already have RIFF/ID3 headers,
 * returns them unchanged.
 */
export function ensurePlayableAudioBuffer(
  rawBytes: Buffer,
  mimeType = "audio/L16;rate=24000"
): { buffer: Buffer; mimeType: string; ext: string } {
  const head4 = rawBytes.subarray(0, 4).toString("ascii");
  if (head4 === "RIFF" || mimeType.includes("wav")) {
    return { buffer: rawBytes, mimeType: "audio/wav", ext: "wav" };
  }
  if (head4.startsWith("ID3") || mimeType.includes("mpeg") || mimeType.includes("mp3")) {
    return { buffer: rawBytes, mimeType: "audio/mpeg", ext: "mp3" };
  }

  // Parse sample rate from mimeType if present (Gemini TTS default is 24000 Hz)
  const rateMatch = /rate=(\d+)/i.exec(mimeType);
  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = rawBytes.length;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return {
    buffer: Buffer.concat([header, rawBytes]),
    mimeType: "audio/wav",
    ext: "wav",
  };
}

export interface TtsDialogueTurn {
  speaker: string;
  emotion: string;
  text: string;
  voiceName?: GeminiTtsVoice;
}

/**
 * Generates expressive multi-speaker teen drama voice acting using
 * `gemini-2.5-flash-preview-tts` (available on Gemini API Free Tier — $0 billing).
 * Supports Zephyr, Puck, Kore, and Fenrir voices.
 */
export async function generateSceneTtsWithGemini(
  turns: TtsDialogueTurn[],
  folderSlug: string,
  fileBaseName: string,
  existingClient?: GoogleGenAI | null
): Promise<string | null> {
  const ai = existingClient ?? getGenAIClient();
  if (!ai || turns.length === 0) return null;

  // Map distinct speakers to our 4 expressive teen-drama Gemini TTS voices
  const speakerVoiceMap = new Map<string, GeminiTtsVoice>();
  for (const turn of turns) {
    const cleanSpeaker = (turn.speaker || "Narrator").trim();
    if (!speakerVoiceMap.has(cleanSpeaker)) {
      const assigned =
        turn.voiceName && GEMINI_TTS_VOICES.includes(turn.voiceName)
          ? turn.voiceName
          : GEMINI_TTS_VOICES[speakerVoiceMap.size % GEMINI_TTS_VOICES.length];
      speakerVoiceMap.set(cleanSpeaker, assigned);
    }
  }

  const speakers = Array.from(speakerVoiceMap.entries()).map(
    ([speaker, voiceName]) => ({ speaker, voiceName })
  );

  const scriptLines = turns
    .map((t) => {
      const sp = (t.speaker || "Narrator").trim();
      const emo = (t.emotion || "tense").toLowerCase();
      return `${sp}: (${emo}, urgent realistic teen drama delivery) ${t.text}`;
    })
    .join("\n");

  const ttsPrompt = `Perform the following realistic, grounded teen drama scene with authentic emotion, crisp vertical-drama pacing, and natural conversational cadence:\n\n${scriptLines}`;

  const speechConfig =
    speakers.length >= 2
      ? {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: speakers.slice(0, 4).map((sp) => ({
              speaker: sp.speaker,
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: sp.voiceName },
              },
            })),
          },
        }
      : {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: speakers[0]?.voiceName ?? "Zephyr",
            },
          },
        };

  const response = await ai.models.generateContent({
    model: AI_MODELS.tts,
    contents: ttsPrompt,
    config: {
      responseModalities: ["AUDIO"],
      speechConfig,
    },
  });

  // Extract inlineData audio bytes from candidates
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  const audioPart = parts.find((p) => p.inlineData?.data);
  if (!audioPart?.inlineData?.data) return null;

  const rawBuf = Buffer.from(audioPart.inlineData.data, "base64");
  const { buffer, mimeType, ext } = ensurePlayableAudioBuffer(
    rawBuf,
    audioPart.inlineData.mimeType || "audio/L16;rate=24000"
  );

  return saveGeneratedAsset(
    folderSlug,
    `${fileBaseName}.${ext}`,
    buffer,
    mimeType
  );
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
  videoUrlMap: Map<string, string>,
  audioUrlMap: Map<string, string>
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
    voiceName: GEMINI_TTS_VOICES[i % GEMINI_TTS_VOICES.length],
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
          audioUrl: audioUrlMap.get(`${epNum}:${sIdx}`) ?? null,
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
// UNIFIED ORCHESTRATOR ($0 Free Tier First: Script + Multi-Speaker TTS + Optional Media)
// ============================================================================
export async function runUnifiedSeriesPipeline(
  prisma: PrismaClient | null,
  input: GenerateSeriesPipelineInput
): Promise<{ series: SeriesDTO; report: PipelineStepReport }> {
  const report: PipelineStepReport = {
    mode: "procedural_fallback",
    script: "procedural_fallback",
    audio: "none",
    poster: "procedural_fallback",
    portraits: "procedural_fallback",
    videos: "procedural_fallback",
    generatedAudioCount: 0,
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
      "GEMINI_API_KEY is not set on server — used zero-cost procedural Degrassi engine + Illustrated CinematicArtCanvas."
    );
    const series = await fallbackProceduralPersist();
    return { series, report };
  }

  report.mode = "google_genai";

  // STEP 1: Generate Structured Drama Script via Gemini 2.5 Flash (Free Tier)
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
  const charList = script.characters.slice(0, 3);

  // Assign distinct Gemini TTS voices (Zephyr, Puck, Kore, Fenrir) to characters
  const charVoiceByFirstName = new Map<string, GeminiTtsVoice>();
  charList.forEach((c, idx) => {
    const first = c.name.trim().toLowerCase().split(" ")[0];
    charVoiceByFirstName.set(first, GEMINI_TTS_VOICES[idx % GEMINI_TTS_VOICES.length]);
  });

  // STEP 2 (FREE TIER): Multi-Speaker Voice Acting via gemini-2.5-flash-preview-tts
  const audioUrlMap = new Map<string, string>();
  const shouldGenTts = input.generateTts !== false;
  if (!shouldGenTts) {
    report.audio = "skipped";
  } else {
    let totalScenesAttempted = 0;
    let ttsQuotaHit = false;
    // Synthesize playable WAV tracks for Episode 1 scenes (and up to 8 scenes total to stay well within Free Tier RPM)
    for (let eIdx = 0; eIdx < script.episodes.length && !ttsQuotaHit; eIdx++) {
      const ep = script.episodes[eIdx];
      const epNum = eIdx + 1;
      const rawScenes = Array.isArray(ep.scenes) ? ep.scenes : [];
      for (let sIdx = 0; sIdx < rawScenes.length; sIdx++) {
        if (totalScenesAttempted >= 8) break;
        const sc = rawScenes[sIdx];
        totalScenesAttempted++;

        const firstWord = (sc.speakerName || "").trim().toLowerCase().split(" ")[0];
        const voiceName =
          charVoiceByFirstName.get(firstWord) ??
          GEMINI_TTS_VOICES[sIdx % GEMINI_TTS_VOICES.length];

        const turns: TtsDialogueTurn[] = [
          {
            speaker: sc.speakerName || charList[0]?.name || "Lead",
            emotion: sc.emotion || "TENSE",
            text: sc.dialogue || sc.cliffhangerHook || "...",
            voiceName,
          },
        ];

        try {
          const audioUrl = await generateSceneTtsWithGemini(
            turns,
            folderSlug,
            `ep${epNum}-sc${sIdx + 1}`,
            ai
          );
          if (audioUrl) {
            audioUrlMap.set(`${epNum}:${sIdx}`, audioUrl);
            report.generatedAudioCount++;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Gemini TTS error";
          report.notes.push(
            `Gemini TTS stopped at Ep${epNum} Sc${sIdx + 1} (${msg}).`
          );
          if (
            msg.toLowerCase().includes("quota") ||
            msg.includes("429") ||
            msg.includes("403")
          ) {
            ttsQuotaHit = true;
            break;
          }
        }
      }
    }

    if (
      report.generatedAudioCount > 0 &&
      report.generatedAudioCount === totalScenesAttempted
    ) {
      report.audio = "gemini-2.5-flash-preview-tts";
    } else if (report.generatedAudioCount > 0) {
      report.audio = "partial_tts";
    } else {
      report.audio = "none";
    }
  }

  // STEP 3 (Optional): Dramatic 2:3 Poster & Character Portraits (skip gracefully on Free Tier billing gate)
  let posterUrl: string | null = null;
  const portraitUrls: Array<string | null> = charList.map(() => null);
  const portraitBase64s: Array<string | null> = charList.map(() => null);

  try {
    posterUrl = await generatePosterWithImagen(ai, folderSlug, script);
    if (posterUrl) {
      report.poster = "imagen-3.0-generate-002";
    }
  } catch (err) {
    report.notes.push(
      `Poster rendered via $0 CinematicArtCanvas (${err instanceof Error ? err.message.slice(0, 72) : "free tier"}).`
    );
  }

  if (posterUrl) {
    let portraitSuccess = 0;
    for (let i = 0; i < charList.length; i++) {
      try {
        const portrait = await generateCharacterPortraitWithImagen(
          ai,
          folderSlug,
          i,
          charList[i]
        );
        portraitUrls[i] = portrait?.url ?? null;
        portraitBase64s[i] = portrait?.base64 ?? null;
        if (portrait) portraitSuccess++;
      } catch {
        break;
      }
    }
    if (portraitSuccess === charList.length && charList.length > 0) {
      report.portraits = "imagen-3.0-generate-002";
    } else if (portraitSuccess > 0) {
      report.portraits = "partial_imagen";
    }
  }

  // STEP 4 (Optional Full AI Video Mode): gemini-omni-1.2-flash via Interactions API
  const videoUrlMap = new Map<string, string>();
  const shouldGenVideos = Boolean(input.generateVideos);
  const maxVideos = Math.max(0, Math.min(4, input.maxVideoScenes ?? 4));

  if (!shouldGenVideos || maxVideos === 0) {
    report.videos = "skipped";
    report.notes.push(
      "$0 Free Tier Mode active — scenes use Multi-Layer Illustrated 9:16 Drama Canvas + Gemini TTS audio (or uploaded MP4 clips)."
    );
  } else {
    let quotaHit = false;
    const ep1 = script.episodes[0];
    if (ep1) {
      const targetScenes = ep1.scenes.slice(0, maxVideos);
      for (let sIdx = 0; sIdx < targetScenes.length; sIdx++) {
        const sc = targetScenes[sIdx];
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
            `Step 4 gemini-omni-1.2-flash fallback on Ep1 Sc${sIdx + 1} (${msg}) — using Illustrated Canvas + Gemini TTS.`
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

  if (!prisma) {
    const series = buildInMemorySeriesFromGemini(
      script,
      input,
      totalEpisodes,
      posterTheme,
      posterUrl,
      charList,
      portraitUrls,
      videoUrlMap,
      audioUrlMap
    );
    return { series, report };
  }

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
          voiceName: GEMINI_TTS_VOICES[i % GEMINI_TTS_VOICES.length],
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
                audioUrl: audioUrlMap.get(`${epNum}:${sIdx}`) ?? null,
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
    videoUrlMap,
    audioUrlMap
  );
  return { series: memSeries, report };
}
