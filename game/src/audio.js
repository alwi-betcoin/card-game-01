// MOONFALL DUEL — tiny WebAudio chimes, generated in code, no assets.
// Day plays a warm major arpeggio, night a low minor one, so the phase flip
// is audible before it is read. M toggles mute.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = "sine", gain = 0.08) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  select() { tone(660, 0, 0.08, "triangle", 0.05); },
  play() { tone(440, 0, 0.12, "triangle"); tone(660, 0.07, 0.14, "triangle"); },
  clash() { tone(140, 0, 0.25, "sawtooth", 0.06); tone(90, 0.05, 0.3, "square", 0.04); },
  hurt() { tone(220, 0, 0.2, "sawtooth", 0.05); tone(165, 0.1, 0.25, "sawtooth", 0.05); },
  phase(phaseId) {
    const notes = phaseId === "night" || phaseId === "dusk"
      ? [392, 311, 262] : [262, 330, 392];
    notes.forEach((f, i) => tone(f, i * 0.11, 0.35, "sine", 0.07));
  },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.5, "triangle", 0.09)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.5, "sine", 0.08)); },
};
