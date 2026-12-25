// Signalweg wie im Video: Drum-Maschinen + Loops -> Einzelkanäle mit EQ -> Mixer -> Master-Effekte -> Limiter
const SONG = Object.keys(KITS);
const TRACKS = {
  kick: { n: 'Kick', c: '#ff5a3c' }, rumble: { n: 'Rumble', c: '#ff9d2e' }, clap: { n: 'Clap', c: '#ffe04a' }, oh: { n: 'Hat', c: '#7ef0c0' },
  s1: { n: 'Sample 1', c: '#5cc8ff' }, s2: { n: 'Sample 2', c: '#9aa0ff' }, s3: { n: 'Sample 3', c: '#e58cff' }, s4: { n: 'Sample 4', c: '#ff8cb4' }
};
const isKit = k => k[0] !== 's';
const CH = { vox: 'Vocals', syn: 'Songs', hat: 'Hats', kick: 'Kick' };
const COLS = [{ n: 'Vocals', ch: 'vox' }, { n: 'Songs', ch: 'syn' }, { n: 'Ohne Voc.', ch: 'syn' }, { n: 'Loops', ch: 'syn' }];
const P = s => [...s].map(c => c === 'x' ? 1 : c === 'X' ? 2 : 0);
const pat = o => Object.fromEntries(Object.keys(TRACKS).map(k => [k, o[k] ? P(o[k]) : new Array(16).fill(0)]));
const FOUR = 'X...X...X...X...', OFF = '..X...X...X...X.', TWO4 = '....X.......X...';
const PATS = noHat => { const o = noHat ? '' : OFF; return [
  pat({ kick: FOUR, rumble: OFF, clap: TWO4, oh: o }), pat({ kick: 'X...X...X.......', rumble: '..X...X...X.....', clap: '....X.......X.X.', oh: o }),
  pat({ kick: FOUR, rumble: OFF }), pat({ clap: TWO4, oh: OFF }), pat({ kick: 'X...X...X...X.X.', rumble: '..X...X...X.....', clap: TWO4, oh: o }), pat({}), pat({}), pat({})]; };
const snd = (type, drive, vol) => ({ type, tune: 0, decay: .5, drive, tone: .5, vol, rev: 0, dly: 0, mute: false });
const KITSND = { kick: (n) => snd(n, .5, .9), rumble: n => snd(n, .5, .9), clap: n => snd(n, .3, KITS[n].cv), oh: n => snd(n, .3, KITS[n].hv) };
// Kit eines vermessenen Songs laden: Sounds und Tempo, Patterns nur auf Wunsch
const KIT = (S, n, pats) => { S.kit = n; S.bpm = KITS[n].bpm; S.key = KITS[n].key; for (const k in KITSND) if (S.snd[k].type !== '*') S.snd[k] = KITSND[k](n); if (pats) S.pats = PATS(KITS[n].nohat); };
const DEFAULT = () => { const S = { v: 2, qz: 16, bpm: 155, key: 9, swing: 0, pump: .75, pat: 0, inG: .5, outG: .8, slots: {}, nx: new Array(8).fill(null), ra: new Array(8).fill(null), snd: {},
  ch: Object.fromEntries(Object.keys(CH).map(k => [k, { hi: 0, mh: 0, ml: 0, lo: 0, flt: 0, rev: k === 'vox' ? .2 : 0, dly: k === 'vox' ? .12 : 0, vol: { vox: .82, syn: .82, hat: .92, kick: .74 }[k], mute: false }])) };
  for (const k in TRACKS) S.snd[k] = snd('', .3, .8); KIT(S, 'Kryptonit', 1); return S; };

