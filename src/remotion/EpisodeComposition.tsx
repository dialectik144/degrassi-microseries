import React, { useMemo } from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type {
  BeatType,
  CameraMotion,
  CharacterDTO,
  EpisodeDTO,
} from "@/types/studio";
import {
  computeEpisodeTimeline,
  formatTimecode,
  OUTRO_CARD_FRAMES,
  type LineTimelineSlot,
  type SceneTimelineSlot,
} from "./constants";
import { LocationBackdrop } from "./LocationBackdrop";
import { CharacterPortraitSVG } from "./CharacterPortraitSVG";

export interface EpisodeCompositionProps {
  seriesTitle: string;
  episode: EpisodeDTO;
  characters: CharacterDTO[];
}

const BEAT_BADGE_STYLE: Record<
  BeatType,
  { label: string; bg: string; color: string }
> = {
  COLD_OPEN: { label: "COLD OPEN", bg: "#E03E2D", color: "#FFFFFF" },
  A_PLOT: { label: "A-PLOT · STAKES", bg: "#D9822B", color: "#141210" },
  B_PLOT: { label: "B-PLOT · FALLOUT", bg: "#3BA56D", color: "#0D1712" },
  CONVERGENCE: { label: "CONVERGENCE", bg: "#E5A93B", color: "#141210" },
  CLIFFHANGER: { label: "CLIFFHANGER", bg: "#E03E2D", color: "#FFFFFF" },
};

function getCameraTransform(
  motion: CameraMotion,
  localFrame: number,
  durationInFrames: number
): string {
  const progress = Math.min(1, Math.max(0, localFrame / Math.max(1, durationInFrames)));
  switch (motion) {
    case "ZOOM_IN": {
      const scale = interpolate(progress, [0, 1], [1.0, 1.1]);
      return `scale(${scale.toFixed(4)})`;
    }
    case "ZOOM_OUT": {
      const scale = interpolate(progress, [0, 1], [1.11, 1.0]);
      return `scale(${scale.toFixed(4)})`;
    }
    case "PAN_LEFT": {
      const tx = interpolate(progress, [0, 1], [28, -28]);
      return `scale(1.07) translateX(${tx.toFixed(1)}px)`;
    }
    case "PAN_RIGHT": {
      const tx = interpolate(progress, [0, 1], [-28, 28]);
      return `scale(1.07) translateX(${tx.toFixed(1)}px)`;
    }
    case "HANDHELD_PUSH": {
      const scale = interpolate(progress, [0, 1], [1.02, 1.09]);
      const jitterX = Math.sin(localFrame * 0.27) * 5;
      const jitterY = Math.cos(localFrame * 0.19) * 4;
      return `scale(${scale.toFixed(4)}) translate(${jitterX.toFixed(1)}px, ${jitterY.toFixed(1)}px)`;
    }
    case "STATIC_TENSION":
    default: {
      const scale = interpolate(progress, [0, 1], [1.0, 1.035]);
      return `scale(${scale.toFixed(4)})`;
    }
  }
}

