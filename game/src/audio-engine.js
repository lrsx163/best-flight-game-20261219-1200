// WebAudio engine hum, ring chime, cargo thump, damage buzz and landing fanfare. No audio files.
export function createAudioEngine() {
  let ctx = null, engineOsc = null, engineGain = null;
  function ensureAudio() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 72;
    engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  }
  function setEngine(throttle, flying) {
    if (!ctx || !engineOsc) return;
    engineOsc.frequency.setTargetAtTime(58 + throttle * 96, ctx.currentTime, 0.08);
    engineGain.gain.setTargetAtTime(flying ? 0.025 + throttle * 0.035 : 0, ctx.currentTime, 0.1);
  }
  function tone(freq, dur, type = "sine", gain = 0.12, delay = 0) {
    if (!ctx) return;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    const t = ctx.currentTime + delay;
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    ensureAudio, setEngine,
    ringChime() { tone(880, 0.22); tone(1318, 0.3, "sine", 0.1, 0.09); },
    cargoThump() { tone(96, 0.35, "triangle", 0.2); tone(660, 0.25, "sine", 0.1, 0.12); },
    damageBuzz() { tone(140, 0.18, "square", 0.06); },
    landingFanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, "triangle", 0.13, i * 0.13)); },
    crashBoom() { tone(58, 0.8, "sawtooth", 0.22); tone(38, 1.0, "triangle", 0.2, 0.05); },
  };
}