class Engine {
  constructor(ctx, S) {
    this.ctx = ctx; this.S = S; this.buf = {}; this.custom = {}; this.clips = {}; this.playing = false; this.step = 0; this.q = []; this.active = [null, null, null, null]; this.next = [undefined, undefined, undefined, undefined];
    this.brk = false; this.nextBrk = null; this.build = null; this.nextPat = null; this.kickOut = false; this.buildLen = 4; this.acts = []; this.sr = ctx.sampleRate;
    const c = ctx, g = v => { const n = c.createGain(); n.gain.value = v; return n; }, f = (t, fr, q = .7) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = fr; n.Q.value = q; return n; }; this.g = g; this.f = f;
    const mk = chs => { const b = c.createBuffer(chs.length, chs[0].length, this.sr); chs.forEach((d, i) => b.copyToChannel(d, i)); return b; }; this.mk = mk;
    srand(77); const nz = new Float32Array(this.sr * 2).map(() => rnd()); this.nz = mk([nz]);
    // Master
    const curve = (fn, n = 2049) => { const w = c.createWaveShaper(), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = fn(i * 2 / (n - 1) - 1); w.curve = a; return w; };
    const M = this.M = { sum: g(1), gap: g(1), bld: f('highpass', 10), lp: f('lowpass', 20000), hp: f('highpass', 10), dry: g(1), wet: g(0), rin: g(1), rdry: g(1), roll: c.createDelay(1), rfb: g(0), rwet: g(0), post: g(1), gate: g(1), inG: g(1), drv: curve(x => Math.tanh(x * 1.15) / 1.0), lim: c.createDynamicsCompressor(), clip: curve(x => Math.abs(x) < .8 ? x : Math.sign(x) * (.8 + .19 * Math.tanh((Math.abs(x) - .8) / .19))), out: g(.8), an: c.createAnalyser(), xsend: g(0), xrev: g(0) };
    M.crush = curve(x => Math.round(Math.tanh(x * 2.2) * 5) / 5, 4097); M.clp = f('lowpass', 9000);
    M.sum.connect(M.gap).connect(M.bld).connect(M.hp).connect(M.lp); M.lp.connect(M.dry).connect(M.rin); M.lp.connect(M.crush).connect(M.clp).connect(M.wet).connect(M.rin);
    M.rin.connect(M.rdry).connect(M.post); M.rin.connect(this.rg = g(1)).connect(M.roll); M.roll.connect(M.rfb).connect(M.roll); M.roll.connect(M.rwet).connect(M.post);
    M.post.connect(M.gate).connect(M.inG).connect(M.drv).connect(M.lim).connect(M.clip).connect(M.out).connect(M.an).connect(c.destination);
    M.lim.threshold.value = -5; M.lim.knee.value = 3; M.lim.ratio.value = 14; M.lim.attack.value = .002; M.lim.release.value = .09; M.an.fftSize = 1024;
    // Hall + Echo
    const rev = c.createConvolver(); rev.buffer = mk(impulse(this.sr, 2.6)); this.rev = g(1); this.rev.connect(rev).connect(g(.75)).connect(M.post); M.post2 = M.post;
    this.dly = g(1); const d1 = c.createDelay(2), d2 = c.createDelay(2), fb = g(.42), h1 = f('highpass', 320), l1 = f('lowpass', 5200), mg = c.createChannelMerger(2); this.d1 = d1; this.d2 = d2; this.fb = fb;
    this.dly.connect(h1).connect(l1).connect(d1).connect(d2).connect(fb).connect(h1); d1.connect(mg, 0, 0); d2.connect(mg, 0, 1); mg.connect(g(.7)).connect(M.post);
    M.rin.connect(M.xsend).connect(this.dly); M.rin.connect(M.xrev).connect(this.rev);
    // Vier Kanalzüge
    this.C = {};
    for (const k in CH) { const o = this.C[k] = { in: g(1), lo: f('lowshelf', 110), ml: f('peaking', 380, .8), mh: f('peaking', 2400, .8), hi: f('highshelf', 7000), lp: f('lowpass', 20000), hp: f('highpass', 10), duck: g(1), vol: g(0), rev: g(0), dly: g(0), an: c.createAnalyser() }; o.an.fftSize = 512; o.in.connect(o.lo).connect(o.ml).connect(o.mh).connect(o.hi).connect(o.hp).connect(o.lp).connect(o.duck).connect(o.vol).connect(M.sum); o.vol.connect(o.an); o.vol.connect(o.rev).connect(this.rev); o.vol.connect(o.dly).connect(this.dly); }
    this.T = {};
    for (const k in TRACKS) { const t = this.T[k] = { vol: g(0), rev: g(0), dly: g(0) }; t.vol.connect(isKit(k) && k !== 'oh' ? this.C.kick.in : this.C.hat.in); t.an = c.createAnalyser(); t.an.fftSize = 512; t.vol.connect(t.an); t.vol.connect(t.rev).connect(this.rev); t.vol.connect(t.dly).connect(this.dly); }
    this.colG = COLS.map(o => { const n = g(1); n.connect(this.C[o.ch].in); return n; });
    this.apply(true); for (const k in TRACKS) this.render(k);
    const X = { tune: 0, decay: .45, drive: .3, tone: .5 }; this.fx = { snare: mk([renderDrum('snare', { ...X, type: 'x' }, 0, this.sr)]), noise: mk([renderDrum('noise', { ...X, type: 'Runter' }, 0, this.sr)]), crash: mk([renderDrum('crash', { ...X, type: 'x' }, 0, this.sr)]) };
  }
  set(p, v, now) { now ? p.value = v : p.setTargetAtTime(v, this.ctx.currentTime, .012); }
  apply(now) {
    const S = this.S, eq = v => v < 0 ? v * 28 : v * 7, M = this.M;
    for (const k in CH) { const s = S.ch[k], o = this.C[k]; for (const b of ['lo', 'ml', 'mh', 'hi']) this.set(o[b].gain, eq(s[b]), now); this.set(o.lp.frequency, s.flt < 0 ? 20000 * Math.pow(2, s.flt * 7.6) : 20000, now); this.set(o.hp.frequency, s.flt > 0 ? 20 * Math.pow(2, s.flt * 8.2) : 10, now); const q = Math.min(1, Math.abs(s.flt) * 5) * 5 + .5; this.set(o.lp.Q, s.flt < 0 ? q : .5, now); this.set(o.hp.Q, s.flt > 0 ? q : .5, now); this.set(o.vol.gain, s.mute ? 0 : s.vol * s.vol * 1.5, now); this.set(o.rev.gain, s.rev * s.rev * 1.2, now); this.set(o.dly.gain, s.dly * s.dly * 1.2, now); }
    for (const k in TRACKS) { const s = S.snd[k], o = this.T[k]; this.set(o.vol.gain, s.mute ? 0 : s.vol * s.vol, now); this.set(o.rev.gain, s.rev * s.rev, now); this.set(o.dly.gain, s.dly * s.dly, now); }
    this.set(M.inG.gain, Math.pow(2, (S.inG - .5) * 4) * .75, now); this.set(M.out.gain, S.outG * S.outG * 1.46, now);
    const st = 15 / S.bpm; this.set(this.d1.delayTime, st * 3, now); this.set(this.d2.delayTime, st * 3, now);
  }
  get root() { return 26 + ((this.S.key + 10) % 12); }
  render(k) { const t = this.S.snd[k].type; this.buf[k] = KITS[t] ? this.mk([renderDrum(k, this.S.snd[k], 0, this.sr)]) : null; }
  fxHit(k, t, v, r = 1) { const n = this.play1(this.fx[k], t, v * .4, this.M.sum, r); if (k !== 'snare') n.g.connect(this.rev); }
  play1(buf, t, vel, dest, rate = 1, dur) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vel; s.connect(g).connect(dest); s.start(t); if (dur) { g.gain.setValueAtTime(vel, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .015); s.stop(t + dur + .02); } return { s, g }; }
  hit(k, t, vel = 1, rate = 1) {
    const s = this.S.snd[k], cu = s.type === '*' && this.custom[k], b = cu || this.buf[k]; if (!b) return;
    const n = this.play1(b, t, vel, this.T[k].vol, rate * (cu ? Math.pow(2, s.tune / 12) : 1), cu ? Math.max(.03, b.duration * Math.min(1, s.decay * 2)) : 0);
    if (k === 'kick' || k === 'oh') { const o = this['l_' + k]; if (o) { o.g.gain.setTargetAtTime(0, t, .0015); } this['l_' + k] = n; }
    if (k === 'kick' && this.l_rumble) this.l_rumble.g.gain.setTargetAtTime(0, t, .001); if (k === 'rumble') this.l_rumble = n;
    if (k === 'kick' && !s.mute && !this.S.ch.kick.mute) this.duck(t);
  }
  duck(t) { const a = this.S.pump, st = 15 / this.S.bpm, D = (p, d) => { p.setTargetAtTime(1 - d, t, .003); p.setTargetAtTime(1, t + st * .75, st * .55); }; D(this.C.vox.duck.gain, a * .55); D(this.C.syn.duck.gain, a * .95); D(this.C.hat.duck.gain, a * .25); }
  slot(c, r) { return this.S.slots[c + '-' + r]; }
  // eigene Audiodatei: taktweise neu gestartet, dadurch immer im Raster
  audClip(col, r, bar0, bar, t, sd, from = 0) {
    const sl = this.slot(col, r), a = this.clips[col + '-' + r]; if (!sl || !a) return; const L = sd * (16 - from), i = ((bar - bar0) % sl.bars + sl.bars) % sl.bars;
    const fitd = a.fit && a.fitKey === this.fitKey(sl), b = fitd ? a.fit : a.raw, rate = fitd ? 1 : this.S.bpm / sl.bpm, off = fitd ? (i * 16 + from) * sd : sl.start + (i + from / 16) * 240 / sl.bpm; if (off >= b.duration) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; const v = sl.gain ?? .8, lead = i ? 0 : 0; g.gain.setValueAtTime(0, t + lead); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setValueAtTime(v, t + L); g.gain.linearRampToValueAtTime(0, t + L + .004); s.connect(g).connect(this.colG[col]); s.start(t, off); s.stop(t + L + .01); (this.live[col] ||= []).push(g); if (this.live[col].length > 3) this.live[col].shift();
  }
  fitKey(sl) { return [this.S.bpm, sl.bpm, sl.start, sl.bars, sl.semi].join(); }
  bar(b, t, sd) {
    const nx = this.S.nx[this.S.pat]; if (this.nextPat !== null && !this.hold) { this.S.pat = this.nextPat; this.nextPat = null; } else if (this.ran && nx) { this.S.pat = nx.p; if (nx.d) this.drop(t); } this.ran = true;
    if (!this.hold) { this.swap(b); this.doNow(); }
    if (this.build === 'arm' && !this.hold) { this.build = { b, len: this.buildLen }; this.brk = false; this.startBuild(t, sd * 16 * this.buildLen); }
    else if (this.build && this.build !== 'arm' && b >= this.build.b + this.build.len) { this.build = null; this.drop(t); this.nextBrk = null; }
    if (this.nextBrk !== null && !this.hold) { const was = this.brk; this.brk = this.nextBrk; this.nextBrk = null; if (was && !this.brk) this.drop(t); else if (!was && this.brk) this.fxHit('noise', t, .8); }
    for (let c = 0; c < 4; c++) { const a = this.active[c]; if (a && this.slot(c, a.r)) this.audClip(c, a.r, a.bar, b, t, sd); }
  }
  // Einsatz mitten im Takt: alles bleibt im Raster, der Song steigt an der passenden Stelle ein
  // Teile vom selben Song (join) laufen an derselben Stelle mit statt von vorn
  swap(b) { const ch = []; for (let c = 0; c < 4; c++) if (this.next[c] !== undefined) { const r = this.next[c]; this.active[c] = r === null ? null : { r, bar: this.join?.(c, r) ?? b }; this.next[c] = undefined; ch.push(c); } return ch; }
  doNow() { if (this.nextDO !== undefined) { this.drumsOff = this.nextDO; this.nextDO = undefined; } }
  mid(b, s, t, sd) {
    if (this.hold) return; this.doNow();
    if (this.nextPat !== null) { this.S.pat = this.nextPat; this.nextPat = null; }
    for (const c of this.swap(b)) { for (const g of this.live[c] || []) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .002); } this.live[c] = []; const a = this.active[c]; if (a && this.slot(c, a.r)) this.audClip(c, a.r, a.bar, b, t, sd, s); }
    if (this.nextBrk !== null) { const was = this.brk; this.brk = this.nextBrk; this.nextBrk = null; if (was && !this.brk) { this.drop(t); if (!this.drumsOff && !this.S.pats[this.S.pat].kick[s]) this.hit('kick', t, 1); } else if (!was && this.brk) this.fxHit('noise', t, .8); }
  }
  startBuild(t, L) {
    const c = this.ctx, M = this.M, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nz; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(9000, t + L); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.34, t + L * .97); g.gain.linearRampToValueAtTime(0, t + L);
    s.connect(f).connect(g).connect(M.post); s.start(t); s.stop(t + L + .02); this.riser = g;
    M.bld.frequency.setValueAtTime(20, t); const gp = t + L * (1 - .125 / (L / (240 / this.S.bpm))); M.bld.frequency.exponentialRampToValueAtTime(420, gp); M.bld.frequency.exponentialRampToValueAtTime(10, gp + (t + L - gp) * .4); M.gap.gain.setValueAtTime(1, gp - .01); M.gap.gain.linearRampToValueAtTime(0, gp); M.gap.gain.setValueAtTime(1, t + L - .001);
  }
  cancelBuild() { if (!this.build) return; const n = this.ctx.currentTime, M = this.M; if (this.build !== 'arm') { for (const [p, v] of [[M.bld.frequency, 10], [M.gap.gain, 1]]) { p.cancelScheduledValues(n); p.setTargetAtTime(v, n, .02); } if (this.riser) { this.riser.gain.cancelScheduledValues(n); this.riser.gain.setTargetAtTime(0, n, .03); } } this.build = null; }
  drop(t) { this.fxHit('crash', t, 1); const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = mtof(this.root); o.frequency.setValueAtTime(f * 3, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + .9); g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + 1); o.connect(g).connect(this.C.kick.in); o.start(t); o.stop(t + 1.05); }
  tick(n, t0) {
    const S = this.S, sd = 15 / S.bpm, s = n % 16, b = Math.floor(n / 16), t = t0 + (s % 2 ? S.swing * sd * .6 : 0);
    if (s === 0) this.bar(b, t0, sd); else if (s % (S.qz || 16) === 0) this.mid(b, s, t0, sd);
    const B = this.build && this.build !== 'arm' ? this.build : null, low = this.brk || B, pt = S.pats[S.pat];
    for (const k in TRACKS) { const v = pt[k][s], q = k === 'kick' || k === 'rumble'; if (!v || this.drumsOff || (k === 'rumble' && KITS[S.snd.rumble.type] && pt.kick[s] && !S.snd.kick.mute && !this.kickOut) || (low && q) || (B && k === 'clap') || (this.kickOut && q)) continue; const ra = k === 'clap' && S.ra[S.pat], vel = v === 1 ? .68 : 1;
      const go = (tt, x) => ra ? this.hit(k, tt, vel * (ra[2] + (ra[3] - ra[2]) * x), Math.pow(2, (ra[0] + (ra[1] - ra[0]) * x) / 12)) : this.hit(k, tt, vel);
      go(t, s / 16); if (v === 3) go(t + sd / 2, (s + .5) / 16); }
    if (B) { const p = (n - B.b * 16) / (B.len * 16), rate = p < .5 ? 4 : p < .75 ? 2 : 1; if (p < 1 - 2 / (B.len * 16)) { if (s % rate === 0) this.fxHit('snare', t, .3 + .6 * p, 1 + p * .45); if (p > .875) this.fxHit('snare', t + sd / 2, .3 + .5 * p, 1 + p * .45); } }
    this.q.push([t, n]);
  }
  start() { if (this.playing) return; this.live = []; this.playing = true; this.ran = false; this.step = 0; this.tn = this.ctx.currentTime + .08; this.q = []; for (let c = 0; c < 4; c++) if (this.active[c] && this.next[c] === undefined) this.next[c] = this.active[c].r; const run = () => { const now = this.ctx.currentTime; if (this.tn < now - .25) this.tn = now + .05; while (this.tn < now + .13) { this.tick(this.step++, this.tn); this.tn += 15 / this.S.bpm; } }; run(); this.timer = setInterval(run, 25); }
  stop() { clearInterval(this.timer); this.playing = false; this.cancelBuild(); this.brk = false; this.nextBrk = null; for (const l of this.live || []) for (const g of l || []) { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, this.ctx.currentTime, .01); } this.q = []; }
  launch(c, r) { const cur = this.active[c]?.r; const want = r === null || (cur === r && this.next[c] === undefined) || this.next[c] === r ? null : r; if (this.playing) this.next[c] = want === null && cur === undefined ? undefined : want; else this.active[c] = want === null ? null : { r: want, bar: 0 }; }
  // Beat-Repeat: der Puffer hält immer das zuletzt Gespielte
  roll(div) { const M = this.M, t = this.ctx.currentTime, S = (p, v) => p.setTargetAtTime(v, t, .002); if (div) { M.roll.delayTime.setValueAtTime(Math.min(.99, 240 / this.S.bpm / div), t); S(M.rfb.gain, 1); S(M.rwet.gain, 1); S(M.rdry.gain, 0); S(this.rg.gain, 0); } else { S(M.rfb.gain, 0); S(M.rwet.gain, 0); S(M.rdry.gain, 1); S(this.rg.gain, 1); } }
  // XY-Pad, x/y 0..1; null = loslassen
  xy(fx, x, y) {
    const M = this.M, T = (p, v, k = .015) => p.setTargetAtTime(v, this.ctx.currentTime, k), on = x !== null;
    if (fx === 'Filter') { T(M.lp.frequency, on && x < .47 ? 20000 * Math.pow(2, (x / .47 - 1) * 7.5) : 20000); T(M.hp.frequency, on && x > .53 ? 20 * Math.pow(2, (x - .53) / .47 * 8) : 10); T(M.lp.Q, on && x < .47 ? .5 + y * 13 : .5); T(M.hp.Q, on && x > .53 ? .5 + y * 13 : .5); }
    if (fx === 'Echo') { T(M.xsend.gain, on ? .25 + y * .75 : 0); T(this.fb.gain, on ? .45 + y * .45 : .42); const st = 15 / this.S.bpm; if (on) { const d = [1, 2, 3, 4][Math.min(3, x * 4 | 0)] * st; T(this.d1.delayTime, d, .03); T(this.d2.delayTime, d, .03); } else setTimeout(() => this.apply(), 1500); }
    if (fx === 'Hall') { T(M.xrev.gain, on ? .2 + y * 1.1 : 0); T(M.hp.frequency, on ? 20 * Math.pow(2, x * 6.5) : 10); }
    if (fx === 'Crush') { T(M.wet.gain, on ? y * .8 : 0); T(M.dry.gain, on ? 1 - y * .9 : 1); T(M.clp.frequency, on ? 700 * Math.pow(2, x * 4.4) : 9000); }
    if (fx === 'Noise') { if (on && !this.nzs) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.nz; s.loop = true; this.nzf = this.f('bandpass', 1000, 1.5); this.nzg = this.g(0); s.connect(this.nzf).connect(this.nzg).connect(M.post); s.start(); this.nzs = s; } if (this.nzs) { T(this.nzg.gain, on ? y * .5 : 0, on ? .02 : .08); if (on) T(this.nzf.frequency, 250 * Math.pow(2, x * 5.4)); } }
    if (fx === 'Gate') { if (this.lfo) { this.lfo.stop(); this.lfo.disconnect(); this.lfo = null; T(M.gate.gain, 1); } if (on) { const o = this.ctx.createOscillator(), g = this.g(y * .5); o.type = 'square'; o.frequency.value = this.S.bpm / 60 * [2, 4, 8, 16][Math.min(3, x * 4 | 0)]; const sm = this.f('lowpass', 400); o.connect(sm).connect(g).connect(M.gate.gain); T(M.gate.gain, 1 - y * .5); o.start(); this.lfo = o; } }
  }
}
