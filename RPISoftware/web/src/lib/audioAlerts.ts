/**
 * Subtle, muteable Web Audio alert chimes for emergency dispatchers.
 * Zero external sound files required; respects mute state persisted in localStorage.
 */

const MUTE_KEY = "canary.audioMuted";

export function isAudioMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setAudioMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    /* ignore storage errors */
  }
}

export function playAlertChime(level: "warning" | "alarm" | "evacuation"): void {
  if (isAudioMuted() || typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones =
      level === "evacuation"
        ? [880, 660, 880]
        : level === "alarm"
          ? [740, 880]
          : [520];

    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = level === "evacuation" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.15);
    });
    window.setTimeout(() => void ctx.close(), 900);
  } catch {
    /* browser autoplay policy or audio unavailable */
  }
}
