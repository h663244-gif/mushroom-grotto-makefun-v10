// WebAudio sounds for Mushroom Grotto. One job: short oscillator
// tones only — no audio files, no network, nothing copied.
let audioCtx = null;
let soundOn = true;

export function setSoundOn(value) {
  soundOn = value;
}

export function isSoundOn() {
  return soundOn;
}

function ensureCtx() {
  if (audioCtx) return audioCtx;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  return audioCtx;
}

function tone(freq, durationMs, type, gainValue, slideTo) {
  if (!soundOn) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + durationMs / 1000);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

export function playStepSound() {
  tone(340, 70, 'sine', 0.05);
}

export function playBlockedSound() {
  tone(120, 90, 'square', 0.04);
}

export function playSporeSound() {
  tone(880, 140, 'sine', 0.09, 1320);
}

export function playGlowcapSound() {
  tone(520, 120, 'triangle', 0.08, 780);
  setTimeout(() => tone(780, 160, 'triangle', 0.07, 1040), 90);
}

export function playBounceSound() {
  tone(240, 180, 'sine', 0.1, 720);
}

export function playCloudSound() {
  tone(420, 320, 'sawtooth', 0.06, 110);
}

export function playWinSound() {
  [523, 659, 784, 1047].forEach((freq, i) => {
    setTimeout(() => tone(freq, 220, 'triangle', 0.09), i * 130);
  });
}

export function playLoseSound() {
  tone(300, 400, 'sawtooth', 0.06, 90);
}

export function playSoundFor(eventName) {
  if (eventName === 'spore') playSporeSound();
  else if (eventName === 'glowcap') playGlowcapSound();
  else if (eventName === 'bounce') playBounceSound();
  else if (eventName === 'cloud') playCloudSound();
  else if (eventName === 'won') playWinSound();
  else if (eventName === 'lost') playLoseSound();
  else if (eventName === 'blocked' || eventName === 'sealed') playBlockedSound();
  else if (eventName === 'moved') playStepSound();
}
