"use client";

type SoundListener = (enabled: boolean) => void;

const STORAGE_KEY = "jj-sound";

const CHAPTER_CHORDS: number[][] = [
  [50, 53, 57, 64],
  [46, 50, 53, 57],
  [43, 46, 50, 57],
  [41, 45, 48, 55],
  [50, 53, 55, 57],
  [46, 50, 53, 60],
  [48, 50, 55, 62],
  [50, 53, 57, 64],
];

const VOICE_WEIGHTS = [0.42, 0.22, 0.2, 0.12];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface PadVoice {
  oscA: OscillatorNode;
  oscB: OscillatorNode | null;
  gain: GainNode;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private convolver: ConvolverNode | null = null;
  private reverbWet: GainNode | null = null;
  private sfxDry: GainNode | null = null;
  private sfxWet: GainNode | null = null;

  private padFilter: BiquadFilterNode | null = null;
  private padDuckGain: GainNode | null = null;
  private padMaster: GainNode | null = null;
  private padVoices: PadVoice[] = [];
  private noiseBuffer: AudioBuffer | null = null;

  private scrollSource: AudioBufferSourceNode | null = null;
  private scrollFilter: BiquadFilterNode | null = null;
  private scrollGain: GainNode | null = null;
  private scrollDecayTimer: number | null = null;

  private suspendTimer: number | null = null;
  private chapterDebounceTimer: number | null = null;

  private enabled = false;
  private isDucked = false;
  private currentChapter = 1;
  private lastHoverAt = 0;
  private lastKeyAt = 0;
  private lastGlitchAt = 0;
  private listeners = new Set<SoundListener>();

  public subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb(this.enabled));
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getStoredPreference(): boolean {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx({ latencyHint: "interactive" });
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      this.masterFilter = this.ctx.createBiquadFilter();
      this.masterFilter.type = "lowpass";
      this.masterFilter.frequency.value = 7000;
      this.masterFilter.Q.value = 0.5;

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -6;
      this.limiter.knee.value = 3;
      this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.002;
      this.limiter.release.value = 0.12;

      this.masterGain.connect(this.masterFilter);
      this.masterFilter.connect(this.limiter);
      this.limiter.connect(this.ctx.destination);

      // 1.6s procedural stereo convolver reverb
      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = this.createReverbImpulse(this.ctx);
      this.reverbWet = this.ctx.createGain();
      this.reverbWet.gain.value = 0.32;
      this.convolver.connect(this.reverbWet);
      this.reverbWet.connect(this.masterGain);

      // Stereo SFX bus
      this.sfxDry = this.ctx.createGain();
      this.sfxDry.gain.value = 0.55;
      this.sfxDry.connect(this.masterGain);

      this.sfxWet = this.ctx.createGain();
      this.sfxWet.gain.value = 0.22;
      this.sfxWet.connect(this.convolver);

      // Shared 3s Paul Kellet pink noise buffer
      this.noiseBuffer = this.createPinkNoiseBuffer(this.ctx, 3);

      // 8-chapter harmonic pad graph
      this.setupAmbientPad(this.ctx);

      // Scroll-velocity filtered pink noise
      this.setupScrollNoise(this.ctx);
    }

    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private createReverbImpulse(ctx: AudioContext): AudioBuffer {
    const duration = 1.6;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / ctx.sampleRate;
        const attack = Math.min(1, t / 0.012);
        const tail = i > length - Math.floor(0.15 * ctx.sampleRate)
          ? (length - i) / (0.15 * ctx.sampleRate)
          : 1;
        const decay = Math.exp(-t / 0.55);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.55 + white * 0.45;
        data[i] = lp * attack * decay * tail;
      }
    }
    return buffer;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private setupAmbientPad(ctx: AudioContext): void {
    if (!this.masterGain || !this.convolver) return;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 620;
    filter.Q.value = 0.6;
    this.padFilter = filter;

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.06;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 120;
    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);
    lfo.start();

    const padMaster = ctx.createGain();
    padMaster.gain.value = 0.075;
    this.padMaster = padMaster;

    const padDuck = ctx.createGain();
    padDuck.gain.value = this.isDucked ? 0 : 1;
    this.padDuckGain = padDuck;

    const padReverbSend = ctx.createGain();
    padReverbSend.gain.value = 0.55;

    filter.connect(padMaster);
    padMaster.connect(padDuck);
    padDuck.connect(this.masterGain);
    padDuck.connect(padReverbSend);
    padReverbSend.connect(this.convolver);

    const chord = CHAPTER_CHORDS[this.currentChapter] ?? CHAPTER_CHORDS[0];
    this.padVoices = chord.map((midi, idx) => {
      const freq = midiToFreq(midi);
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = VOICE_WEIGHTS[idx] ?? 0.15;
      voiceGain.connect(filter);

      const oscA = ctx.createOscillator();
      oscA.type = "sine";
      oscA.frequency.value = freq;
      oscA.connect(voiceGain);
      oscA.start();

      let oscB: OscillatorNode | null = null;
      if (idx > 0) {
        oscB = ctx.createOscillator();
        oscB.type = "triangle";
        oscB.frequency.value = freq * 1.0029;
        const triGain = ctx.createGain();
        triGain.gain.value = 0.32;
        oscB.connect(triGain);
        triGain.connect(voiceGain);
        oscB.start();
      }

      return { oscA, oscB, gain: voiceGain };
    });
  }

  private setupScrollNoise(ctx: AudioContext): void {
    if (!this.noiseBuffer || !this.sfxDry || !this.sfxWet) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 150;
    hp.Q.value = 0.5;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 300;
    lp.Q.value = 0.3;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxDry);
    gain.connect(this.sfxWet);
    src.start();

    this.scrollSource = src;
    this.scrollFilter = lp;
    this.scrollGain = gain;
  }

  private createPanner(ctx: AudioContext, normX = 0.5): StereoPannerNode | AudioNode {
    if (typeof ctx.createStereoPanner !== "function") {
      const pass = ctx.createGain();
      if (this.sfxDry) pass.connect(this.sfxDry);
      if (this.sfxWet) pass.connect(this.sfxWet);
      return pass;
    }
    const pan = ctx.createStereoPanner();
    const val = Math.max(-0.8, Math.min(0.8, (normX - 0.5) * 1.2));
    pan.pan.value = val;
    if (this.sfxDry) pan.connect(this.sfxDry);
    if (this.sfxWet) pan.connect(this.sfxWet);
    return pan;
  }

  private playNoiseBurst(
    ctx: AudioContext,
    dest: AudioNode,
    startTime: number,
    duration: number,
    freqFrom: number,
    freqTo: number,
    level: number,
    q = 2.0
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(freqFrom, startTime);
    bp.frequency.exponentialRampToValueAtTime(Math.max(40, freqTo), startTime + duration);
    bp.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(level, startTime + Math.min(0.025, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(bp);
    bp.connect(g);
    g.connect(dest);

    const offset = Math.random() * 2.0;
    src.start(startTime, offset, duration + 0.02);
  }

  public setEnabled(next: boolean, persist = true): void {
    const changed = this.enabled !== next;
    this.enabled = next;

    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("sound-on", next);
    }

    if (persist && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage restrictions
      }
    }

    if (changed) {
      this.notify();
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    if (next) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.85, now, 0.32);
      if (changed) {
        this.playOnChime();
      }
    } else {
      if (changed && ctx.state === "running") {
        this.playOffChime();
      }
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.16);
      this.suspendTimer = window.setTimeout(() => {
        if (!this.enabled && this.ctx && this.ctx.state === "running") {
          this.ctx.suspend().catch(() => {});
        }
      }, 900);
    }
  }

  public unlockFromGesture(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.85, now, 0.32);
  }

  public duck(ducked: boolean): void {
    this.isDucked = ducked;
    if (!this.ctx || !this.padDuckGain) return;
    const now = this.ctx.currentTime;
    this.padDuckGain.gain.cancelScheduledValues(now);
    this.padDuckGain.gain.setTargetAtTime(ducked ? 0 : 1, now, ducked ? 0.18 : 0.7);
  }

  public setChapter(chapterIdx: number): void {
    const safeIdx = Math.max(0, Math.min(CHAPTER_CHORDS.length - 1, chapterIdx));
    if (safeIdx === this.currentChapter) return;
    this.currentChapter = safeIdx;

    if (typeof window === "undefined") return;
    if (this.chapterDebounceTimer !== null) {
      window.clearTimeout(this.chapterDebounceTimer);
    }
    this.chapterDebounceTimer = window.setTimeout(() => {
      if (!this.ctx || this.padVoices.length === 0) return;
      const chord = CHAPTER_CHORDS[this.currentChapter] ?? CHAPTER_CHORDS[0];
      const now = this.ctx.currentTime;
      this.padVoices.forEach((voice, i) => {
        const freq = midiToFreq(chord[i] ?? chord[0]);
        voice.oscA.frequency.setTargetAtTime(freq, now, 0.45);
        if (voice.oscB) {
          voice.oscB.frequency.setTargetAtTime(freq * 1.0029, now, 0.45);
        }
      });
    }, 350);
  }

  public onScrollVelocity(pxPerSec: number): void {
    if (!this.enabled || !this.ctx || !this.scrollGain || !this.scrollFilter) return;
    const absVel = Math.abs(pxPerSec);
    const intensity = Math.max(0, Math.min(1, (absVel - 200) / 3000));
    const now = this.ctx.currentTime;

    const targetGain = intensity > 0 ? Math.pow(intensity, 1.5) * 0.28 : 0;
    this.scrollGain.gain.setTargetAtTime(targetGain, now, 0.06);
    this.scrollFilter.frequency.setTargetAtTime(300 + 900 * intensity, now, 0.08);
    if (this.padFilter) {
      this.padFilter.frequency.setTargetAtTime(560 + 500 * intensity, now, 0.12);
    }

    if (this.scrollDecayTimer !== null) {
      window.clearTimeout(this.scrollDecayTimer);
    }
    this.scrollDecayTimer = window.setTimeout(() => {
      if (!this.ctx || !this.scrollGain || !this.scrollFilter) return;
      const t = this.ctx.currentTime;
      this.scrollGain.gain.setTargetAtTime(0, t, 0.1);
      this.scrollFilter.frequency.setTargetAtTime(300, t, 0.12);
      if (this.padFilter) {
        this.padFilter.frequency.setTargetAtTime(620, t, 0.25);
      }
    }, 110);
  }

  private playOnChime(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const pan = this.createPanner(ctx, 0.5);
    const now = ctx.currentTime;
    const notes = [62, 69, 74, 76];
    notes.forEach((midi, i) => {
      const t = now + i * 0.065;
      const freq = midiToFreq(midi);

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);

      const tri = ctx.createOscillator();
      tri.type = "triangle";
      tri.frequency.setValueAtTime(freq * 2, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

      const triG = ctx.createGain();
      triG.gain.value = 0.24;

      osc.connect(g);
      tri.connect(triG);
      triG.connect(g);
      g.connect(pan);

      osc.start(t);
      tri.start(t);
      osc.stop(t + 0.45);
      tri.stop(t + 0.45);
    });
  }

  private playOffChime(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const pan = this.createPanner(ctx, 0.5);
    const now = ctx.currentTime;
    [74, 69].forEach((midi, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(midiToFreq(midi), t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

      osc.connect(g);
      g.connect(pan);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playHover(normX = 0.5): void {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 60) return;
    this.lastHoverAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pan = this.createPanner(ctx, normX);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1760, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.07);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(g);
    g.connect(pan);
    osc.start(now);
    osc.stop(now + 0.08);

    this.playNoiseBurst(ctx, pan, now, 0.028, 2200, 1900, 0.024, 3.0);
  }

  public playClick(normX = 0.5): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pan = this.createPanner(ctx, normX);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.16);

    const tri = ctx.createOscillator();
    tri.type = "triangle";
    tri.frequency.setValueAtTime(1280, now);
    tri.frequency.exponentialRampToValueAtTime(900, now + 0.09);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    const triG = ctx.createGain();
    triG.gain.value = 0.45;

    osc.connect(g);
    tri.connect(triG);
    triG.connect(g);
    g.connect(pan);

    osc.start(now);
    tri.start(now);
    osc.stop(now + 0.18);
    tri.stop(now + 0.11);

    this.playNoiseBurst(ctx, pan, now, 0.045, 1800, 1300, 0.035, 2.2);
  }

  public playTick(pitchOrFreq = 520, duration = 0.03, normX = 0.5): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Preserve compatibility with callers passing integer pitch steps (0..12) OR Hz values (~400..900)
    const ratio =
      pitchOrFreq <= 24
        ? Math.pow(2, (pitchOrFreq * 2) / 12)
        : Math.max(0.65, Math.min(1.85, pitchOrFreq / 580));

    const now = ctx.currentTime;
    const dur = Math.max(0.04, duration);
    const pan = this.createPanner(ctx, normX);

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1180 * ratio, now);
    osc.frequency.exponentialRampToValueAtTime(820 * ratio, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.068, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(g);
    g.connect(pan);
    osc.start(now);
    osc.stop(now + dur + 0.01);

    this.playNoiseBurst(ctx, pan, now, 0.024, 3000 * ratio, 2400 * ratio, 0.022, 3.2);
  }

  public playRun(steps = 4, ascending = true, normX = 0.5): void {
    if (!this.enabled) return;
    for (let i = 0; i < steps; i++) {
      const pitchStep = ascending ? i : steps - 1 - i;
      window.setTimeout(() => {
        this.playTick(pitchStep, 0.035, normX);
      }, i * 38);
    }
  }

  public playOpen(normX = 0.5): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pan = this.createPanner(ctx, normX);

    this.playNoiseBurst(ctx, pan, now, 0.95, 320, 1900, 0.08, 1.8);

    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(62, now);
    sub.frequency.exponentialRampToValueAtTime(96, now + 0.45);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.linearRampToValueAtTime(0.14, now + 0.06);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    sub.connect(subG);
    subG.connect(pan);
    sub.start(now);
    sub.stop(now + 0.58);

    [587.33, 880, 1318.5].forEach((freq, i) => {
      const t = now + 0.08 + i * 0.07;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(g);
      g.connect(pan);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  public playClose(normX = 0.5): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pan = this.createPanner(ctx, normX);

    this.playNoiseBurst(ctx, pan, now, 0.6, 1800, 300, 0.065, 1.8);

    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(55, now + 0.4);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.linearRampToValueAtTime(0.11, now + 0.02);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    sub.connect(subG);
    subG.connect(pan);
    sub.start(now);
    sub.stop(now + 0.45);
  }

  public playNext(normX = 0.5): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pan = this.createPanner(ctx, normX);

    this.playNoiseBurst(ctx, pan, now, 0.7, 420, 2200, 0.06, 2.0);

    const scale = [0, 3, 5, 7, 10, 12];
    scale.forEach((semi, i) => {
      const t = now + i * 0.036;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(midiToFreq(62 + semi), t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(g);
      g.connect(pan);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playGlitch(normX = 0.5): void {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastGlitchAt < 250) return;
    this.lastGlitchAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pan = this.createPanner(ctx, normX);

    [980, 1520, 740].forEach((freq, i) => {
      const t = now + i * 0.028;
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, t);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = freq;
      bp.Q.value = 3.5;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

      osc.connect(bp);
      bp.connect(g);
      g.connect(pan);
      osc.start(t);
      osc.stop(t + 0.05);
    });
  }

  public playKey(normX = 0.5): void {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastKeyAt < 85) return;
    this.lastKeyAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pan = this.createPanner(ctx, normX);

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.045);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.048, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(g);
    g.connect(pan);
    osc.start(now);
    osc.stop(now + 0.055);

    this.playNoiseBurst(ctx, pan, now, 0.02, 1300, 1000, 0.02, 2.5);
  }

  public playChapterCut(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (this.padFilter) {
      this.padFilter.frequency.cancelScheduledValues(now);
      this.padFilter.frequency.setValueAtTime(920, now);
      this.padFilter.frequency.exponentialRampToValueAtTime(620, now + 0.45);
    }

    const chord = CHAPTER_CHORDS[this.currentChapter] ?? CHAPTER_CHORDS[0];
    const root = midiToFreq((chord[0] ?? 50) + 12);
    const pan = this.createPanner(ctx, 0.5);

    [1, 2.76].forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(root * mult, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.075 : 0.026, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

      osc.connect(g);
      g.connect(pan);
      osc.start(now);
      osc.stop(now + 0.55);
    });
  }

  public handleVisibilityChange(): void {
    if (!this.ctx) return;
    if (document.hidden) {
      if (this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.enabled && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }
}

export const soundEngine = new SoundEngine();
