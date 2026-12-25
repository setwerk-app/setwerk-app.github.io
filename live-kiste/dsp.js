// Klangerzeugung als reine Rechenfunktionen. Läuft auf der Seite (Drums) und als Worker (Time-Stretch).
const TAU = Math.PI * 2;
const clampN = (x, a, b) => Math.min(b, Math.max(a, x));
let seed = 1;
const srand = s => { seed = s | 0 || 1; };
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 2147483648 - 1; };

function biquad(x, type, f, q, sr, gain = 0) {
  f = clampN(f, 15, sr * 0.47);
  const w = TAU * f / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = Math.pow(10, gain / 40);
  let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; }
  else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; }
  else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}
const drive = (x, k) => { if (k <= 0.01) return x; const n = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / n; return x; };
function finish(x, sr, peak = 0.95, fade = 0.008) {
  let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v));
  const n = Math.min(x.length, Math.floor(fade * sr));
  for (let i = 0; i < x.length; i++) x[i] *= peak / m;
  for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n;
  return x;
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function metal(N, sr, base) {
  const r = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523], x = new Float32Array(N);
  r.forEach((k, j) => { let ph = j * .17; const inc = base * k / sr; for (let i = 0; i < N; i++) { ph += inc; x[i] += (ph % 1) < .5 ? .16 : -.16; } });
  return x;
}
function snare(type, p, sr) {
  const len = .05 + p.decay * .2, N = Math.floor(sr * len * 4.5), x = new Float32Array(N), n = new Float32Array(N), k = Math.pow(2, p.tune / 12); let a = 0; srand(19);
  for (let i = 0; i < N; i++) { const t = i / sr; a += (190 + 160 * Math.exp(-t / .012)) * k / sr; x[i] = Math.sin(TAU * a) * Math.exp(-t / (.045 + len * .25)); n[i] = rnd() * Math.exp(-t / len); }
  biquad(n, 'hp', type === 'Dunkel' ? 700 : 1700, .7, sr); biquad(n, 'lp', 3500 * Math.pow(2, p.tone * 2), .7, sr);
  for (let i = 0; i < N; i++) x[i] = x[i] * .8 + n[i] * (type === 'Rauschig' ? 1.3 : .75);
  drive(x, 1.2 + p.drive * 7); return finish(x, sr, .88);
}
function noiseHit(type, p, sr) {
  const len = .1 + p.decay * 1.1, N = Math.floor(sr * len), x = new Float32Array(N); let lp = 0, bp = 0; srand(23);
  for (let i = 0; i < N; i++) {
    const u = i / N, up = type === 'Hoch', co = (up ? 500 + 8000 * u * u : 9000 * Math.pow(1 - u, 1.6) + 300) * Math.pow(2, p.tone - .5 + p.tune / 12), w = 2 * Math.sin(Math.PI * Math.min(co, sr / 7) / sr);
    lp += w * bp; bp += w * (rnd() - lp - .45 * bp); x[i] = bp * (up ? u * u : Math.pow(1 - u, 1.8));
  }
  drive(x, 1 + p.drive * 4); return finish(x, sr, .7);
}
function crash(type, p, sr) {
  const len = .35 + p.decay * 1.1, N = Math.floor(sr * len * 2.6), x = metal(N, sr, 510 * Math.pow(2, p.tune / 12)); srand(29);
  for (let i = 0; i < N; i++) { const t = i / sr; x[i] = (x[i] * .7 + rnd() * (type === 'Dunkel' ? .5 : .85)) * (.5 * Math.exp(-t / .05) + .7 * Math.exp(-t / len)); }
  biquad(x, 'hp', (type === 'Dunkel' ? 1800 : 4200) * Math.pow(2, p.tone - .5), .7, sr); drive(x, 1 + p.drive * 4); return finish(x, sr, .75);
}

