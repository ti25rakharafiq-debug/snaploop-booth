/* Mesin suara sintetis 100% Web Audio API (tanpa file audio, aman offline). Layer 0. */
let ctx = null;
let master = null;
let noiseBuffer = null;
let enabled = true;

function ensureContext() {
  if (ctx && ctx.state !== "closed") return ctx;
  const Ctor = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
    const compressor = ctx.createDynamicsCompressor();
    compressor.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(compressor);
    noiseBuffer = null;
  } catch (err) {
    ctx = null;
  }
  return ctx;
}

/* Wajib terpanggil dari gesture user (iOS Safari). */
export function initAudio() {
  const ac = ensureContext();
  if (!ac) return Promise.resolve(false);
  try {
    const source = ac.createBufferSource();
    source.buffer = ac.createBuffer(1, 1, ac.sampleRate);
    source.connect(ac.destination);
    source.onended = () => source.disconnect();
    source.start(0);
  } catch (err) {
    /* unlock senyap gagal tidak fatal */
  }
  if (ac.state === "running") return Promise.resolve(true);
  /* resume() bisa menggantung tanpa gesture: batasi agar pemanggil tidak ikut macet */
  return Promise.race([resume(ac), new Promise((r) => setTimeout(r, 800))])
    .then(() => ac.state === "running");
}

/* Selalu mengembalikan Promise yang tidak pernah reject. */
function resume(ac) {
  try {
    return Promise.resolve(ac.resume()).catch(() => {});
  } catch (err) {
    return Promise.resolve();
  }
}

function withAudio(schedule) {
  if (!enabled) return;
  const ac = ensureContext();
  if (!ac) return;
  const run = () => {
    try {
      schedule(ac, ac.currentTime + 0.01);
    } catch (err) {
      /* audio tidak boleh menghentikan alur foto */
    }
  };
  if (ac.state === "running") run();
  else {
    const asked = Date.now();
    /* suara yang sudah basi dibuang agar tidak berbunyi menumpuk belakangan */
    resume(ac).then(() => {
      if (ac.state === "running" && Date.now() - asked < 600) run();
    });
  }
}

function tone(ac, { freq, endFreq, start, duration, type = "sine", peak = 0.2 }) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noise(ac, { start, duration, peak, filterType, freq }) {
  if (!noiseBuffer) {
    noiseBuffer = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.2), ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  const source = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  source.buffer = noiseBuffer;
  filter.type = filterType;
  filter.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
  source.start(start);
  source.stop(start + duration + 0.02);
}

export function playCountdownBeep(isFinal = false) {
  withAudio((ac, t) => {
    tone(ac, { freq: isFinal ? 1320 : 880, start: t, duration: isFinal ? 0.32 : 0.14, peak: 0.22 });
  });
}

export function playShutterSound() {
  withAudio((ac, t) => {
    /* cermin naik */
    noise(ac, { start: t, duration: 0.045, peak: 0.55, filterType: "highpass", freq: 1800 });
    tone(ac, { freq: 190, endFreq: 60, start: t, duration: 0.06, type: "triangle", peak: 0.45 });
    /* tirai menutup */
    noise(ac, { start: t + 0.085, duration: 0.07, peak: 0.4, filterType: "bandpass", freq: 2600 });
    tone(ac, { freq: 140, endFreq: 50, start: t + 0.085, duration: 0.05, type: "triangle", peak: 0.3 });
  });
}

export function playClickSound() {
  withAudio((ac, t) => {
    tone(ac, { freq: 620, endFreq: 420, start: t, duration: 0.05, type: "triangle", peak: 0.16 });
  });
}

export function playSuccessChime() {
  withAudio((ac, t) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      tone(ac, { freq, start: t + i * 0.09, duration: 0.35, peak: 0.16 });
    });
  });
}

export function setAudioEnabled(flag) {
  enabled = Boolean(flag);
}

export function isAudioEnabled() {
  return enabled;
}

if (typeof document !== "undefined") {
  const events = ["pointerdown", "touchend", "keydown"];
  const unlock = () => {
    initAudio().then((ok) => {
      if (ok) events.forEach((name) => document.removeEventListener(name, unlock, true));
    });
  };
  events.forEach((name) => document.addEventListener(name, unlock, true));
}
