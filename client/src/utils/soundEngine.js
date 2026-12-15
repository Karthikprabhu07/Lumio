const SOUND_STORAGE_KEY = "lumio_sound_enabled";

let audioCtx = null;
let unlockBound = false;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      audioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

function detachUnlockListeners() {
  if (!unlockBound || typeof window === "undefined") return;
  window.removeEventListener("pointerdown", handleUserGestureUnlock, true);
  window.removeEventListener("keydown", handleUserGestureUnlock, true);
  unlockBound = false;
}

function handleUserGestureUnlock() {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "running") {
    detachUnlockListeners();
    return;
  }

  if (ctx.state === "suspended") {
    ctx
      .resume()
      .then(() => {
        if (ctx.state === "running") {
          detachUnlockListeners();
        }
      })
      .catch(() => {});
  }
}

function attachUnlockListeners() {
  if (unlockBound || typeof window === "undefined") return;
  unlockBound = true;
  window.addEventListener("pointerdown", handleUserGestureUnlock, { capture: true, passive: true });
  window.addEventListener("keydown", handleUserGestureUnlock, { capture: true, passive: true });
}

attachUnlockListeners();

async function resolvePlayableContext() {
  attachUnlockListeners();
  const ctx = getAudioContext();
  if (!ctx) return null;

  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return null;
    }
  }

  return ctx.state === "running" ? ctx : null;
}

export function isSoundEnabled() {
  try {
    const raw = localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw !== "false";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled) {
  const next = Boolean(enabled);
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(next));
  } catch {
    // Ignore storage access failures in private/restricted contexts
  }
  return next;
}

function scheduleChimeNote(ctx, destination, frequency, startTime) {
  const sineOsc = ctx.createOscillator();
  const triangleOsc = ctx.createOscillator();
  const sineMix = ctx.createGain();
  const triangleMix = ctx.createGain();
  const envelope = ctx.createGain();

  sineOsc.type = "sine";
  sineOsc.frequency.setValueAtTime(frequency, startTime);

  triangleOsc.type = "triangle";
  triangleOsc.frequency.setValueAtTime(frequency * 2, startTime);

  sineMix.gain.setValueAtTime(0.84, startTime);
  triangleMix.gain.setValueAtTime(0.16, startTime);

  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.exponentialRampToValueAtTime(0.12, startTime + 0.008);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.388);

  sineOsc.connect(sineMix);
  triangleOsc.connect(triangleMix);
  sineMix.connect(envelope);
  triangleMix.connect(envelope);
  envelope.connect(destination);

  sineOsc.start(startTime);
  triangleOsc.start(startTime);
  sineOsc.stop(startTime + 0.41);
  triangleOsc.stop(startTime + 0.41);
}

export async function playIncomingChime({ force = false } = {}) {
  if (!force && !isSoundEnabled()) return;

  const ctx = await resolvePlayableContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.setValueAtTime(2800, now);
  lowpass.Q.setValueAtTime(0.7, now);
  lowpass.connect(ctx.destination);

  scheduleChimeNote(ctx, lowpass, 659.25, now);
  scheduleChimeNote(ctx, lowpass, 987.77, now + 0.07);
}

export async function playSendTick() {
  if (!isSoundEnabled()) return;

  const ctx = await resolvePlayableContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.055);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.04, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.065);
}
