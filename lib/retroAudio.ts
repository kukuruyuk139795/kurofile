import type { OutfitType } from "@/components/VoxelCharacter";

let audioCtx: AudioContext | null = null;
let soundEnabled = false;

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export async function setSoundEnabled(enabled: boolean): Promise<void> {
  soundEnabled = enabled;
  if (!enabled) return;

  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") {
    await ctx.resume();
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  offsetSec: number,
  durationSec: number,
  type: "triangle" | "sine" = "triangle",
  volume = 0.07,
  endFreq?: number
) {
  const start = ctx.currentTime + offsetSec;
  const end = start + durationSec;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), end);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(end + 0.01);
}

export function playOutfitSound(outfit: OutfitType): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (outfit) {
    case "sma": {
      // 4-note gentle retro school bell melody
      const notes = [659.25, 523.25, 587.33, 392.0];
      notes.forEach((n, idx) => {
        playTone(ctx, n, idx * 0.12, 0.16, "sine", 0.07);
      });
      break;
    }
    case "kuliah": {
      // Cheerful 3-note arpeggio
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((n, idx) => {
        playTone(ctx, n, idx * 0.08, 0.12, "triangle", 0.065);
      });
      break;
    }
    case "kerja": {
      // 2-note retro computer boot-up
      playTone(ctx, 440, 0, 0.09, "triangle", 0.065);
      playTone(ctx, 880, 0.1, 0.15, "sine", 0.075);
      break;
    }
    case "casual": {
      // Soft 2-note pop
      playTone(ctx, 392.0, 0, 0.07, "sine", 0.065, 440);
      playTone(ctx, 523.25, 0.075, 0.1, "sine", 0.07, 587.33);
      break;
    }
  }
}

export function playObjectSound(type: string): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (type) {
    case "jump":
    case "wave":
    case "relax_vibe": {
      // 8-bit jump sweep (rapid upward pitch)
      playTone(ctx, 290, 0, 0.14, "triangle", 0.075, 640);
      break;
    }
    case "lamp_toggle": {
      // Short switch click
      playTone(ctx, 880, 0, 0.045, "triangle", 0.07, 320);
      break;
    }
    case "drink_coffee": {
      // 2 soft bubble tones
      playTone(ctx, 340, 0, 0.08, "sine", 0.065, 500);
      playTone(ctx, 440, 0.095, 0.1, "sine", 0.07, 640);
      break;
    }
    case "code_boost":
    case "write_fast":
    case "study_focus": {
      // 5 rapid typing clicks spaced 55ms apart
      const freqs = [720, 840, 760, 880, 800];
      freqs.forEach((f, idx) => {
        playTone(ctx, f, idx * 0.055, 0.028, "triangle", 0.055);
      });
      break;
    }
    case "check_board":
    default: {
      // Soft confirmation blip
      playTone(ctx, 587.33, 0, 0.06, "sine", 0.06);
      playTone(ctx, 783.99, 0.06, 0.09, "sine", 0.065);
      break;
    }
  }
}
