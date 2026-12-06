/* Game audio (Web Audio API):
   - engine from a real Prado J150 recording (SHIFTCAR, used with permission), with CC0 Freesound #379914
     "4WD Engine & Rev" as a fallback; tyre squeal from CC0 #628044 "palenie_opon"; pitch-shifted with RPM
   - an original Khaleeji-style loop, synthesised: tabl/darbuka/riq groove with layered hand claps,
     an oud-like pluck in maqam Bayati (with its quarter-tone) over a drone bass
   - synthesised sand rumble, wind and short event sounds; synthesised engine as a fallback
   If public/audio/khaleeji.mp3 exists it is played instead of the generated music. */

const BPM = 96;
const STEPS = 12;                          // one bar = 4 beats x 3 triplet steps (swung Gulf feel)
const STEP = 60 / BPM / 3;
const D3 = 146.83;
// Maqam Bayati on D: D, E half-flat, F, G, A, Bb, C, D (semitones from D)
const BAYATI = [0, 1.5, 3, 5, 7, 8, 10, 12, 13.5, 15, 17];
const freq = (deg, oct = 0) => D3 * 2 ** ((BAYATI[((deg % 7) + 7) % 7] + 12 * (Math.floor(deg / 7) + oct)) / 12);

// Original melody: [step within bar, scale degree, length in steps]; 4-bar phrases, null = rest bar
const PHRASES = [
  [[[0, 4, 2], [3, 3, 1], [4, 2, 2], [6, 1, 1], [7, 2, 2], [9, 0, 3]],
   [[0, 2, 1], [1, 3, 1], [2, 4, 2], [4, 5, 1], [5, 4, 1], [6, 3, 3], [9, 2, 3]],
   [[0, 4, 2], [3, 6, 1], [4, 5, 2], [6, 4, 1], [7, 3, 2], [9, 2, 1], [10, 1, 2]],
   [[0, 2, 3], [3, 1, 2], [6, 0, 6]]],
  [[[0, 7, 3], [3, 6, 1], [4, 5, 1], [5, 4, 1], [6, 5, 3], [9, 4, 3]],
   [[0, 3, 2], [2, 4, 1], [3, 5, 2], [5, 4, 1], [6, 3, 2], [8, 2, 1], [9, 1, 3]],
   [[0, 2, 1], [1, 1, 1], [2, 2, 1], [3, 4, 3], [6, 3, 1], [7, 2, 1], [8, 1, 1], [9, 2, 3]],
   [[0, 1, 2], [2, 0, 1], [3, 1, 3], [6, 0, 6]]],
];
const DUM = [0, 5, 6];
const TAK = [3, 9, 11];
const CLAP = [3, 9];

