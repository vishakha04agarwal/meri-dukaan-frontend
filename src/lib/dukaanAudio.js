let sharedAudioCtx = null;

function ensureAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    (sharedAudioCtx && sharedAudioCtx.state === "suspended" && (typeof window === "undefined" || window.__mdUserInteracted) ? (sharedAudioCtx && sharedAudioCtx.state === "suspended" && (typeof window === "undefined" || window.__mdUserInteracted) ? sharedAudioCtx.resume().catch(() => {}) : Promise.resolve()).catch(() => {}) : Promise.resolve()).catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(freq = 740, dur = 0.08, type = "sine", delay = 0, gainPeak = 0.08) {
  try {
    const enabled = localStorage.getItem("meridukaan_sound_muted") !== "1";
    if (!enabled) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const startAt = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startAt);
    osc.stop(startAt + dur + 0.02);
  } catch (_) {}
}

export function playDukaanSound(kind = "click") {
  switch (kind) {
    case "scan":
      playTone(880, 0.07, "triangle", 0, 0.09);
      playTone(1175, 0.09, "sine", 0.07, 0.08);
      break;
    case "add":
      playTone(760, 0.07, "sine", 0, 0.08);
      break;
    case "bill":
      playTone(659.25, 0.08, "triangle", 0, 0.09);
      playTone(880, 0.14, "sine", 0.08, 0.09);
      break;
    case "error":
      playTone(310, 0.11, "sawtooth", 0, 0.06);
      playTone(240, 0.14, "sine", 0.10, 0.06);
      break;
    default:
      playTone(640, 0.05, "sine", 0, 0.06);
      break;
  }
}

if (typeof window !== "undefined") {
  window.playDukaanSound = playDukaanSound;
  window.beep = (freq = 740, dur = 0.07) => playTone(freq, dur, "sine", 0, 0.08);
  ["pointerdown", "keydown"].forEach((ev) => {
    window.addEventListener(ev, () => ensureAudioContext(), { passive: true });
  });
}