const lerpT = (ts, vs, t) => { if (t <= ts[0]) return vs[0]; for (let i = 1; i < ts.length; i++) if (t < ts[i]) { const f = (t - ts[i - 1]) / (ts[i] - ts[i - 1]); return Math.exp(Math.log(vs[i - 1] + 1e-5) * (1 - f) + Math.log(vs[i] + 1e-5) * f); } return vs[vs.length - 1]; };
// Anregung in Bänder teilen und jedes Band auf die gemessene Hüllkurve bringen
function bands(exc, M, sr, k, tone, stretchT) {
  const N = exc.length, out = new Float32Array(N), W = Math.round(sr * .003);
  M.env.forEach((ev, j) => {
    const lo = M.ed[j] * k, hi = Math.min(sr * .46, M.ed[j + 1] * k), y = exc.slice(); biquad(y, 'hp', lo, .54, sr); biquad(y, 'hp', lo, 1.31, sr); biquad(y, 'lp', hi, .54, sr); biquad(y, 'lp', hi, 1.31, sr);
    const c = new Float64Array(N + 1); for (let i = 0; i < N; i++) c[i + 1] = c[i] + y[i] * y[i];
    const g = Math.pow(2, (tone - .5) * 2.4 * (j / (M.env.length - 1) * 1.6 - .3));
    const v = new Float32Array(N); for (let i = 0; i < N; i++) { const a = Math.max(0, i - W), b = Math.min(N, i + W), rms = Math.sqrt((c[b] - c[a]) / (b - a)) + 1e-6; v[i] = y[i] / rms * lerpT(M.t, ev, i / sr * 1000 / stretchT) * g; }
    biquad(v, 'hp', lo * .9, .8, sr); biquad(v, 'lp', hi * 1.1, .8, sr); for (let i = 0; i < N; i++) out[i] += v[i];
  }); return out;
}
/* Tieftonverlauf als Kurve durch gemessene Umkehrpunkte: t in ms, v = Auslenkung */
function curve(t, v, N, sr, k) {
  const x = new Float32Array(N); let j = 0;
  for (let i = 0; i < N; i++) { const q = i / sr * 1000 * k; while (j < t.length - 2 && q > t[j + 1]) j++; const u = clampN((q - t[j]) / (t[j + 1] - t[j]), 0, 1); x[i] = v[j] + (v[j + 1] - v[j]) * (.5 - .5 * Math.cos(Math.PI * u)); }
  return x;
}
/* Kick (part 'k') oder Rumble (part 'r') eines vermessenen Songs. Pegel bleibt erhalten, damit beide Teile nahtlos passen. */
function kitLow(name, part, p, sr) {
  const M = KITS[name][part], k = Math.pow(2, p.tune / 12), len = M.len / k * Math.min(1, .15 + p.decay * 1.7), N = Math.floor(sr * (len + 5) / 1000), low = curve(M.lt, M.lv, N, sr, k), ex = new Float32Array(N); srand(71);
  let s = 0; for (let i = 0; i < N; i++) { const t = i / sr * 1000, mix = part === 'r' ? .97 : clampN((t - 20) / 35, 0, .97); s = Math.tanh(low[i] * 7 + 1.2) + .5 * Math.tanh(low[i] * 22 - 2); ex[i] = rnd() * .5 * (1 - mix) + (s + rnd() * .012) * mix; }
  if (part === 'k') { let a = 0, b = 0; for (let i = 0; i < N; i++) { const t = i / sr * 1000; if (t > 45) break; a += (250 + 500 * Math.exp(-t / 5)) / sr; b += (600 + 1500 * Math.exp(-t / 4)) / sr; const g = clampN((45 - t) / 25, 0, 1); ex[i] += g * (.35 * Math.sin(TAU * a) + .25 * Math.sin(TAU * b)); } }
  const hi = bands(ex, M, sr, 1, p.tone, 1 / k), g = .5 + p.drive, x = new Float32Array(N);
  // Klarheit: Mulm um 280 Hz raus, Anschlag und Obertöne nach vorn
  biquad(hi, 'pk', 280, .9, sr, part === 'k' ? -4 : -7); biquad(hi, 'pk', 2600, .7, sr, part === 'k' ? 3 : -3); biquad(hi, 'pk', 900, .9, sr, part === 'k' ? 2.5 : 0);
  const cl = new Float32Array(N); if (part === 'k') { srand(83); let a = 0; for (let i = 0; i < Math.min(N, sr * .03); i++) { const t = i / sr; a += (420 + 4200 * Math.exp(-t / .0022)) / sr; cl[i] = (Math.sin(TAU * a) * .8 * Math.exp(-t / .006) + rnd() * .55 * Math.exp(-t / .0035)); } biquad(cl, 'hp', 1100, .7, sr); }
  // Klick nur so weit auffüllen, bis der Anschlag deutlich genug ist
  let cg = 0; if (part === 'k') { const n = Math.min(N, Math.round(sr * .012)), e = y => { const z = biquad(y.slice(0, n), 'hp', 2000, .7, sr); let q = 0; for (const v of z) q += v * v; return Math.sqrt(q / n); }; const want = .125 * Math.pow(2, (p.tone - .5) * 3), has = e(hi) * g; if (has < want) cg = Math.sqrt(want * want - has * has) / (e(cl) + 1e-6); }
  const lv = part === 'k' ? 1 : .86;
  for (let i = 0; i < N; i++) { const t = i / sr * 1000, att = part === 'k' ? 1 + .15 * Math.exp(-t / 14) : 1; x[i] = lv * (low[i] + hi[i] * g * att + cl[i] * cg) * clampN((len + 4 - t) / 4, 0, 1) * clampN(t / (part === 'r' ? 1.5 : .3), 0, 1); const u = Math.abs(x[i]); if (u > .85) x[i] = Math.sign(x[i]) * (.85 + .3 * Math.tanh((u - .85) / .3)); }
  if (p.drive > .52) { const q = (p.drive - .5) * 7; for (let i = 0; i < N; i++) x[i] = Math.tanh(x[i] * q) / Math.tanh(q); }
  for (let i = 0; i < N; i++) x[i] *= .95; return x;
}
function kitNoise(name, part, p, sr) {
  const M = KITS[name][part], st = .5 + p.decay, N = Math.floor(sr * M.len * st / 1000), ex = new Float32Array(N), k = Math.pow(2, p.tune / 12); srand(part === 'h' ? 77 : 79);
  for (let i = 0; i < N; i++) ex[i] = rnd();
  const x = bands(ex, M, sr, k, p.tone, st), H = part === 'h'; biquad(x, 'hp', H ? 2200 : 260, .7, sr); biquad(x, 'pk', H ? 9500 : 3400, .8, sr, H ? 3 : 3.5); if (!H) biquad(x, 'pk', 520, 1, sr, -3);
  for (let i = 0; i < N; i++) { const t = i / N; x[i] *= (1 + .9 * Math.exp(-i / sr / .005)) * (1 - .55 * t); } // Anschlag knackiger, Fahne kürzer
  if (p.drive > .3) drive(x, 1 + (p.drive - .3) * 8); return finish(x, sr, .9, .004);
}
function renderDrum(id, s, f0, sr) {
  if (KITS[s.type]) return id === 'kick' ? kitLow(s.type, 'k', s, sr) : id === 'rumble' ? kitLow(s.type, 'r', s, sr) : kitNoise(s.type, id === 'oh' ? 'h' : 'c', s, sr);
  return id === 'snare' ? snare('909', s, sr) : id === 'noise' ? noiseHit(s.type, s, sr) : crash('Hell', s, sr);
}
function impulse(sr, secs) {
  const N = Math.floor(sr * secs), L = new Float32Array(N), R = new Float32Array(N); srand(61);
  for (const c of [L, R]) { let lp = 0; for (let i = 0; i < N; i++) { const t = i / sr, a = .75 * Math.exp(-t * 1.1) + .06; lp += a * (rnd() - lp); c[i] = t < .012 ? 0 : lp * Math.exp(-t * 6.9 / secs); } biquad(c, 'hp', 190, .7, sr); }
  return [L, R];
}
/* WSOLA: ändert die Länge, die Tonhöhe bleibt */
function stretch(chs, ratio, sr) {
  const n = chs[0].length, N = Math.max(1, Math.round(n * ratio));
  if (Math.abs(ratio - 1) < 1e-4) return chs.map(c => c.slice());
  const H = Math.floor(sr * .032), S = Math.floor(sr * .012), out = chs.map(() => new Float32Array(N)), mono = new Float32Array(n);
  for (const c of chs) for (let i = 0; i < n; i++) mono[i] += c[i];
  let prev = 0;
  for (let k = 0, o = 0; o < N; k++, o += H) {
    const ideal = Math.round(o / ratio); let best = k ? ideal : 0;
    if (k) {
      const ref = prev + H; let bs = -1e9;
      const score = d => { const p = ideal + d; if (p < 0 || p + H >= n || ref + H >= n) return -1e9; let c = 0, e = 1e-6; for (let i = 0; i < H; i += 8) { c += mono[ref + i] * mono[p + i]; e += mono[p + i] * mono[p + i]; } return c / Math.sqrt(e); };
      for (let d = -S; d <= S; d += 6) { const s = score(d); if (s > bs) { bs = s; best = ideal + d; } }
      const b0 = best - ideal; for (let d = b0 - 5; d <= b0 + 5; d++) { const s = score(d); if (s > bs) { bs = s; best = ideal + d; } }
    }
    for (let c = 0; c < chs.length; c++) { const s = chs[c], y = out[c]; for (let i = 0; i < 2 * H && o + i < N; i++) { const p = best + i, w = i < H ? (k ? .5 - .5 * Math.cos(Math.PI * i / H) : 1) : .5 + .5 * Math.cos(Math.PI * (i - H) / H); if (p >= 0 && p < n) y[o + i] += s[p] * w; } }
    prev = best;
  }
  return out;
}
// Stück für Stück ab jedem Achtel neu ansetzen: so bleibt jeder Schlag exakt im Raster
function stretchGrid(chs, ratio, sr, seg) {
  if (!seg || Math.abs(ratio - 1) < 1e-4) return stretch(chs, ratio, sr);
  const n = chs[0].length, N = Math.round(n * ratio), out = chs.map(() => new Float32Array(N)), S = seg * sr, X = Math.round(sr * .006), T = Math.round(sr * .08);
  for (let k = 0; k * S < n; k++) {
    const a = Math.round(k * S), o = Math.round(k * S * ratio), e = Math.min(N, Math.round((k + 1) * S * ratio)), pre = k ? X : 0, len = e - o + pre, end = e < N; if (len < 64) break;
    const y = stretch(chs.map(c => { const b = new Float32Array(Math.ceil(len / ratio) + T); b.set(c.subarray(a - pre, Math.min(n, a - pre + b.length))); return b; }), ratio, sr);
    for (let c = 0; c < chs.length; c++) for (let i = 0; i < len; i++) { let w = 1; if (k && i < X) w = i / X; if (end && i >= len - X) w = Math.min(w, (len - i) / X); out[c][o - pre + i] += y[c][i] * w; }
  }
  return out;
}
function resample(chs, r) { const N = Math.max(1, Math.round(chs[0].length / r)); return chs.map(c => { const y = new Float32Array(N); for (let i = 0; i < N; i++) { const p = i * r, j = p | 0, f = p - j; y[i] = (c[j] || 0) * (1 - f) + (c[j + 1] || 0) * f; } return y; }); }
function fit(chs, ratio, semi, sr, seg) { const r = Math.pow(2, semi / 12), y = stretchGrid(chs, ratio * r, sr, seg); return semi ? resample(y, r) : y; }

