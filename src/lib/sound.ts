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

const SFX_MULTIPLIERS = {
  hover: 1.7,
  click: 1.8,
  open: 3.3,
  close: 3.1,
  next: 5.5,
  chapter: 3.85,
  on: 3.3,
  off: 4.2,
  tick: 1.7,
  glitch: 3.4,
  key: 1.6,
  scatter: 2.2,
  settle: 2.6,
  drop: 1.5,
} as const;

type SfxType = keyof typeof SFX_MULTIPLIERS;

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface PadVoiceHandle {
  stop: (at: number, fadeDuration?: number) => void;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private padBus: GainNode | null = null;
  private padDuckGain: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private scrollFilter: BiquadFilterNode | null = null;
  private scrollGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeVoices: PadVoiceHandle[] = [];
  private padFadeStartedAt = -10;
  private padFadeDuration = 3.2;
  private activePadChapter = -1;
  private currentChapter = 0;

  private enabled = false;
  private isDucked = false;

  private lastHoverAt = -10;
  private lastChapterChimeAt = -10;
  private lastKeyAt = -10;
  private lastDropAt = -10;

  private scrollEnv = 0;
  private lastReportedScrollEnv = -1;
  private lastScrollTimeSec = 0;
  private scrollFadeTimer: number | null = null;

  private suspendTimer: number | null = null;
  private chapterDebounceTimer: number | null = null;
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

  private syncAudioStateAttr(): void {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.audioState = this.ctx?.state ?? "idle";
    }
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

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const out = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      out[i] = b0 + b1 + b2 + white * 0.1848;
    }
    let sumSq = 0;
    for (let i = 0; i < length; i++) sumSq += out[i] * out[i];
    const scale = 0.3 / Math.sqrt(sumSq / length);
    for (let i = 0; i < length; i++) out[i] *= scale;
    void b3;
    void b4;
    void b5;
    return buffer;
  }

  private createConvolver(ctx: AudioContext): ConvolverNode {
    const len = Math.floor(ctx.sampleRate * 1.6);
    const tailLen = 0.15 * ctx.sampleRate;
    const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / ctx.sampleRate;
        lp += (Math.random() * 2 - 1 - lp) * 0.35;
        data[i] =
          lp *
          Math.exp(-t / 0.55) *
          (t < 0.012 ? t / 0.012 : 1) *
          Math.min(1, (len - i) / tailLen);
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = buffer;
    return convolver;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx({ latencyHint: "interactive" });
      ctx.onstatechange = () => {
        this.syncAudioStateAttr();
      };

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 3;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.12;

      const masterFilter = ctx.createBiquadFilter();
      masterFilter.type = "lowpass";
      masterFilter.frequency.value = 7000;
      masterFilter.Q.value = 0.5;

      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(masterFilter).connect(limiter).connect(ctx.destination);

      const convolver = this.createConvolver(ctx);
      const reverbBus = ctx.createGain();
      reverbBus.gain.value = 1;
      const wetReturn = ctx.createGain();
      wetReturn.gain.value = 0.32;
      reverbBus.connect(convolver).connect(wetReturn).connect(master);

      // UI SFX bus (He) -> dry 0.55 + reverb send 0.22
      const sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.55;
      sfxBus.connect(master);
      const sfxReverbSend = ctx.createGain();
      sfxReverbSend.gain.value = 0.22;
      sfxBus.connect(sfxReverbSend).connect(reverbBus);

      // Ambient pad bus (Fe = 0.075, pe = duck) -> dry 1.0 + reverb send 0.55
      const padDuck = ctx.createGain();
      padDuck.gain.value = this.isDucked ? 0 : 1;
      const padBus = ctx.createGain();
      padBus.gain.value = 0.075;
      padBus.connect(padDuck).connect(master);
      const padReverbSend = ctx.createGain();
      padReverbSend.gain.value = 0.55;
      padDuck.connect(padReverbSend).connect(reverbBus);

      // Warm pad filter (620 Hz lowpass with 0.06 Hz ±120 Hz LFO)
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 620;
      padFilter.Q.value = 0.6;
      padFilter.connect(padBus);

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.06;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 120;
      lfo.connect(lfoDepth).connect(padFilter.frequency);
      lfo.start();

      // Scroll-velocity filtered pink noise routed cleanly through padBus (Fe = 0.075)
      const noiseBuf = this.createPinkNoiseBuffer(ctx, 3);
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      const scrollHp = ctx.createBiquadFilter();
      scrollHp.type = "highpass";
      scrollHp.frequency.value = 150;
      scrollHp.Q.value = 0.5;

      const scrollLp = ctx.createBiquadFilter();
      scrollLp.type = "lowpass";
      scrollLp.frequency.value = 300;
      scrollLp.Q.value = 0.3;

      const scrollGain = ctx.createGain();
      scrollGain.gain.value = 0;

      noiseSrc.connect(scrollHp).connect(scrollLp).connect(scrollGain).connect(padBus);
      noiseSrc.start();

      this.ctx = ctx;
      this.masterGain = master;
      this.reverbBus = reverbBus;
      this.sfxBus = sfxBus;
      this.padBus = padBus;
      this.padDuckGain = padDuck;
      this.padFilter = padFilter;
      this.scrollFilter = scrollLp;
      this.scrollGain = scrollGain;
      this.noiseBuffer = noiseBuf;
      this.syncAudioStateAttr();
    }

    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }

    return this.ctx;
  }

  /**
   * Matches diegogomes.nl's hn(): crossfades GAIN of fixed-frequency chord
   * oscillators cleanly (3.2s fade in, 4s fade out) instead of sliding pitches.
   */
  private crossfadePad(chapterIdx: number, attackDuration = 3.2): void {
    const ctx = this.ctx;
    const padFilter = this.padFilter;
    if (!ctx || !padFilter) return;

    if (this.chapterDebounceTimer !== null) {
      window.clearTimeout(this.chapterDebounceTimer);
      this.chapterDebounceTimer = null;
    }

    const now = ctx.currentTime;
    const elapsed = now - this.padFadeStartedAt;
    const releaseDuration =
      elapsed < this.padFadeDuration
        ? Math.max(0.5, (4 * elapsed) / this.padFadeDuration)
        : 4;

    this.activeVoices.forEach((v) => v.stop(now, releaseDuration));
    this.padFadeStartedAt = now;
    this.padFadeDuration = attackDuration;
    this.activePadChapter = chapterIdx;

    const chord = CHAPTER_CHORDS[chapterIdx % CHAPTER_CHORDS.length];
    this.activeVoices = chord.map((midi, idx) => {
      const freq = midiToFreq(midi);
      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(0, now);
      voiceGain.gain.linearRampToValueAtTime(
        VOICE_WEIGHTS[idx] ?? 0.15,
        now + attackDuration
      );

      const oscA = ctx.createOscillator();
      oscA.type = "sine";
      oscA.frequency.value = freq;
      oscA.connect(voiceGain);

      let oscB: OscillatorNode | null = null;
      if (idx > 0) {
        oscB = ctx.createOscillator();
        oscB.type = "triangle";
        oscB.frequency.value = freq * 1.0029;
        const triGain = ctx.createGain();
        triGain.gain.value = 0.32;
        oscB.connect(triGain).connect(voiceGain);
      }

      voiceGain.connect(padFilter);
      oscA.start(now);
      oscB?.start(now);

      return {
        stop: (stopAt: number, fade = 4) => {
          voiceGain.gain.cancelScheduledValues(stopAt);
          voiceGain.gain.setValueAtTime(voiceGain.gain.value, stopAt);
          voiceGain.gain.linearRampToValueAtTime(0, stopAt + fade);
          oscA.stop(stopAt + fade + 0.1);
          oscB?.stop(stopAt + fade + 0.1);
        },
      };
    });
  }

  private createSfxRoute(normX: number, type: SfxType): GainNode | null {
    const ctx = this.ctx;
    const sfxBus = this.sfxBus;
    if (!ctx || !sfxBus) return null;

    const g = ctx.createGain();
    g.gain.value = SFX_MULTIPLIERS[type];

    const panVal = Math.max(-0.8, Math.min(0.8, (normX - 0.5) * 1.2));
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.value = panVal;
      g.connect(panner).connect(sfxBus);
    } else {
      g.connect(sfxBus);
    }
    return g;
  }

  private oscTone(
    type: OscillatorType,
    freqFrom: number,
    freqTo: number,
    startTime: number,
    peak: number,
    attack: number,
    decay: number,
    dest: AudioNode,
    glideDur = decay
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, startTime);
    if (freqTo !== freqFrom) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqTo),
        startTime + glideDur
      );
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + attack + decay);

    osc.connect(g).connect(dest);
    osc.start(startTime);
    osc.stop(startTime + attack + decay + 0.05);
  }

  private noiseSweep(
    startTime: number,
    dur: number,
    peak: number,
    freqFrom: number,
    freqTo: number,
    q: number,
    dest: AudioNode,
    attack = dur * 0.5
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = q;
    bp.frequency.setValueAtTime(freqFrom, startTime);
    bp.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), startTime + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    src.connect(bp).connect(g).connect(dest);
    src.start(startTime, Math.random() * 2);
    src.stop(startTime + dur + 0.05);
  }

  private triggerUi(
    type: SfxType,
    normX = 0.5,
    pitchMult = 1,
    bypassCooldown = false
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.enabled || ctx.state !== "running") return;

    const now = ctx.currentTime + 0.005;
    if (
      (type === "hover" && now - this.lastHoverAt < 0.06) ||
      (type === "tick" && !bypassCooldown && now - this.lastHoverAt < 0.05) ||
      (type === "key" && now - this.lastKeyAt < 0.085) ||
      (type === "chapter" && now - this.lastChapterChimeAt < 2.5) ||
      (type === "drop" && now - this.lastDropAt < 0.07)
    ) {
      return;
    }

    const panNorm = type === "chapter" ? Math.random() * 0.6 + 0.2 : normX;
    const dest = this.createSfxRoute(panNorm, type);
    if (!dest) return;

    const detune = 1 + (Math.random() - 0.5) * 0.06;

    switch (type) {
      case "hover":
        this.lastHoverAt = now;
        this.oscTone("sine", 1760 * detune, 1320 * detune, now, 0.045, 0.005, 0.07, dest, 0.05);
        this.noiseSweep(now, 0.028, 0.014, 2200, 1900, 1.4, dest, 0.004);
        break;

      case "key": {
        const fastMult = now - this.lastKeyAt < 0.25 ? 0.55 : 1;
        this.lastKeyAt = now;
        this.oscTone("triangle", 560 * detune, 410 * detune, now, 0.06 * fastMult, 0.005, 0.05, dest, 0.04);
        this.noiseSweep(now, 0.028, 0.018 * fastMult, 1300, 1000, 0.9, dest, 0.004);
        break;
      }

      case "tick":
        this.lastHoverAt = now;
        this.oscTone("triangle", 1180 * detune * pitchMult, 820 * detune * pitchMult, now, 0.05, 0.002, 0.06, dest);
        this.noiseSweep(now, 0.02, 0.025, 3000, 2400, 1.2, dest, 0.001);
        break;

      case "click":
        this.oscTone("sine", 640 * detune, 300 * detune, now, 0.13, 0.004, 0.16, dest, 0.09);
        this.oscTone("triangle", 1280 * detune, 900 * detune, now, 0.02, 0.004, 0.05, dest);
        this.noiseSweep(now, 0.03, 0.03, 1800, 1300, 0.8, dest, 0.004);
        break;

      case "open":
        this.noiseSweep(now, 0.95, 0.2, 320, 1900, 0.9, dest, 0.5);
        this.oscTone("sine", 62, 96, now, 0.16, 0.25, 0.95, dest, 0.9);
        [587.33, 880, 1318.5].forEach((f, idx) => {
          this.oscTone("sine", f, f, now + 0.32 + idx * 0.05, 0.028, 0.25, 1.6, dest);
        });
        break;

      case "close":
        this.noiseSweep(now, 0.6, 0.17, 1800, 300, 0.9, dest, 0.16);
        this.oscTone("sine", 150, 55, now + 0.08, 0.14, 0.006, 0.3, dest, 0.22);
        break;

      case "next":
        this.noiseSweep(now, 0.7, 0.15, 400, 1800, 0.9, dest, 0.35);
        [0, 3, 5, 7, 10, 12, 15, 17, 19, 22].forEach((semi, idx) => {
          const f = midiToFreq(62 + semi);
          this.oscTone("sine", f, f, now + idx * 0.035, 0.03, 0.006, 0.09, dest);
        });
        break;

      case "on":
        [62, 69, 74, 76].forEach((midi, idx) => {
          const f = midiToFreq(midi);
          this.oscTone("sine", f, f, now + idx * 0.07, 0.055, 0.01, 0.9, dest);
          this.oscTone("triangle", f * 2, f * 2, now + idx * 0.07, 0.008, 0.01, 0.5, dest);
        });
        break;

      case "off":
        [74, 69].forEach((midi, idx) => {
          const f = midiToFreq(midi);
          this.oscTone("sine", f, f, now + idx * 0.09, 0.04, 0.01, 0.6, dest);
        });
        break;

      case "glitch": {
        const count = 3 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          const t = now + i * 0.036 + Math.random() * 0.008;
          const f = 700 + Math.random() * 1500;
          this.oscTone("triangle", f, f * 0.72, t, 0.02, 0.003, 0.026, dest);
          this.noiseSweep(t, 0.03, 0.06, f * 1.3, f, 2.5, dest, 0.003);
        }
        this.oscTone("triangle", 110 * detune, 52 * detune, now, 0.06, 0.004, 0.12, dest, 0.1);
        break;
      }

      case "drop":
        this.lastDropAt = now;
        this.oscTone("triangle", 520 * detune, 340 * detune, now, 0.045, 0.003, 0.055, dest, 0.03);
        this.noiseSweep(now, 0.05, 0.02, 1500, 900, 0.9, dest, 0.003);
        break;

      case "chapter": {
        this.lastChapterChimeAt = now;
        const chord = CHAPTER_CHORDS[this.currentChapter % CHAPTER_CHORDS.length];
        const top = chord[chord.length - 1] ?? 64;
        const f = midiToFreq(top + 12);
        this.oscTone("sine", f, f, now, 0.03, 0.004, 1.5, dest);
        this.oscTone("sine", f * 2.76, f * 2.76, now, 0.008, 0.004, 0.6, dest);
        break;
      }

      default:
        break;
    }
  }

  private async activateAudio(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (this.activePadChapter !== this.currentChapter) {
      this.crossfadePad(this.currentChapter, this.activePadChapter < 0 ? 4 : 2);
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.9, now + 0.45);

    if (ctx.state !== "running") {
      try {
        await ctx.resume();
      } catch {
        // Ignore resume failure before gesture
      }
      this.syncAudioStateAttr();
    }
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
        // Ignore storage errors
      }
    }

    if (changed) this.notify();

    if (next) {
      this.activateAudio().then(() => {
        if (this.enabled && changed) {
          this.triggerUi("on");
        }
      });
    } else {
      if (this.chapterDebounceTimer !== null) {
        window.clearTimeout(this.chapterDebounceTimer);
        this.chapterDebounceTimer = null;
      }
      if (this.ctx && this.masterGain) {
        if (changed) this.triggerUi("off");
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0, now + 0.6);

        const activeCtx = this.ctx;
        this.suspendTimer = window.setTimeout(() => {
          if (!this.enabled && activeCtx.state === "running") {
            activeCtx.suspend().catch(() => {});
          }
        }, 900);
      }
    }
  }

  public unlockFromGesture(): void {
    if (!this.enabled) return;
    if (this.ctx?.state === "running") return;
    this.activateAudio().catch(() => {});
  }

  public duck(ducked: boolean): void {
    this.isDucked = ducked;
    if (!this.ctx || !this.padDuckGain) return;
    const now = this.ctx.currentTime;
    this.padDuckGain.gain.cancelScheduledValues(now);
    this.padDuckGain.gain.setValueAtTime(this.padDuckGain.gain.value, now);
    this.padDuckGain.gain.linearRampToValueAtTime(
      ducked ? 0 : 1,
      now + (ducked ? 0.6 : 2.4)
    );
  }

  public setChapter(chapterIdx: number): void {
    const safeIdx = Math.max(0, Math.min(CHAPTER_CHORDS.length - 1, chapterIdx));
    if (safeIdx === this.currentChapter) return;
    this.currentChapter = safeIdx;

    if (!this.ctx || !this.enabled || this.ctx.state !== "running") return;

    if (!this.isDucked) {
      this.triggerUi("chapter");
    }

    if (this.chapterDebounceTimer !== null) {
      window.clearTimeout(this.chapterDebounceTimer);
    }
    this.chapterDebounceTimer = window.setTimeout(() => {
      this.chapterDebounceTimer = null;
      if (this.ctx && this.enabled && this.ctx.state === "running" && this.currentChapter !== this.activePadChapter) {
        this.crossfadePad(this.currentChapter);
      }
    }, 350);
  }

  public onScrollVelocity(pxPerSec: number): void {
    if (
      !this.ctx ||
      !this.enabled ||
      this.ctx.state !== "running" ||
      !this.scrollGain ||
      !this.scrollFilter ||
      !this.padFilter
    ) {
      return;
    }

    const nowSec = performance.now() / 1000;
    const dt = Math.min(0.1, Math.max(1 / 240, nowSec - (this.lastScrollTimeSec || nowSec)));
    this.lastScrollTimeSec = nowSec;

    const target = Math.min(1, Math.max(0, (Math.abs(pxPerSec) - 200) / 3000));
    const tau = target > this.scrollEnv ? 0.14 : 0.4;
    this.scrollEnv += (target - this.scrollEnv) * (1 - Math.exp(-dt / tau));
    if (target === 0 && this.scrollEnv < 0.004) this.scrollEnv = 0;

    if (
      Math.abs(this.scrollEnv - this.lastReportedScrollEnv) >= 0.004 ||
      (this.scrollEnv === 0 && this.lastReportedScrollEnv !== 0)
    ) {
      this.lastReportedScrollEnv = this.scrollEnv;
      const t = this.ctx.currentTime;
      const level = this.scrollEnv;
      this.scrollGain.gain.setTargetAtTime(1.5 * Math.pow(level, 1.5), t, 0.06);
      this.scrollFilter.frequency.setTargetAtTime(300 + 900 * level, t, 0.08);
      this.padFilter.frequency.setTargetAtTime(560 + 500 * level, t, 0.2);
    }

    if (this.scrollFadeTimer !== null) {
      window.clearTimeout(this.scrollFadeTimer);
    }
    this.scrollFadeTimer = window.setTimeout(() => {
      if (!this.ctx || !this.scrollGain || !this.scrollFilter || !this.padFilter) return;
      this.scrollEnv = 0;
      this.lastReportedScrollEnv = 0;
      const t = this.ctx.currentTime;
      this.scrollGain.gain.setTargetAtTime(0, t, 0.16);
      this.scrollFilter.frequency.setTargetAtTime(300, t, 0.16);
      this.padFilter.frequency.setTargetAtTime(620, t, 0.3);
    }, 140);
  }

  public playHover(normX = 0.5): void {
    this.triggerUi("hover", normX);
  }

  public playClick(normX = 0.5): void {
    this.triggerUi("click", normX);
  }

  public playTick(pitchOrFreq = 520, _duration = 0.03, normX = 0.5): void {
    const pitchMult =
      pitchOrFreq <= 24
        ? Math.pow(2, (pitchOrFreq * 2) / 12)
        : Math.max(0.75, Math.min(1.6, pitchOrFreq / 580));
    this.triggerUi("tick", normX, pitchMult, true);
  }

  public playOpen(normX = 0.5): void {
    this.triggerUi("open", normX);
  }

  public playClose(normX = 0.5): void {
    this.triggerUi("close", normX);
  }

  public playNext(normX = 0.5): void {
    this.triggerUi("next", normX);
  }

  public playGlitch(normX = 0.5): void {
    this.triggerUi("glitch", normX);
  }

  public playKey(normX = 0.5): void {
    this.triggerUi("key", normX);
  }

  public playChapterCut(): void {
    this.triggerUi("chapter", 0.5);
  }

  public handleVisibilityChange(): void {
    if (!this.ctx) return;
    if (document.hidden) {
      if (this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.enabled && this.ctx.state === "suspended") {
      this.ctx.resume().then(() => this.syncAudioStateAttr()).catch(() => {});
    }
  }
}

export const soundEngine = new SoundEngine();
