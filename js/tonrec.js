// Audio thread: hands on the microphone unchanged, in blocks of 2048 samples with the time of the first one.
class TonRec extends AudioWorkletProcessor {
  constructor() { super(); this.on = true; this.new(); this.port.onmessage = () => { this.on = false; if (this.n) this.send(); this.port.postMessage({ end: true }); }; }
  new() { this.b = [new Float32Array(2048), new Float32Array(2048)]; this.n = 0; this.k = 1; }
  send() { this.port.postMessage({ t: this.t, ch: this.b.slice(0, this.k).map((x) => x.slice(0, this.n)) }); this.new(); }
  process([inp]) {
    if (!this.on) return false; if (!inp || !inp.length) return true; if (!this.n) this.t = currentTime; this.k = Math.max(this.k, Math.min(2, inp.length));
    for (let c = 0; c < 2; c++) this.b[c].set(inp[Math.min(c, inp.length - 1)], this.n); this.n += inp[0].length; if (this.n >= 2048) this.send(); return true;
  }
}
registerProcessor('ton-rec', TonRec);
