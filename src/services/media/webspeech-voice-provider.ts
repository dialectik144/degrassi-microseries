import type {
  IVoiceProvider,
  VoiceSynthesisRequest,
  VoiceSynthesisResult,
} from "./types";
import type { SceneDTO } from "@/types/studio";

export class WebSpeechVoiceProvider implements IVoiceProvider {
  readonly name = "Web Speech API + Procedural Synth (Phase 1 · $0)";
  readonly isPaid = false;
  private audioCtx: AudioContext | null = null;

  isSupported(): boolean {
    return (
      typeof window !== "undefined" &&
      typeof window.speechSynthesis !== "undefined"
    );
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (Ctx) {
        this.audioCtx = new Ctx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  speakLine(req: VoiceSynthesisRequest): VoiceSynthesisResult {
    const words = req.text.trim().split(/\s+/).filter(Boolean).length;
    const durationEstimateMs = Math.max(1200, Math.round((words / 2.9) * 1000));

    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(req.text);
        let pitch = req.pitch;
        let rate = req.rate;

        if (req.emotion === "ANGRY" || req.emotion === "SHOCKED") {
          rate = Math.min(1.25, rate + 0.08);
          pitch = Math.min(1.4, pitch + 0.06);
        } else if (req.emotion === "WHISPER" || req.emotion === "VULNERABLE") {
          rate = Math.max(0.85, rate - 0.1);
          utterance.volume = 0.72;
        }

        utterance.pitch = pitch;
        utterance.rate = rate;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore browser autoplay / speech errors gracefully
      }
    }

    return {
      provider: this.name,
      costUsd: 0,
      durationEstimateMs,
    };
  }

  playSceneSting(beatType: SceneDTO["beatType"]): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (beatType === "CLIFFHANGER") {
        // Low dramatic Degrassi cut-to-black bass drop
        osc.type = "triangle";
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.65);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.78);
      } else if (beatType === "COLD_OPEN") {
        // Sharp notification / tension pulse
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.18);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
      } else {
        // Subtle transition click / low pulse
        osc.type = "sine";
        osc.frequency.setValueAtTime(175, now);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch {
      // AudioContext blocked until user gesture
    }
  }

  stopAll(): void {
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // no-op
      }
    }
  }
}