/* Tempo auf 0,01 BPM genau (sonst driften ganze Songs weg) und Lage der ersten Zählzeit */
function detectBeat(x, sr) {
  const h = Math.round(sr / 200), n = Math.min(60000, Math.floor(x.length / h)), hi = new Float32Array(n), lo = new Float32Array(n); let l = 0; const a = 1 - Math.exp(-TAU * 140 / sr);
  for (let i = 0; i < n; i++) { let s = 0, t = 0; for (let j = 0; j < h; j++) { const v = x[i * h + j]; l += a * (v - l); t += l * l; s += Math.abs(v - l); } hi[i] = Math.log(2e-3 + s / h); lo[i] = Math.log(4e-3 + Math.sqrt(t / h)); }
  const d = new Float32Array(n); let m = 0; for (let i = 1; i < n; i++) { d[i] = Math.max(0, hi[i] - hi[i - 1]) + Math.max(0, lo[i] - lo[i - 1]); m += d[i] / n; } for (let i = 0; i < n; i++) d[i] -= m;
  const fr = sr / h, sc = (b, ks) => { let s = 0; for (const k of ks) { const L = 60 * fr * k / b, q = L | 0, f = L - q; if (q + 2 > n * .8) break; let c = 0; for (let i = 0; i + q + 1 < n; i++) c += d[i] * (d[i + q] * (1 - f) + d[i + q + 1] * f); s += c * n / (n - q); } return s; };
  let bpm = 120, best = -1e9; for (let b = 80; b <= 178; b += .25) { const v = sc(b, [1, 2, 4]) * (b < 90 ? .9 : 1); if (v > best) { best = v; bpm = b; } }
  if (n > fr * 12) for (const [w, st, ks] of [[.4, .05, [8, 16]], [.08, .01, [32, 64, 128]]]) { const c = bpm; best = -1e9; for (let b = c - w; b <= c + w; b += st) { const v = sc(b, ks); if (v > best) { best = v; bpm = b; } } }
  if (Math.abs(bpm - Math.round(bpm)) < .07) bpm = Math.round(bpm);
  // Schläge mit viel Bass übereinanderlegen; die Kick ist da, wo der Klick am steilsten einsetzt
  const y = x.slice(), z = x.slice(); biquad(y, 'hp', 1000, .7, sr); biquad(y, 'lp', 9000, .7, sr); biquad(z, 'lp', 120, .7, sr); biquad(z, 'lp', 120, .7, sr); const mid = x.slice(); biquad(mid, 'hp', 300, .7, sr); biquad(mid, 'lp', 900, .7, sr);
  const N = 60 / bpm * sr, W = 22, nb = Math.floor(x.length / N) - 1, C = Math.floor(N / W); if (nb < 4) return { bpm, beat: 0, conf: 0 };
  const low = []; for (let q = 0; q < nb; q++) { let e = 0; const a = Math.round(q * N); for (let i = 0; i < N; i += 16) e += z[a + i] * z[a + i]; low.push(e); } const thr = Math.max(...low) * .3, B = new Float32Array(C);
  for (let q = 0; q < nb; q++) if (low[q] > thr) { const a = Math.round(q * N); for (let c = 0; c < C; c++) { let e = 0, g = 0; for (let i = 0; i < W; i += 2) { e += Math.abs(y[a + c * W + i]); g += Math.abs(mid[a + c * W + i]); } B[c] += Math.log(e / 11 + 2e-3) + 1.5 * Math.log(g / 11 + 4e-3); } }
  let k = 0, v = -1e9; for (let c = 0; c < C; c++) { let u = 0; for (let i = 0; i < 7; i++) u += B[(c + i) % C] / 7; for (let i = 1; i < 12; i++) u -= B[(c - i + C) % C] / 11; if (u > v) { v = u; k = c; } }
  let beat = k * W / sr; if (beat > 60 / bpm - .02) beat = 0;
  // Welcher Schlag ist die Eins? Kick und Bass setzen fast immer auf der Eins ein, die Snare liegt auf 2 und 4
  const off = beat * sr, M = Math.floor((x.length - off) / N), Lo = new Float32Array(M), Hi = new Float32Array(M);
  for (let q = 0; q < M; q++) { const a = Math.round(off + q * N); let e = 0, g = 0, u = 0; for (let i = 0; i < N * .9; i += 16) { e += z[a + i] * z[a + i]; u++; } Lo[q] = Math.sqrt(e / u); u = 0; for (let i = 0; i < N * .35; i += 3) { g += y[a + i] * y[a + i]; u++; } Hi[q] = Math.log10(Math.sqrt(g / u) + 1e-5) * 20; }
  const mx = Math.max(...Lo), md = [...Lo].filter(v => v > mx * .4).sort((a, b) => a - b), th = md[md.length >> 1] * .5, on = Array.from(Lo, v => v > th), sc4 = [0, 0, 0, 0], same = (a, b) => { for (let i = Math.max(0, a); i < Math.min(M, b); i++) if (on[i] !== on[Math.max(0, a)]) return false; return true; }; let ev = 0;
  for (let q = 2; q < M - 2; q++) if (on[q] !== on[q - 1] && same(q - 3, q) && same(q, q + 3)) { sc4[q % 4] += on[q] ? 3 : 1; ev += on[q] ? 3 : 1; }
  const med = p => { const v = []; for (let q = p; q < M; q += 4) if (on[q]) v.push(Hi[q]); v.sort((a, b) => a - b); return v.length ? v[v.length >> 1] : -99; }, hm = [0, 1, 2, 3].map(med), par = clampN((hm[1] + hm[3] - hm[0] - hm[2]) / 2 / 6, -1, 1);
  const tot = sc4.map((v, d) => v / Math.max(4, ev) + (d % 2 ? -par : par) * .45); let one = 0; for (let i = 1; i < 4; i++) if (tot[i] > tot[one] + 1e-6) one = i;
  const srt = [...tot].sort((a, b) => b - a); let ez = 0, ex = 0; for (let i = 0; i < x.length; i += 32) { ez += z[i] * z[i]; ex += x[i] * x[i]; } const bass = Math.sqrt(ez / (ex + 1e-9)); return { bass, bpm, beat: beat + one * 60 / bpm, one, conf: srt[0] - srt[1] };
}
/* Kurze Datei = sauberer Loop: Taktzahl raten und daraus das Tempo rechnen */
function guessLoop(len, det) { if (len > 40) return null; let r = null, m = 1e9; for (const bars of [1, 2, 4, 8, 16]) { const b = bars * 240 / len; if (b < 78 || b > 178) continue; const s = Math.abs(Math.log2(b / det)); if (s < m) { m = s; r = { bars, bpm: b }; } } return r; }

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => { const { id, chs, ratio, semi, sr, seg } = e.data; if (e.data.beat) return self.postMessage({ id, r: detectBeat(e.data.beat, sr) }); const y = fit(chs, ratio, semi, sr, seg); self.postMessage({ id, chs: y }, y.map(c => c.buffer)); };