export function createAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
  const musicBus = ctx.createGain(); musicBus.gain.value = 0.32; musicBus.connect(comp);
  const sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(comp);

  // a little room for the music
  const verb = ctx.createConvolver();
  const ir = ctx.createBuffer(2, ctx.sampleRate * 1.6, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  verb.buffer = ir;
  const verbGain = ctx.createGain(); verbGain.gain.value = 0.22;
  verb.connect(verbGain); verbGain.connect(musicBus);

  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const noiseSrc = () => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; };

  /* ---------- percussion and instruments ---------- */
  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function dum(t, v = 1) {                       // deep tabl stroke
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.18);
    env(g, t, 0.004, 0.9 * v, 0.32);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.4);
  }
  function tak(t, v = 1) {                       // dry darbuka rim
    const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.4;
    env(g, t, 0.002, 0.45 * v, 0.07);
    n.connect(f); f.connect(g); g.connect(musicBus); n.start(t, Math.random()); n.stop(t + 0.1);
    const o = ctx.createOscillator(), g2 = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 520;
    env(g2, t, 0.002, 0.25 * v, 0.05);
    o.connect(g2); g2.connect(musicBus); o.start(t); o.stop(t + 0.08);
  }
  function clap(t, v = 1) {                      // tasfeeq: several hands, slightly apart
    for (let k = 0; k < 4; k++) {
      const tt = t + k * 0.009 + Math.random() * 0.006;
      const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 1100 + k * 180; f.Q.value = 0.9;
      env(g, tt, 0.001, 0.32 * v, 0.09);
      n.connect(f); f.connect(g); g.connect(musicBus); g.connect(verb); n.start(tt, Math.random()); n.stop(tt + 0.14);
    }
  }
  function riq(t, v) {                           // jingles
    const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'highpass'; f.frequency.value = 7000;
    env(g, t, 0.001, 0.12 * v, 0.05);
    n.connect(f); f.connect(g); g.connect(musicBus); n.start(t, Math.random()); n.stop(t + 0.07);
  }
  function oud(t, hz, len, v = 1) {              // plucked string: bright attack, quick decay, slight pitch settle
    const out = ctx.createGain(); out.gain.value = 0.0001;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
    lp.frequency.setValueAtTime(3800, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.35);
    for (const [type, mul, amp] of [['sawtooth', 1, 0.55], ['triangle', 2, 0.25], ['square', 1.004, 0.12]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(hz * mul * 1.012, t);
      o.frequency.exponentialRampToValueAtTime(hz * mul, t + 0.03);
      g.gain.value = amp;
      o.connect(g); g.connect(lp); o.start(t); o.stop(t + len + 0.6);
    }
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.38 * v, t + 0.006);
    out.gain.exponentialRampToValueAtTime(0.12 * v, t + 0.12);
    out.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(len, 0.25) + 0.45);
    lp.connect(out); out.connect(musicBus); out.connect(verb);
    // oud players re-pick long notes: a soft tremolo pick
    if (len > 0.5) oud(t + len * 0.55, hz, len * 0.45, v * 0.45);
  }
  // drone bass: D with a slow swell, A on the second half of some bars
  const drone = ctx.createOscillator(), droneF = ctx.createBiquadFilter(), droneG = ctx.createGain();
  drone.type = 'sawtooth'; drone.frequency.value = D3 / 2;
  droneF.type = 'lowpass'; droneF.frequency.value = 260;
  droneG.gain.value = 0.0001;
  drone.connect(droneF); droneF.connect(droneG); droneG.connect(musicBus);
  drone.start();

  /* ---------- scheduler ---------- */
  let step = 0, bar = 0, nextT = 0, timer = 0, musicOn = false, fileMusic = null;
  function schedule() {
    while (nextT < ctx.currentTime + 0.15) {
      const s = step % STEPS, t = nextT;
      const fill = bar % 8 === 7;               // a busier last bar every 8
      if (DUM.includes(s)) dum(t, s === 0 ? 1 : 0.75);
      if (TAK.includes(s) || (fill && s % 2 === 1)) tak(t, s === 11 ? 0.6 : 0.9);
      if (CLAP.includes(s) && bar % 4 !== 0) clap(t, 1);
      riq(t, s % 3 === 0 ? 1 : 0.45);
      if (s === 0) {
        droneG.gain.setTargetAtTime(0.14, t, 0.4);
        drone.frequency.setValueAtTime(bar % 4 === 2 ? freq(4, -1) / 2 : D3 / 2, t);
      }
      // melody: phrase A twice, phrase B twice, with a breathing bar every 16
      const phrase = PHRASES[Math.floor(bar / 8) % 2][bar % 4];
      if (bar % 16 !== 15 && phrase) {
        for (const [ps, deg, len] of phrase) if (ps === s) oud(t, freq(deg, bar % 8 >= 4 && deg < 3 ? 1 : 0), len * STEP);
      }
      nextT += STEP * (s % 3 === 1 ? 0.92 : s % 3 === 2 ? 1.08 : 1);   // gentle swing
      step++;
      if (step % STEPS === 0) bar++;
    }
  }

  /* ---------- engine, tyres, sand, wind ---------- */
  const eng = [ctx.createOscillator(), ctx.createOscillator(), ctx.createOscillator()];
  const engF = ctx.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 500; engF.Q.value = 2;
  const engG = ctx.createGain(); engG.gain.value = 0.0001;
  eng[0].type = 'sawtooth'; eng[1].type = 'sawtooth'; eng[2].type = 'sine';
  eng.forEach((o) => { o.connect(engF); o.start(); });
  engF.connect(engG); engG.connect(sfxBus);

  const squeal = noiseSrc(), sqF1 = ctx.createBiquadFilter(), sqF2 = ctx.createBiquadFilter(), sqG = ctx.createGain();
  sqF1.type = 'bandpass'; sqF1.frequency.value = 1500; sqF1.Q.value = 8;
  sqF2.type = 'bandpass'; sqF2.frequency.value = 2700; sqF2.Q.value = 10;
  sqG.gain.value = 0.0001;
  squeal.connect(sqF1); squeal.connect(sqF2); sqF1.connect(sqG); sqF2.connect(sqG); sqG.connect(sfxBus); squeal.start();

  const sand = noiseSrc(), sandF = ctx.createBiquadFilter(), sandG = ctx.createGain();
  sandF.type = 'lowpass'; sandF.frequency.value = 420; sandG.gain.value = 0.0001;
  sand.connect(sandF); sandF.connect(sandG); sandG.connect(sfxBus); sand.start();

  const wind = noiseSrc(), windF = ctx.createBiquadFilter(), windG = ctx.createGain();
  windF.type = 'bandpass'; windF.frequency.value = 600; windF.Q.value = 0.5; windG.gain.value = 0.0001;
  wind.connect(windF); windF.connect(windG); windG.connect(sfxBus); wind.start();

  /* ---------- recorded engine and tyres ---------- */
  // Engine sets, best first. Each layer is a loop and the RPM it was recorded at (measured from
  // its firing frequency); the game crossfades between neighbouring layers and pitch-shifts them.
  // prado_*: cut from SHIFTCAR's "Toyota Prado J 150 TX engine and exhaust note" video, used with permission.
  // engine_*: cut from CC0 Freesound #379914 "4WD Engine & Rev".
  const ENGINE_SETS = [
    { idle: 600, compress: false, layers: [['prado_idle', 588], ['prado_mid', 1810], ['prado_high', 3572]] },
    { idle: 900, compress: true, layers: [['engine_idle', 735], ['engine_load', 1330]] },
  ];
  const decode = async (name) => {
    const r = await fetch(`/audio/${name}.wav`);
    if (!r.ok) throw new Error(name);
    return ctx.decodeAudioData(await r.arrayBuffer());
  };
  const loopNode = (buf, dest) => {
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    src.connect(g); g.connect(dest); src.start();
    return { src, g };
  };
  let recEngine = null, recSqueal = null;
  (async () => {
    for (const set of ENGINE_SETS) {
      try {
        const bufs = await Promise.all(set.layers.map(([n]) => decode(n)));
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2000; lp.Q.value = 0.7;
        lp.connect(sfxBus);
        recEngine = { ...set, lp, layers: set.layers.map(([name, ref], i) => ({ name, ref, ...loopNode(bufs[i], lp) })) };
        break;
      } catch { /* try the next set */ }
    }
    try { recSqueal = loopNode(await decode('tyre_squeal'), sfxBus); } catch { /* synthesised fallback */ }
  })();

  /* Automatic gearbox: RPM follows road speed through Prado-like ratios, shift points depend on
     throttle, a torque-converter flare at launch, and wheelspin raises revs while drifting. */
  const RATIOS = [3.52, 2.04, 1.4, 1.0, 0.72], FINAL = 3.9, TYRE_R = 0.39;
  let rpm = 600, gear = 0, shiftHold = 0, thr = 0, override = null;
  function update({ speed = 0, throttle = false, slip = 0, onSand = false, paused = false, dt = 1 / 60 }) {
    const t = ctx.currentTime;
    if (override) { throttle = override.throttle; paused = false; }
    thr += ((throttle && !paused ? 1 : 0) - thr) * Math.min(1, dt * 5);           // smoothed pedal
    const idleRpm = recEngine?.idle ?? 900;
    const spin = throttle && slip > 0.25 ? 1 + 0.7 * Math.min(slip, 1) : 1;        // rear wheels spinning faster than the road
    const wheelRpm = (speed / (2 * Math.PI * TYRE_R)) * 60 * spin;
    let geared = wheelRpm * RATIOS[gear] * FINAL;
    shiftHold = Math.max(0, shiftHold - dt);
    if (shiftHold === 0) {
      if (gear < RATIOS.length - 1 && geared > 2300 + 2500 * thr) { gear++; shiftHold = 0.35; }
      else if (gear > 0 && geared < 1150 + 700 * thr) { gear--; shiftHold = 0.35; }
      geared = wheelRpm * RATIOS[gear] * FINAL;
    }
    const flare = idleRpm + thr * (speed < 10 ? 1700 : 600);                       // torque-converter slip
    let target = Math.max(geared, flare);
    if (paused || (speed < 0.3 && !throttle)) target = idleRpm;
    if (override) target = override.rpm;
    target = Math.min(target, 5600);
    rpm += (target - rpm) * Math.min(1, dt * (shiftHold > 0.2 ? 7 : target > rpm ? 4.5 : 3.5));
    const f = (rpm / 60) * 3;                                          // straight-six: 3 pulses per rev
    eng[0].frequency.setTargetAtTime(f, t, 0.03);
    eng[1].frequency.setTargetAtTime(f * 1.505, t, 0.03);
    eng[2].frequency.setTargetAtTime(f * 0.5, t, 0.03);
    engF.frequency.setTargetAtTime(380 + (throttle ? 1400 : 500) * (rpm / 5500), t, 0.05);
    if (recEngine) {
      engG.gain.setTargetAtTime(0.0001, t, 0.05);
      const L = recEngine.layers;
      // the CC0 set is recorded low, so its top end is compressed to avoid pitching it past ~3x
      const sRpm = recEngine.compress && rpm > 2200 ? 2200 + (rpm - 2200) * 0.5 : rpm;
      const level = paused ? 0.35 : 0.55 + 0.45 * thr;
      L.forEach((layer, i) => {
        // equal-power crossfade between the two layers whose reference RPMs bracket sRpm
        let w = 0;
        const lo = L[i - 1]?.ref, hi = L[i + 1]?.ref;
        if (sRpm <= layer.ref) w = lo === undefined ? 1 : Math.sin(Math.min(Math.max((sRpm - lo) / (layer.ref - lo), 0), 1) * Math.PI / 2);
        else w = hi === undefined ? 1 : Math.cos(Math.min(Math.max((sRpm - layer.ref) / (hi - layer.ref), 0), 1) * Math.PI / 2);
        layer.src.playbackRate.setTargetAtTime(Math.min(Math.max(sRpm / layer.ref, 0.6), 2.4), t, 0.04);
        layer.g.gain.setTargetAtTime(0.0001 + w * 0.6 * level, t, 0.06);
      });
      recEngine.lp.frequency.setTargetAtTime(paused ? 2000 : 3200 + 6000 * thr, t, 0.12);   // duller off-throttle, opens up on load
    } else {
      engG.gain.setTargetAtTime(paused ? 0.05 : 0.09 + (throttle ? 0.12 : 0.03), t, 0.06);
    }

    const sq = !paused && !onSand ? Math.min(Math.max((slip - 0.2) * 2.2, 0), 1) * Math.min(speed / 12, 1) : 0;
    if (recSqueal) {
      sqG.gain.setTargetAtTime(0.0001, t, 0.05);
      recSqueal.g.gain.setTargetAtTime(0.0001 + sq * 0.6, t, 0.05);
      recSqueal.src.playbackRate.setTargetAtTime(0.9 + Math.min(slip, 1) * 0.2, t, 0.1);
    } else {
      sqG.gain.setTargetAtTime(0.0001 + sq * 0.28, t, 0.05);
    }
    sqF1.frequency.setTargetAtTime(1300 + slip * 500, t, 0.1);
    sandG.gain.setTargetAtTime(!paused && onSand ? 0.0001 + Math.min(speed / 20, 1) * 0.35 : 0.0001, t, 0.1);
    windG.gain.setTargetAtTime(paused ? 0.0001 : 0.0001 + Math.min(speed / 40, 1) ** 2 * 0.12, t, 0.2);
    musicBus.gain.setTargetAtTime(!musicEnabled ? 0.0001 : paused ? 0.16 : 0.32, t, 0.3);
  }

  function event(name, amount = 1) {
    const t = ctx.currentTime;
    if (name === 'bank') {                       // drift scored: two quick notes up the maqam
      [[freq(4, 1), 0], [freq(7, 1), 0.09]].forEach(([hz, dt]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = hz;
        env(g, t + dt, 0.005, 0.25, 0.35);
        o.connect(g); g.connect(sfxBus); o.start(t + dt); o.stop(t + dt + 0.45);
      });
    } else if (name === 'bay') {
      [freq(0, 1), freq(2, 1), freq(4, 1)].forEach((hz, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = hz;
        env(g, t + i * 0.07, 0.005, 0.22, 0.6);
        o.connect(g); g.connect(sfxBus); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.7);
      });
    } else if (name === 'hit') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.2);
      env(g, t, 0.003, Math.min(0.8, 0.3 + amount * 0.05), 0.25);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.3);
      const n = noiseSrc(), f = ctx.createBiquadFilter(), g2 = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = 900;
      env(g2, t, 0.002, 0.35, 0.18);
      n.connect(f); f.connect(g2); g2.connect(sfxBus); n.start(t); n.stop(t + 0.25);
    }
  }

  let muted = false;
  let musicEnabled = true;
  return {
    async start() {
      if (ctx.state === 'suspended') await ctx.resume();
      if (musicOn) return;
      musicOn = true;
      try {
        const head = await fetch('/audio/khaleeji.mp3', { method: 'HEAD' });
        if (head.ok && (head.headers.get('content-type') || '').includes('audio')) {
          fileMusic = new Audio('/audio/khaleeji.mp3');
          fileMusic.loop = true;
          const src = ctx.createMediaElementSource(fileMusic);
          src.connect(musicBus);
          droneG.gain.value = 0;
          await fileMusic.play();
          return;
        }
      } catch { /* fall back to the generated loop */ }
      nextT = ctx.currentTime + 0.1;
      timer = setInterval(schedule, 40);
    },
    update,
    event,
    setMusic(on) {          // the generated Khaleeji loop; switched off while the radio plays
      musicEnabled = on;
      musicBus.gain.setTargetAtTime(on ? 0.32 : 0.0001, ctx.currentTime, 0.2);
      if (fileMusic) { if (on) fileMusic.play().catch(() => {}); else fileMusic.pause(); }
    },
    get music() { return musicEnabled; },
    get rpm() { return rpm; },
    get gear() { return gear + 1; },
    setOverride(o) { override = o; },   // engine test mode: { rpm, throttle } or null
    get recorded() { return { engine: recEngine ? recEngine.layers.map((l) => l.name) : null, squeal: !!recSqueal }; },
    setMuted(m) {
      muted = m;
      master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
    },
    get muted() { return muted; },
    // dev/testing: peak level of the mixed output over the last ~20 ms
    level() { const an = ctx.__an || (ctx.__an = (() => { const a = ctx.createAnalyser(); a.fftSize = 1024; master.connect(a); return a; })()); const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); },
    get state() { return ctx.state; },
    dispose() {
      clearInterval(timer);
      if (fileMusic) fileMusic.pause();
      ctx.close();
    },
  };
}
