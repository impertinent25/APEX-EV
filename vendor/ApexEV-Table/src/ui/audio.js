let ctx = null;
let enabled = true;
let masterVolume = 0.85;
const buffers = new Map();

export function setSoundEnabled(on) {
  enabled = on;
}

export function setMasterVolume(v) {
  masterVolume = Math.max(0, Math.min(1, v));
  try {
    localStorage?.setItem?.('apex_volume', String(masterVolume));
  } catch {
    /* noop */
  }
}

export function getMasterVolume() {
  return masterVolume;
}

export function loadVolumeFromStorage() {
  try {
    const v = Number(localStorage?.getItem?.('apex_volume'));
    if (!Number.isNaN(v)) masterVolume = Math.max(0, Math.min(1, v));
  } catch {
    /* noop */
  }
}

export function isSoundEnabled() {
  return enabled;
}

function ac() {
  if (!enabled) return null;
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.06, type = 'sine', vol = 0.08) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.value = vol * masterVolume;
  o.connect(g);
  g.connect(c.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.stop(c.currentTime + dur);
}

async function loadWav(name) {
  if (buffers.has(name)) return buffers.get(name);
  try {
    const res = await fetch(`./sfx/${name}.wav`);
    if (!res.ok) return null;
    const c = ac();
    if (!c) return null;
    const buf = await res.arrayBuffer();
    const audio = await c.decodeAudioData(buf);
    buffers.set(name, audio);
    return audio;
  } catch {
    return null;
  }
}

function playBuffer(audio) {
  const c = ac();
  if (!c || !audio) return false;
  const src = c.createBufferSource();
  const g = c.createGain();
  g.gain.value = masterVolume;
  src.buffer = audio;
  src.connect(g);
  g.connect(c.destination);
  src.start();
  return true;
}

export async function playNamed(name) {
  const wav = await loadWav(name);
  if (wav && playBuffer(wav)) return;
  const fallbacks = {
    deal: () => tone(420, 0.05, 'triangle', 0.05),
    fold: () => tone(180, 0.08, 'sawtooth', 0.04),
    check: () => tone(320, 0.04),
    chip_small: () => tone(520, 0.05),
    chip_large: () => {
      tone(520, 0.05);
      tone(640, 0.04);
    },
    win: () => {
      tone(523, 0.1);
      setTimeout(() => tone(659, 0.12), 80);
    },
    turn_alert: () => tone(880, 0.07, 'sine', 0.06),
    board_flop: () => tone(360, 0.08),
    board_turn: () => tone(440, 0.07),
    board_river: () => tone(520, 0.09),
    ui_tap: () => {
      tone(740, 0.028, 'sine', 0.028);
      setTimeout(() => tone(980, 0.022, 'triangle', 0.018), 18);
    },
    ui_shimmer: () => tone(620, 0.05, 'sine', 0.022)
  };
  fallbacks[name]?.();
}

export const sfx = {
  deal() {
    playNamed('deal');
  },
  fold() {
    playNamed('fold');
  },
  check() {
    playNamed('check');
  },
  chip() {
    playNamed('chip_small');
  },
  chipLarge() {
    playNamed('chip_large');
  },
  win() {
    playNamed('win');
  },
  yourTurn() {
    playNamed('turn_alert');
  },
  boardFlop() {
    playNamed('board_flop');
  },
  boardTurn() {
    playNamed('board_turn');
  },
  boardRiver() {
    playNamed('board_river');
  },
  uiTap() {
    playNamed('ui_tap');
  },
  uiShimmer() {
    playNamed('ui_shimmer');
  }
};

loadVolumeFromStorage();