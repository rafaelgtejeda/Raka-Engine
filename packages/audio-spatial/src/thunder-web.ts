/** Optional Web Audio backend. Generates original filtered noise, not a recording. */
export interface ThunderVoice { id: number; gain: number; pan: number; duration: number; distanceMeters: number }
export class WebThunderAudio {
  private context: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private master: GainNode | null = null;
  private active = new Set<AudioBufferSourceNode>();
  private armed = false;
  private volume = .5;
  private generation = 0;
  get enabled() { return this.armed && this.context?.state === "running"; }
  stopVoices() { for (const voice of this.active) { try { voice.stop(); } catch { /* already ended */ } } this.active.clear(); }
  async enable(): Promise<boolean> {
    const generation = ++this.generation;
    try {
      if (!this.context) {
        const context = new AudioContext(); this.context = context;
        this.master = context.createGain(); this.master.gain.value = this.volume; this.master.connect(context.destination);
        this.noise = context.createBuffer(1, Math.ceil(context.sampleRate * 5), context.sampleRate);
        const data = this.noise.getChannelData(0); let state = 317, smooth = 0;
        for (let i = 0; i < data.length; i++) { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; const white = state / 2147483648 - 1; smooth = .94 * smooth + .06 * white; data[i] = .65 * smooth + .35 * white; }
      }
      await this.context.resume();
      if (generation !== this.generation) return false;
      this.armed = this.context.state === "running" && this.noise !== null && this.master !== null; return this.armed;
    } catch { this.armed = false; return false; }
  }
  setVolume(value: number) {
    if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError("Invalid thunder volume");
    this.volume = value; if (this.master && this.context) this.master.gain.setTargetAtTime(value, this.context.currentTime, .03);
  }
  play(voice: ThunderVoice): boolean {
    if (!Number.isSafeInteger(voice.id) || voice.id < 1 || ![voice.gain, voice.pan, voice.duration, voice.distanceMeters].every(Number.isFinite) || voice.gain < 0 || voice.gain > 1 || Math.abs(voice.pan) > 1 || voice.duration < 1 || voice.duration > 5 || voice.distanceMeters < 0) throw new RangeError("Invalid thunder voice");
    if (!this.enabled || !this.context || !this.noise || !this.master || voice.gain === 0 || this.active.size >= 4) return false;
    const c = this.context, now = c.currentTime, source = c.createBufferSource(), filter = c.createBiquadFilter(), pan = c.createStereoPanner(), envelope = c.createGain();
    source.buffer = this.noise; filter.type = "lowpass"; filter.frequency.value = Math.max(100, 1050 / (1 + voice.distanceMeters / 700)); filter.Q.value = .7;
    pan.pan.value = voice.pan; const peak = .24 * voice.gain;
    envelope.gain.setValueAtTime(0, now); envelope.gain.linearRampToValueAtTime(peak, now + .1); envelope.gain.exponentialRampToValueAtTime(Math.max(.00001, peak * .18), now + voice.duration * .45); envelope.gain.linearRampToValueAtTime(0, now + voice.duration);
    source.connect(filter); filter.connect(pan); pan.connect(envelope); envelope.connect(this.master);
    this.active.add(source); source.onended = () => { this.active.delete(source); source.disconnect(); filter.disconnect(); pan.disconnect(); envelope.disconnect(); };
    source.start(now, 0, voice.duration); return true;
  }
  mute() { this.generation++; this.armed = false; this.stopVoices(); }
  async dispose() { this.mute(); const c = this.context; this.context = null; this.noise = null; this.master?.disconnect(); this.master = null; if (c && c.state !== "closed") await c.close(); }
}
