registerProcessor('rec', class extends AudioWorkletProcessor {
  constructor() { super(); this.n = 0; this.b = new Int16Array(8192); }
  process(inp) {
    const i = inp[0]; if (!i.length) return true;
    const L = i[0], R = i[1] || L;
    for (let k = 0; k < L.length; k++) { this.b[this.n++] = Math.max(-1, Math.min(1, L[k])) * 32767; this.b[this.n++] = Math.max(-1, Math.min(1, R[k])) * 32767; if (this.n === 8192) { this.port.postMessage(this.b, [this.b.buffer]); this.b = new Int16Array(8192); this.n = 0; } }
    return true;
  }
});
