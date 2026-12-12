let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = !!value;
}

export function isMuted() {
  return muted;
}

export function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  } catch (e) {}
}

export const sfx = {
  play() { tone(520, 0.12, "triangle", 0.14, 760); },
  hit() { tone(180, 0.14, "sawtooth", 0.12, 70); tone(90, 0.18, "square", 0.08, 50); },
  block() { tone(320, 0.1, "sine", 0.1, 240); },
  draw() { tone(660, 0.06, "sine", 0.06, 880); },
  coin() { tone(880, 0.08, "sine", 0.1, 1320); tone(1320, 0.12, "sine", 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.12), i * 110)); },
  lose() { [400, 320, 240, 160].forEach((f, i) => setTimeout(() => tone(f, 0.25, "sawtooth", 0.08), i * 130)); },
  click() { tone(700, 0.05, "sine", 0.07); },
  heal() { tone(440, 0.2, "sine", 0.1, 660); },
};
