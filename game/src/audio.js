// audio.js — tiny WebAudio engine hum + wind. Starts on first key/click, M mutes.
let ctx = null, engineOsc = null, engineGain = null, windGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination); engineOsc.start();
    const noise = ctx.createBufferSource();
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buf; noise.loop = true;
    const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 700;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination); noise.start();
  } catch { ctx = null; }
}

export function updateAudio(flight) {
  if (!ctx || !flight) return;
  const t = ctx.currentTime;
  const vol = muted ? 0 : 1;
  engineOsc.frequency.setTargetAtTime(48 + flight.throttle * 72, t, 0.1);
  engineGain.gain.setTargetAtTime(vol * (flight.engineOut ? 0 : 0.016 + flight.throttle * 0.03), t, 0.1);
  windGain.gain.setTargetAtTime(vol * Math.min(0.05, flight.speedKmh / 6000), t, 0.2);
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
