export type NotificationTone = "success" | "warning" | "error" | "info";

export const NOTIFICATION_SOUND_STORAGE_KEY = "hmis_notification_sound_enabled";

let audioCtx: AudioContext | null = null;
let unlockBound = false;
let lastPlayedSignature = "";
let lastPlayedAt = 0;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return ctor || null;
}

function getOrCreateAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;
  try {
    if (!audioCtx || audioCtx.state === "closed") {
      audioCtx = new Ctor();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function isNotificationSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_SOUND_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== "false" && raw !== "0" && raw !== "off";
  } catch {
    return true;
  }
}

export function setNotificationSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NOTIFICATION_SOUND_STORAGE_KEY, enabled ? "true" : "false");
    window.dispatchEvent(
      new CustomEvent("hmis:notification-sound-preference", { detail: { enabled } }),
    );
  } catch {
    // ignore storage errors
  }
}

/**
 * Unlocks Web Audio on the first user gesture so browser/Tauri autoplay rules
 * do not silence notification chimes triggered after async API responses.
 */
export function ensureNotificationAudioUnlocked(): void {
  if (typeof window === "undefined" || unlockBound) return;
  unlockBound = true;

  const unlock = () => {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === "suspended") {
      void ctx.resume().catch(() => undefined);
    }
  };

  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
}

interface ToneNote {
  freq: number;
  startOffset: number;
  duration: number;
  type: OscillatorType;
  gain: number;
}

const TONE_PATTERNS: Record<NotificationTone, ToneNote[]> = {
  success: [
    { freq: 587.33, startOffset: 0, duration: 0.11, type: "sine", gain: 0.12 }, // D5
    { freq: 880.0, startOffset: 0.09, duration: 0.19, type: "triangle", gain: 0.11 }, // A5
  ],
  info: [
    { freq: 659.25, startOffset: 0, duration: 0.14, type: "sine", gain: 0.09 }, // E5
  ],
  warning: [
    { freq: 493.88, startOffset: 0, duration: 0.11, type: "triangle", gain: 0.12 }, // B4
    { freq: 493.88, startOffset: 0.15, duration: 0.14, type: "triangle", gain: 0.11 }, // B4
  ],
  error: [
    { freq: 349.23, startOffset: 0, duration: 0.14, type: "triangle", gain: 0.14 }, // F4
    { freq: 261.63, startOffset: 0.13, duration: 0.24, type: "sawtooth", gain: 0.08 }, // C4
  ],
};

export function playNotificationSound(tone: NotificationTone = "info", dedupeKey?: string): boolean {
  if (!isNotificationSoundEnabled()) return false;
  const now = Date.now();
  const signature = `${tone}:${String(dedupeKey || "").slice(0, 120)}`;
  if (dedupeKey && signature === lastPlayedSignature && now - lastPlayedAt < 650) {
    return false;
  }
  if (!dedupeKey && signature === lastPlayedSignature && now - lastPlayedAt < 350) {
    return false;
  }

  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => undefined);
    }

    const pattern = TONE_PATTERNS[tone] || TONE_PATTERNS.info;
    const baseTime = ctx.currentTime + 0.01;

    for (const note of pattern) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, baseTime + note.startOffset);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(tone === "error" ? 1100 : 2800, baseTime + note.startOffset);

      gainNode.gain.setValueAtTime(0.0001, baseTime + note.startOffset);
      gainNode.gain.linearRampToValueAtTime(note.gain, baseTime + note.startOffset + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(
        0.0001,
        baseTime + note.startOffset + note.duration,
      );

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(baseTime + note.startOffset);
      osc.stop(baseTime + note.startOffset + note.duration + 0.02);
    }

    lastPlayedSignature = signature;
    lastPlayedAt = now;
    return true;
  } catch {
    return false;
  }
}

const ERROR_TEXT_RE =
  /\b(failed|failure|error|unable|denied|unauthorized|forbidden|restricted|rejected|invalid|cannot|couldn't|not permitted|not licensed|403|401|500|exception|blocked)\b/i;
const WARNING_TEXT_RE =
  /\b(warning|attention|required|missing|incomplete|select a|check in|please enter|please select|duplicate|overdue|expired|alert|caution|hard stop|missed|unavailable|outstanding|low stock|review required)\b/i;
const INFO_TEXT_RE =
  /\b(calling|recalling|requested|posted|transferred|queued|processing|syncing|refreshing|updated to)\b/i;
const LOADING_ONLY_RE = /^\s*loading\b/i;

export function isLoadingOnlyNotification(text: string): boolean {
  const clean = String(text || "").trim();
  if (!clean) return true;
  return LOADING_ONLY_RE.test(clean) && !ERROR_TEXT_RE.test(clean);
}

export function inferNotificationTone(className: string, text: string): NotificationTone {
  const cls = ` ${String(className || "").toLowerCase()} `;
  if (
    /\b(is-error|error|is-danger|danger|is-bad|bad|is-failed|failed)\b/.test(cls)
  ) {
    return "error";
  }
  if (/\b(is-warning|warning|is-warn|warn|is-amber|is-caution)\b/.test(cls)) {
    return "warning";
  }
  if (/\b(is-info|info|is-calling)\b/.test(cls)) {
    return "info";
  }

  const hasSuccessClass = /\b(is-success|success|is-ok|ok)\b/.test(cls);
  const content = String(text || "").trim();
  if (ERROR_TEXT_RE.test(content)) return "error";
  if (WARNING_TEXT_RE.test(content)) return "warning";
  if (hasSuccessClass) return "success";
  if (INFO_TEXT_RE.test(content)) return "info";
  return "success";
}