export const EpisodeComposition: React.FC<EpisodeCompositionProps> = ({
  seriesTitle,
  episode,
  characters,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const timeline = useMemo(() => computeEpisodeTimeline(episode), [episode]);
  const charMap = useMemo(() => {
    const map = new Map<string, CharacterDTO>();
    for (const c of characters) map.set(c.id, c);
    return map;
  }, [characters]);

  // Outro Cut-to-Black Cliffhanger Bumper
  if (frame >= timeline.outroStartFrame) {
    const outroFrame = frame - timeline.outroStartFrame;
    const slamOpacity = interpolate(outroFrame, [0, 6], [0, 1], {
      extrapolateRight: "clamp",
    });
    const teaseOpacity = interpolate(outroFrame, [18, 34], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const redBarWidth = interpolate(outroFrame, [4, 28], [0, 520], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    return (
      <AbsoluteFill
        style={{
          backgroundColor: "#090808",
          justifyContent: "center",
          alignItems: "center",
          padding: "96px",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            opacity: slamOpacity,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 28,
          }}
        >
          <div
            style={{
              fontSize: 28,
              letterSpacing: "0.34em",
              color: "#E03E2D",
              fontWeight: 800,
              fontFamily: "monospace",
            }}
          >
            IT GOES THERE
          </div>
          <div
            style={{
              fontSize: 78,
              lineHeight: 1.04,
              fontWeight: 900,
              color: "#F5F2EB",
              textTransform: "uppercase",
              letterSpacing: "-0.03em",
            }}
          >
            {seriesTitle}
          </div>
          <div
            style={{
              width: redBarWidth,
              height: 6,
              backgroundColor: "#E03E2D",
              borderRadius: 3,
            }}
          />
          <div
            style={{
              fontSize: 34,
              color: "#BDB8AE",
              fontWeight: 600,
              fontFamily: "monospace",
            }}
          >
            EPISODE {episode.episodeNumber} · &ldquo;{episode.title}&rdquo;
          </div>
          <div
            style={{
              marginTop: 42,
              opacity: teaseOpacity,
              backgroundColor: "rgba(255,255,255,0.06)",
              border: "2px solid rgba(224,62,45,0.45)",
              borderRadius: 20,
              padding: "32px 40px",
              maxWidth: 840,
            }}
          >
            <div
              style={{
                fontSize: 22,
                letterSpacing: "0.22em",
                color: "#E5A93B",
                fontWeight: 800,
                fontFamily: "monospace",
                marginBottom: 14,
              }}
            >
              NEXT EPISODE · CONSEQUENCES CARRY OVER
            </div>
            <div
              style={{
                fontSize: 34,
                lineHeight: 1.35,
                color: "#F4F1EA",
                fontWeight: 600,
              }}
            >
              {episode.nextEpisodeTease || episode.cliffhanger}
            </div>
          </div>
        </div>
        {/* Progress bar full */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            height: 10,
            width: `${interpolate(outroFrame, [0, OUTRO_CARD_FRAMES], [95, 100])}%`,
            backgroundColor: "#E03E2D",
          }}
        />
      </AbsoluteFill>
    );
  }

  // Active scene lookup
  const activeSceneSlot: SceneTimelineSlot | undefined =
    timeline.scenes.find(
      (s) => frame >= s.startFrame && frame < s.endFrame
    ) ?? timeline.scenes[timeline.scenes.length - 1];

  if (!activeSceneSlot) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: "#111110",
          justifyContent: "center",
          alignItems: "center",
          color: "#F4F1EA",
          fontSize: 40,
        }}
      >
        No scenes in this episode yet.
      </AbsoluteFill>
    );
  }

  const { scene, startFrame, durationInFrames, lineSlots, sceneIndex } =
    activeSceneSlot;
  const localFrame = frame - startFrame;

  // Active dialogue line lookup
  const activeLineSlot: LineTimelineSlot | undefined = lineSlots.find(
    (l) => frame >= l.startFrame && frame < l.endFrame
  );
  const activeLine = activeLineSlot?.line ?? lineSlots[0]?.line;
  const activeSpeakerId = activeLine?.characterId ?? null;

  // Scene entrance flash / cut polish
  const sceneFadeIn = interpolate(localFrame, [0, 5], [0.25, 1], {
    extrapolateRight: "clamp",
  });
  const cameraTransform = getCameraTransform(
    scene.cameraMotion,
    localFrame,
    durationInFrames
  );

  // Featured characters on stage
  const stageChars: CharacterDTO[] = [];
  for (const cid of scene.featuredCharIds) {
    const found = charMap.get(cid);
    if (found) stageChars.push(found);
  }
  if (stageChars.length === 0 && activeSpeakerId) {
    const speaker = charMap.get(activeSpeakerId);
    if (speaker) stageChars.push(speaker);
  }
  const visibleChars = stageChars.slice(0, 2);

  // Karaoke word progression
  const words = activeLine
    ? activeLine.text.trim().split(/\s+/).filter(Boolean)
    : [];
  const lineProgress = activeLineSlot
    ? Math.min(
        1,
        Math.max(
          0,
          (frame - activeLineSlot.startFrame) /
            Math.max(1, activeLineSlot.durationInFrames - 4)
        )
      )
    : 0;
  const activeWordIdx = Math.min(
    words.length - 1,
    Math.floor(lineProgress * words.length)
  );

  const beatStyle = BEAT_BADGE_STYLE[scene.beatType] ?? BEAT_BADGE_STYLE.A_PLOT;
  const speakerChar = activeSpeakerId ? charMap.get(activeSpeakerId) : null;
  const speakerAccent = speakerChar?.avatarConfig.accentColor ?? "#E03E2D";

  const entrySpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const overallProgressPct = Math.min(
    100,
    (frame / Math.max(1, timeline.totalFrames)) * 100
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0E0E0D",
        overflow: "hidden",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Camera-transformed Background + Characters Layer */}
      <AbsoluteFill
        style={{
          transform: cameraTransform,
          transformOrigin: "center center",
          opacity: sceneFadeIn,
        }}
      >
        <LocationBackdrop
          locationKey={scene.locationKey}
          timeOfDay={scene.timeOfDay}
          mood={scene.mood}
          frame={frame}
        />

        {/* Viral Group Chat Card Mode when locationKey === GROUP_CHAT */}
        {scene.locationKey === "GROUP_CHAT" ? (
          <div
            style={{
              position: "absolute",
              top: 340,
              left: 130,
              right: 130,
              display: "flex",
              flexDirection: "column",
              gap: 28,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "20px 28px",
                backgroundColor: "rgba(255,255,255,0.06)",
                borderRadius: 20,
                border: "2px solid rgba(255,255,255,0.1)",
              }}
            >
              <span
                style={{
                  color: "#E03E2D",
                  fontWeight: 800,
                  fontSize: 28,
                  fontFamily: "monospace",
                }}
              >
                ● LIVE THREAD · 184 VIEWING
              </span>
              <span
                style={{
                  color: "#9E9A90",
                  fontSize: 24,
                  fontFamily: "monospace",
                }}
              >
                {scene.locationTag.split("·")[1]?.trim() || "NOW"}
              </span>
            </div>

            {lineSlots.map((slot, idx) => {
              const visible = frame >= slot.startFrame - 6;
              if (!visible) return null;
              const pop = spring({
                frame: Math.max(0, frame - slot.startFrame + 6),
                fps,
                config: { damping: 14, stiffness: 160 },
              });
              const isSystem = !slot.line.characterId;
              return (
                <div
                  key={slot.line.id}
                  style={{
                    transform: `translateY(${(1 - pop) * 32}px) scale(${0.94 + pop * 0.06})`,
                    opacity: pop,
                    backgroundColor: isSystem
                      ? "rgba(224, 62, 45, 0.22)"
                      : "rgba(30, 41, 54, 0.92)",
                    border: isSystem
                      ? "3px solid #E03E2D"
                      : "2px solid rgba(255,255,255,0.14)",
                    borderRadius: 28,
                    padding: "30px 34px",
                    alignSelf: idx % 2 === 0 ? "flex-start" : "flex-end",
                    maxWidth: "92%",
                  }}
                >
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 800,
                      letterSpacing: "0.08em",
                      color: isSystem ? "#FF7B6E" : "#E5A93B",
                      fontFamily: "monospace",
                      marginBottom: 10,
                    }}
                  >
                    {slot.line.speakerLabel}
                  </div>
                  <div
                    style={{
                      fontSize: 38,
                      lineHeight: 1.28,
                      fontWeight: 700,
                      color: "#F8F6F2",
                    }}
                  >
                    {slot.line.text}
                  </div>
                </div>
              );
            })}

            {/* Small reaction portrait in corner if character is featured */}
            {visibleChars[0] && (
              <div
                style={{
                  alignSelf: "flex-end",
                  marginTop: 20,
                  backgroundColor: "rgba(15, 16, 18, 0.85)",
                  border: `4px solid ${visibleChars[0].avatarConfig.accentColor}`,
                  borderRadius: 36,
                  padding: "16px 24px 0 24px",
                  overflow: "hidden",
                }}
              >
                <CharacterPortraitSVG
                  config={visibleChars[0].avatarConfig}
                  emotion={activeLine?.emotion ?? "SHOCKED"}
                  isSpeaking={activeSpeakerId === visibleChars[0].id}
                  talkPhase={(frame % 14) / 14}
                  size={270}
                  highlightRim
                />
              </div>
            )}
          </div>
        ) : (
          /* Standard Dramatic 1-Shot or 2-Shot Character Staging */
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 390,
              height: 820,
              display: "flex",
              alignItems: "flex-end",
              justifyContent:
                visibleChars.length === 1 ? "center" : "space-between",
              padding: visibleChars.length === 1 ? "0 80px" : "0 24px",
            }}
          >
            {visibleChars.map((char, idx) => {
              const isSpeaker = activeSpeakerId === char.id;
              const scale = isSpeaker
                ? 1.07
                : visibleChars.length > 1
                  ? 0.9
                  : 1.0;
              const dimOpacity =
                activeSpeakerId && !isSpeaker ? 0.62 : 1;
              const slideOffset =
                (1 - entrySpring) * (idx === 0 ? -44 : 44);

              return (
                <div
                  key={char.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    transform: `translateX(${slideOffset}px) scale(${scale})`,
                    opacity: dimOpacity,
                    filter:
                      activeSpeakerId && !isSpeaker
                        ? "brightness(0.75) saturate(0.85)"
                        : "drop-shadow(0 28px 42px rgba(0,0,0,0.65))",
                  }}
                >
                  {/* Character Nameplate Pill above active speaker */}
                  <div
                    style={{
                      marginBottom: -18,
                      zIndex: 4,
                      backgroundColor: isSpeaker
                        ? char.avatarConfig.accentColor
                        : "rgba(20, 19, 18, 0.85)",
                      color: isSpeaker ? "#FFFFFF" : "#D4CFC5",
                      border: `2px solid ${isSpeaker ? "#FFFFFF" : "rgba(255,255,255,0.2)"}`,
                      borderRadius: 999,
                      padding: "10px 26px",
                      fontSize: 24,
                      fontWeight: 800,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      fontFamily: "monospace",
                    }}
                  >
                    {char.name.split(" ")[0]}
                    {isSpeaker ? " · SPEAKING" : ""}
                  </div>

                  <CharacterPortraitSVG
                    config={char.avatarConfig}
                    emotion={
                      isSpeaker
                        ? (activeLine?.emotion ?? "TENSE")
                        : "TENSE"
                    }
                    isSpeaking={Boolean(isSpeaker && activeLineSlot)}
                    talkPhase={(frame % 12) / 12}
                    size={visibleChars.length === 1 ? 660 : 510}
                    highlightRim={isSpeaker}
                  />
                </div>
              );
            })}
          </div>
        )}
      </AbsoluteFill>

      {/* Top Broadcast HUD (Series Bug + Location/Time Tag + Beat Indicator) */}
      <div
        style={{
          position: "absolute",
          top: 56,
          left: 48,
          right: 48,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          {/* Series & Episode Bug */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              backgroundColor: "rgba(15, 14, 13, 0.82)",
              border: "2px solid rgba(255,255,255,0.14)",
              borderRadius: 14,
              padding: "12px 22px",
            }}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: 999,
                backgroundColor: "#E03E2D",
                opacity: frame % 30 < 18 ? 1 : 0.35,
              }}
            />
            <span
              style={{
                color: "#F4F1EA",
                fontWeight: 800,
                fontSize: 24,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              {seriesTitle} · EP 0{episode.episodeNumber}
            </span>
          </div>

          {/* Timecode + Scene Index */}
          <div
            style={{
              backgroundColor: "rgba(15, 14, 13, 0.82)",
              border: "2px solid rgba(255,255,255,0.14)",
              borderRadius: 14,
              padding: "12px 22px",
              color: "#D8D3C8",
              fontSize: 24,
              fontWeight: 700,
              fontFamily: "monospace",
            }}
          >
            SC {sceneIndex + 1}/{timeline.scenes.length} ·{" "}
            {formatTimecode(frame, fps)}
          </div>
        </div>

        {/* Location Tag + Beat Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(15, 14, 13, 0.88)",
              borderLeft: `8px solid ${beatStyle.bg}`,
              padding: "14px 24px",
              borderRadius: "4px 14px 14px 4px",
            }}
          >
            <div
              style={{
                color: "#F4F1EA",
                fontSize: 28,
                fontWeight: 800,
                letterSpacing: "0.06em",
                fontFamily: "monospace",
                textTransform: "uppercase",
              }}
            >
              {scene.locationTag}
            </div>
          </div>

          <div
            style={{
              backgroundColor: beatStyle.bg,
              color: beatStyle.color,
              padding: "12px 22px",
              borderRadius: 12,
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: "0.1em",
              fontFamily: "monospace",
            }}
          >
            {beatStyle.label}
          </div>
        </div>
      </div>

      {/* Stage Direction Subtle Director's Note */}
      {scene.stageDirection && (
        <div
          style={{
            position: "absolute",
            left: 56,
            right: 56,
            bottom: 535,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(14, 14, 13, 0.72)",
              border: "1.5px solid rgba(255,255,255,0.14)",
              borderRadius: 14,
              padding: "12px 24px",
              color: "#CFCAC0",
              fontSize: 24,
              fontStyle: "italic",
              textAlign: "center",
              lineHeight: 1.3,
              maxWidth: 920,
            }}
          >
            {scene.stageDirection}
          </div>
        </div>
      )}

      {/* Bold Karaoke-Style Vertical Captions Box */}
      {activeLine && (
        <div
          style={{
            position: "absolute",
            left: 48,
            right: 48,
            bottom: 108,
            backgroundColor: "rgba(13, 13, 12, 0.90)",
            border: `3px solid ${speakerAccent}`,
            borderRadius: 28,
            padding: "30px 38px 34px 38px",
            boxShadow: "0 24px 60px rgba(0,0,0,0.75)",
          }}
        >
          {/* Speaker Header + Delivery Cue */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 14,
                  height: 32,
                  borderRadius: 4,
                  backgroundColor: speakerAccent,
                }}
              />
              <span
                style={{
                  color: "#F8F6F2",
                  fontSize: 28,
                  fontWeight: 900,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  fontFamily: "monospace",
                }}
              >
                {activeLine.speakerLabel}
              </span>
            </div>
            <span
              style={{
                backgroundColor: "rgba(255,255,255,0.1)",
                color: "#E5A93B",
                padding: "6px 16px",
                borderRadius: 999,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "0.08em",
                fontFamily: "monospace",
              }}
            >
              {activeLine.emotion}
            </span>
          </div>

          {/* Karaoke Word-by-Word Highlighted Caption */}
          <div
            style={{
              fontSize: 48,
              lineHeight: 1.24,
              fontWeight: 900,
              letterSpacing: "-0.015em",
              display: "flex",
              flexWrap: "wrap",
              gap: "8px 14px",
            }}
          >
            {words.map((word, wIdx) => {
              const isActive = Boolean(activeLineSlot) && wIdx === activeWordIdx;
              const isSpoken = Boolean(activeLineSlot) && wIdx < activeWordIdx;
              return (
                <span
                  key={`${activeLine.id}-${wIdx}`}
                  style={{
                    color: isActive
                      ? "#111110"
                      : isSpoken
                        ? "#FFFFFF"
                        : "rgba(244,241,234,0.52)",
                    backgroundColor: isActive ? "#E5A93B" : "transparent",
                    padding: isActive ? "0px 12px" : "0px 2px",
                    borderRadius: 10,
                    transform: isActive ? "scale(1.06)" : "scale(1)",
                    display: "inline-block",
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>

          {activeLine.deliveryCue && (
            <div
              style={{
                marginTop: 18,
                fontSize: 22,
                color: "#A39E93",
                fontFamily: "monospace",
              }}
            >
              [{activeLine.deliveryCue}]
            </div>
          )}
        </div>
      )}

      {/* Subtle Bottom Progress Strip */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 10,
          backgroundColor: "rgba(255,255,255,0.14)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${overallProgressPct}%`,
            backgroundColor: "#E03E2D",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
