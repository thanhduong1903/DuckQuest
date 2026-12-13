// Procedural Web Audio API synthesizer + Gemini Natural Neural TTS (/api/tts) with Web Speech fallback

export type TtsVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export const TTS_VOICES: { id: TtsVoiceName; labelVi: string }[] = [
  { id: 'Kore', labelVi: 'Nữ ấm áp (Kore)' },
  { id: 'Zephyr', labelVi: 'Nữ tự nhiên (Zephyr)' },
  { id: 'Charon', labelVi: 'Nam điềm đạm (Charon)' },
  { id: 'Puck', labelVi: 'Nam năng động (Puck)' },
  { id: 'Fenrir', labelVi: 'Nam trầm rõ (Fenrir)' },
];

const VOICE_STORAGE_KEY = 'officequest_tts_voice';
const MAX_AUDIO_CACHE = 140;

export function pickVoiceForSpeaker(speakerRole?: string): TtsVoiceName | undefined {
  if (!speakerRole) return undefined;
  const role = speakerRole.toLowerCase();
  if (/(director|boss|manager|mr\.|david|john|alex|michael|ceo|lead|senior|it )/i.test(role)) {
    return 'Charon';
  }
  if (/(client|partner|sales|marketing|colleague|teammate)/i.test(role)) {
    return 'Puck';
  }
  if (/(hr|ms\.|mrs\.|sarah|emily|anna|receptionist|assistant|coordinator)/i.test(role)) {
    return 'Kore';
  }
  return undefined;
}

export interface DialogueLine {
  speaker: string;
  voice?: TtsVoiceName;
  text: string;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private activeAbort: AbortController | null = null;
  private activeSafetyTimer: number | null = null;
  private activeDialogueGapTimer: number | null = null;
  private activeRafId: number | null = null;
  private speechReqId: number = 0;
  private audioCache = new Map<string, string>();
  private ttsAvailable: boolean = false;
  private preferredVoice: TtsVoiceName = this.loadSavedVoice();
  private lastWritingKeyMs: number = 0;
  private writingNoteStep: number = 0;

  private loadSavedVoice(): TtsVoiceName {
    if (typeof window === 'undefined') return 'Kore';
    try {
      const raw = window.localStorage.getItem(VOICE_STORAGE_KEY);
      if (raw && TTS_VOICES.some((v) => v.id === raw)) {
        return raw as TtsVoiceName;
      }
    } catch {
      // ignore storage errors
    }
    return 'Kore';
  }

  public getPreferredVoice(): TtsVoiceName {
    return this.preferredVoice;
  }

  public setPreferredVoice(voice: TtsVoiceName) {
    this.preferredVoice = voice;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(VOICE_STORAGE_KEY, voice);
      } catch {
        // ignore
      }
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopSpeech();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak: number = 0.08,
    delaySec: number = 0
  ) {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playGlideTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak: number = 0.06,
    delaySec: number = 0
  ) {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      gainPeak,
      now + Math.min(0.015, duration * 0.25)
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTap() {
    this.playTone(540, 0.06, 'triangle', 0.04);
  }

  public playFlip() {
    this.playTone(392, 0.07, 'sine', 0.045, 0);
    this.playTone(523.25, 0.09, 'sine', 0.04, 0.04);
  }

  public playCorrect(combo: number = 1) {
    // Ascending pentatonic notes based on combo streak
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const baseIdx = Math.min(Math.max(combo - 1, 0), scale.length - 2);
    this.playTone(scale[baseIdx], 0.14, 'triangle', 0.08, 0);
    this.playTone(scale[baseIdx + 1], 0.22, 'sine', 0.09, 0.08);
  }

  public playMcqCorrectSparkle(combo: number = 1) {
    // Playful gamified MCQ sound: cartoon pop + combo-scaled triad + coin-sparkle chimes
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const baseIdx = Math.min(Math.max(combo - 1, 0), scale.length - 3);
    const root = scale[baseIdx];
    const mid = scale[baseIdx + 1];
    const top = scale[baseIdx + 2];

    // 1. Bouncy bubble pop on option select
    this.playGlideTone(380, 760, 0.07, 'sine', 0.055, 0);

    // 2. Cheerful ascending harmonic chime triad
    this.playTone(root, 0.12, 'triangle', 0.065, 0.03);
    this.playTone(mid, 0.14, 'triangle', 0.07, 0.085);
    this.playTone(top, 0.22, 'sine', 0.075, 0.14);

    // 3. Tactile Otter-Coin high bell sparkle
    this.playTone(1567.98, 0.14, 'sine', 0.036, 0.17);
    this.playTone(2093.0, 0.24, 'sine', 0.034, 0.22);

    // 4. Combo streak flourish for 3x and 5x+ streaks
    if (combo >= 3) {
      this.playGlideTone(740, 1046.5, 0.085, 'triangle', 0.042, 0.25);
      this.playTone(2349.32, 0.26, 'sine', 0.028, 0.27);
    }
    if (combo >= 5) {
      this.playTone(2637.02, 0.32, 'sine', 0.026, 0.32);
    }
  }

  public playWritingKeyPop(addedChar?: string) {
    if (this.muted) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastWritingKeyMs < 36) return;
    this.lastWritingKeyMs = nowMs;

    // Sentence-ending punctuation: tiny playful typewriter carriage bell
    if (addedChar && /[.!?]/.test(addedChar)) {
      this.playTone(1318.51, 0.14, 'sine', 0.036, 0);
      this.playTone(1760.0, 0.2, 'sine', 0.024, 0.03);
      return;
    }

    // Spacebar (word finished): bouncy wooden marimba pop
    if (addedChar === ' ') {
      this.playGlideTone(440, 620, 0.055, 'triangle', 0.032, 0);
      this.playNoiseBurst(0.018, 2200, 'bandpass', 0.012, 0);
      return;
    }

    // Regular keystroke: cheerful soft pentatonic pop + subtle mechanical click
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
    const baseFreq = scale[this.writingNoteStep % scale.length];
    this.writingNoteStep = (this.writingNoteStep + 1) % scale.length;
    const jitter = 0.985 + Math.random() * 0.03;

    this.playTone(baseFreq * jitter, 0.048, 'triangle', 0.026, 0);
    this.playNoiseBurst(0.014, 3000, 'highpass', 0.009, 0);
  }

  public playWritingBackspace() {
    if (this.muted) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastWritingKeyMs < 40) return;
    this.lastWritingKeyMs = nowMs;

    this.playGlideTone(360, 210, 0.055, 'sine', 0.026, 0);
  }

  public playWritingTileSnap(placedCount: number = 1) {
    if (this.muted) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const idx = Math.min(Math.max(0, placedCount - 1), scale.length - 1);
    const freq = scale[idx];

    this.playGlideTone(freq * 0.78, freq, 0.065, 'triangle', 0.045, 0);
    this.playTone(freq * 1.5, 0.09, 'sine', 0.022, 0.025);
  }

  public playWritingMilestone(kind: 'keyword' | 'word_goal' | 'ready' = 'keyword') {
    if (this.muted) return;
    if (kind === 'keyword') {
      // Crisp celebratory ding when hitting a target keyword or grammar fix
      this.playGlideTone(659.25, 987.77, 0.075, 'sine', 0.04, 0);
      this.playTone(1318.51, 0.18, 'sine', 0.042, 0.05);
      this.playTone(1760.0, 0.22, 'sine', 0.028, 0.1);
      return;
    }
    if (kind === 'word_goal') {
      // Cheerful 3-note chime when reaching target word count
      this.playTone(659.25, 0.1, 'triangle', 0.045, 0);
      this.playTone(783.99, 0.12, 'triangle', 0.048, 0.065);
      this.playTone(1046.5, 0.22, 'sine', 0.052, 0.13);
      return;
    }
    // 'ready' — subtle upbeat double-sparkle when typed sentence matches target
    this.playTone(783.99, 0.09, 'sine', 0.036, 0);
    this.playTone(1174.66, 0.16, 'sine', 0.038, 0.06);
  }

  public playWritingCorrectFanfare(combo: number = 1) {
    if (this.muted) return;
    // Playful writing victory: typewriter carriage ding + bouncy cartoon chord + sparkle bells
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const baseIdx = Math.min(Math.max(combo - 1, 0), scale.length - 3);

    // Classic typewriter bell ding
    this.playTone(1567.98, 0.16, 'sine', 0.048, 0);
    this.playTone(2093.0, 0.2, 'sine', 0.032, 0.025);

    // Cheerful ascending triad bounce
    this.playGlideTone(392, 659.25, 0.07, 'triangle', 0.048, 0.04);
    this.playTone(scale[baseIdx], 0.13, 'triangle', 0.062, 0.07);
    this.playTone(scale[baseIdx + 1], 0.15, 'triangle', 0.066, 0.13);
    this.playTone(scale[baseIdx + 2], 0.25, 'sine', 0.072, 0.19);

    if (combo >= 3) {
      this.playTone(2349.32, 0.26, 'sine', 0.028, 0.25);
    }
  }

  public playWrong() {
    this.playTone(220, 0.14, 'sawtooth', 0.035, 0);
    this.playTone(174.61, 0.2, 'triangle', 0.045, 0.09);
  }

  public playVictory(passed: boolean = true) {
    if (passed) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.25, 'triangle', 0.075, idx * 0.09);
      });
    } else {
      const notes = [440, 392, 349.23];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.22, 'sine', 0.06, idx * 0.11);
      });
    }
  }

  public playModuleComplete(delayOffsetSec: number = 0.36) {
    // Celebratory harmonic fanfare + sparkle chimes paired with screen-wide module confetti.
    const t = Math.max(0, delayOffsetSec);

    // Rising celebratory arpeggio
    this.playTone(523.25, 0.18, 'sine', 0.055, t + 0.0);
    this.playTone(659.25, 0.18, 'triangle', 0.05, t + 0.0);
    this.playTone(783.99, 0.18, 'triangle', 0.06, t + 0.1);
    this.playTone(1046.5, 0.22, 'triangle', 0.07, t + 0.2);
    this.playTone(987.77, 0.14, 'sine', 0.05, t + 0.32);

    // Warm major triumph chord resolution
    this.playTone(523.25, 0.65, 'sine', 0.045, t + 0.42);
    this.playTone(659.25, 0.65, 'sine', 0.04, t + 0.42);
    this.playTone(783.99, 0.7, 'triangle', 0.045, t + 0.42);
    this.playTone(1046.5, 0.75, 'triangle', 0.06, t + 0.42);

    // High bell-like confetti sparkle chimes
    this.playTone(1318.51, 0.32, 'sine', 0.038, t + 0.5);
    this.playTone(1567.98, 0.38, 'sine', 0.038, t + 0.58);
    this.playTone(2093.0, 0.52, 'sine', 0.032, t + 0.66);
  }

  private playNoiseBurst(
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType = 'bandpass',
    gainPeak: number = 0.04,
    delaySec: number = 0
  ) {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const sampleCount = Math.max(128, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime + delaySec;
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    source.start(now);
    source.stop(now + duration + 0.02);
  }

  public playLevelCompleteFireworks(delayOffsetSec: number = 0.25) {
    // Grand level-mastery fanfare + multi-burst firework launches, pops & crackle sparkles
    const t = Math.max(0, delayOffsetSec);

    // 1. Royal brass-like triumph fanfare (G4 -> C5 -> E5 -> G5 -> E5 -> G5 -> C6)
    const fanfare: [number, number, number, OscillatorType, number][] = [
      [392.0, 0.14, 0.0, 'triangle', 0.055],
      [523.25, 0.14, 0.12, 'triangle', 0.06],
      [659.25, 0.14, 0.24, 'triangle', 0.065],
      [783.99, 0.26, 0.36, 'triangle', 0.075],
      [659.25, 0.12, 0.62, 'sine', 0.055],
      [783.99, 0.14, 0.74, 'triangle', 0.065],
      [1046.5, 0.75, 0.88, 'triangle', 0.075],
    ];
    fanfare.forEach(([freq, dur, off, oscType, vol]) => {
      this.playTone(freq, dur, oscType, vol, t + off);
    });

    // Warm grand chord under C6
    this.playTone(523.25, 0.85, 'sine', 0.04, t + 0.88);
    this.playTone(659.25, 0.85, 'sine', 0.04, t + 0.88);
    this.playTone(783.99, 0.85, 'triangle', 0.045, t + 0.88);

    // 2. Four staggered firework rocket launches + skyburst pops + sparkling chimes
    const bursts = [
      { delay: 0.3, pitch: 1567.98, subPitch: 2093.0 },
      { delay: 0.92, pitch: 1760.0, subPitch: 2349.32 },
      { delay: 1.55, pitch: 1975.53, subPitch: 2637.02 },
      { delay: 2.25, pitch: 2093.0, subPitch: 3135.96 },
    ];

    bursts.forEach((b, idx) => {
      const burstAt = t + b.delay;
      // Rocket whistle ascending
      this.playGlideTone(360 + idx * 55, 1320 + idx * 90, 0.2, 'sine', 0.022, Math.max(0, burstAt - 0.18));
      // Soft firework pop + warm crackle tail
      this.playTone(130 + idx * 14, 0.16, 'sine', 0.055, burstAt);
      this.playNoiseBurst(0.28, 1650 + idx * 250, 'bandpass', 0.036, burstAt + 0.02);
      this.playNoiseBurst(0.36, 3600, 'highpass', 0.018, burstAt + 0.08);
      // Starlight chimes showering down
      this.playTone(b.pitch, 0.28, 'sine', 0.038, burstAt + 0.04);
      this.playTone(b.subPitch, 0.36, 'sine', 0.03, burstAt + 0.11);
    });
  }

  public playMicStart() {
    this.playTone(660, 0.08, 'sine', 0.055, 0);
    this.playTone(880, 0.12, 'sine', 0.055, 0.06);
  }

  public playMicStop() {
    this.playTone(660, 0.08, 'sine', 0.045, 0);
    this.playTone(493.88, 0.12, 'sine', 0.045, 0.06);
  }

  public playTick() {
    this.playTone(900, 0.035, 'sine', 0.02);
  }

  private setCacheEntry(key: string, objectUrl: string) {
    if (this.audioCache.has(key)) {
      this.audioCache.delete(key);
    } else if (this.audioCache.size >= MAX_AUDIO_CACHE) {
      const oldestKey = this.audioCache.keys().next().value;
      if (oldestKey) {
        const oldUrl = this.audioCache.get(oldestKey);
        this.audioCache.delete(oldestKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
      }
    }
    this.audioCache.set(key, objectUrl);
  }

  public stopSpeech() {
    this.speechReqId += 1;
    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }
    if (this.activeRafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.activeRafId);
      this.activeRafId = null;
    }
    if (this.activeSafetyTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.activeSafetyTimer);
      this.activeSafetyTimer = null;
    }
    if (this.activeDialogueGapTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.activeDialogueGapTimer);
      this.activeDialogueGapTimer = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
      } catch {
        // ignore
      }
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.activeUtterance = null;
  }

  public prefetchEnglish(_text: string, _voiceOverride?: TtsVoiceName) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    // Trigger browser voice list warm-up cleanly with zero network requests
    window.speechSynthesis.getVoices();
  }

  private pickBestBrowserVoice(
    voices: SpeechSynthesisVoice[],
    voiceProfile: TtsVoiceName
  ): SpeechSynthesisVoice | undefined {
    const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    if (english.length === 0) return undefined;

    const wantsMale = voiceProfile === 'Charon' || voiceProfile === 'Puck' || voiceProfile === 'Fenrir';

    const scoreVoice = (v: SpeechSynthesisVoice): number => {
      let s = 0;
      const name = v.name.toLowerCase();
      const lang = v.lang.toLowerCase();
      if (lang === 'en-us') s += 30;
      else if (lang === 'en-gb') s += 20;
      if (/natural|neural|online/i.test(name)) s += 50;
      if (/google us english/i.test(name)) s += 38;
      if (wantsMale) {
        if (/guy|andrew|brian|daniel|alex|ryan|christopher|eric|eric|male|david/i.test(name)) s += 42;
        if (/aria|jenny|ava|emma|samantha|karen|female|zira/i.test(name)) s -= 15;
      } else {
        if (/aria|jenny|ava|emma|samantha|karen|moira|sonia|female|zira/i.test(name)) s += 42;
        if (/guy|andrew|brian|daniel|alex|david|male/i.test(name)) s -= 15;
      }
      if (/espeak|compact|festival/i.test(name)) s -= 40;
      return s;
    };

    return [...english].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
  }

  private speakWithWebSpeech(
    text: string,
    rate: number,
    reqId: number,
    finish: () => void,
    onProgress?: (ratio: number) => void,
    voiceProfile: TtsVoiceName = this.preferredVoice
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.activeSafetyTimer = Number(
        globalThis.setTimeout(finish, Math.min(2400, text.length * 45))
      );
      return;
    }

    if (reqId !== this.speechReqId) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = rate;
    utterance.pitch =
      voiceProfile === 'Fenrir'
        ? 0.9
        : voiceProfile === 'Charon'
        ? 0.95
        : voiceProfile === 'Puck'
        ? 1.05
        : voiceProfile === 'Zephyr'
        ? 1.04
        : 1.02;

    const voices = window.speechSynthesis.getVoices();
    const preferred = this.pickBestBrowserVoice(voices, voiceProfile);
    if (preferred) {
      utterance.voice = preferred;
    }

    if (onProgress) {
      utterance.onboundary = (ev) => {
        if (reqId !== this.speechReqId) return;
        const ratio = text.length > 0 ? Math.min(1, Math.max(0, ev.charIndex / text.length)) : 0;
        onProgress(ratio);
      };
    }

    utterance.onend = () => {
      onProgress?.(1);
      finish();
    };
    utterance.onerror = finish;

    const safetyMs = Math.max(2000, Math.min(18000, text.length * 95));
    this.activeSafetyTimer = window.setTimeout(finish, safetyMs);

    this.activeUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  private playAudioUrl(
    url: string,
    rate: number,
    reqId: number,
    finish: () => void,
    fallbackText: string,
    onProgress?: (ratio: number) => void
  ) {
    if (reqId !== this.speechReqId) return;
    const audio = new Audio(url);
    audio.playbackRate = rate;
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;

    const tickProgress = () => {
      if (reqId !== this.speechReqId || !this.activeAudio) return;
      if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
        onProgress?.(Math.min(1, Math.max(0, audio.currentTime / audio.duration)));
      }
      if (!audio.paused && !audio.ended) {
        this.activeRafId = window.requestAnimationFrame(tickProgress);
      }
    };

    audio.onended = () => {
      onProgress?.(1);
      finish();
    };
    audio.onerror = () => {
      if (reqId !== this.speechReqId) return;
      this.speakWithWebSpeech(fallbackText, rate, reqId, finish, onProgress);
    };

    this.activeAudio = audio;
    const playPromise = audio.play();
    if (onProgress) {
      this.activeRafId = window.requestAnimationFrame(tickProgress);
    }
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (reqId !== this.speechReqId) return;
        this.speakWithWebSpeech(fallbackText, rate, reqId, finish, onProgress);
      });
    }
  }

  public speakEnglish(
    text: string,
    rate: number = 1.0,
    onStart?: () => void,
    onEnd?: () => void,
    voiceOverride?: TtsVoiceName,
    onProgress?: (ratio: number) => void
  ) {
    const clean = text.trim();
    if (!clean || typeof window === 'undefined') {
      onEnd?.();
      return;
    }

    this.stopSpeech();
    const reqId = this.speechReqId;
    const clampedRate = Math.max(0.55, Math.min(1.5, rate));
    const voiceName = voiceOverride ?? this.preferredVoice;
    const cacheKey = `${voiceName}::${clean}`;

    let ended = false;
    const finish = () => {
      if (this.activeRafId !== null) {
        window.cancelAnimationFrame(this.activeRafId);
        this.activeRafId = null;
      }
      if (this.activeSafetyTimer !== null) {
        window.clearTimeout(this.activeSafetyTimer);
        this.activeSafetyTimer = null;
      }
      if (!ended) {
        ended = true;
        onEnd?.();
      }
    };

    const cachedUrl = this.audioCache.get(cacheKey);
    if (cachedUrl) {
      // Touch LRU order
      this.setCacheEntry(cacheKey, cachedUrl);
      onStart?.();
      this.playAudioUrl(cachedUrl, clampedRate, reqId, finish, clean, onProgress);
      return;
    }

    if (!this.ttsAvailable || clean.length > 750) {
      onStart?.();
      this.speakWithWebSpeech(clean, clampedRate, reqId, finish, onProgress, voiceName);
      return;
    }

    const controller = new AbortController();
    this.activeAbort = controller;
    onStart?.();

    fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, voiceName }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (reqId !== this.speechReqId) return;
        if (!res.ok) {
          if (res.status === 503) {
            this.ttsAvailable = false;
          }
          throw new Error(`TTS HTTP ${res.status}`);
        }
        const blob = await res.blob();
        if (reqId !== this.speechReqId) return;
        if (blob.size === 0) {
          throw new Error('Empty audio blob');
        }
        const url = URL.createObjectURL(blob);
        this.setCacheEntry(cacheKey, url);
        this.playAudioUrl(url, clampedRate, reqId, finish, clean, onProgress);
      })
      .catch((err) => {
        if (controller.signal.aborted || reqId !== this.speechReqId) {
          return;
        }
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        this.speakWithWebSpeech(clean, clampedRate, reqId, finish, onProgress);
      });
  }

  public speakDialogueLines(
    lines: DialogueLine[],
    rate: number = 1.0,
    onLineChange?: (lineIndex: number) => void,
    onEnd?: () => void
  ) {
    const cleanLines = lines.filter((l) => l.text.trim().length > 0);
    if (cleanLines.length === 0 || typeof window === 'undefined') {
      onLineChange?.(-1);
      onEnd?.();
      return;
    }

    this.stopSpeech();
    const reqId = this.speechReqId;
    const clampedRate = Math.max(0.55, Math.min(1.5, rate));

    const playLineAt = (idx: number) => {
      if (reqId !== this.speechReqId) return;
      if (idx >= cleanLines.length) {
        onLineChange?.(-1);
        onEnd?.();
        return;
      }

      const line = cleanLines[idx];
      const clean = line.text.trim();
      const voiceName = line.voice ?? pickVoiceForSpeaker(line.speaker) ?? this.preferredVoice;
      const cacheKey = `${voiceName}::${clean}`;

      onLineChange?.(idx);

      let lineDone = false;
      const finishLine = () => {
        if (lineDone || reqId !== this.speechReqId) return;
        lineDone = true;
        if (this.activeSafetyTimer !== null) {
          window.clearTimeout(this.activeSafetyTimer);
          this.activeSafetyTimer = null;
        }
        if (idx + 1 >= cleanLines.length) {
          onLineChange?.(-1);
          onEnd?.();
        } else {
          this.activeDialogueGapTimer = window.setTimeout(() => {
            this.activeDialogueGapTimer = null;
            playLineAt(idx + 1);
          }, 240);
        }
      };

      const cachedUrl = this.audioCache.get(cacheKey);
      if (cachedUrl) {
        this.setCacheEntry(cacheKey, cachedUrl);
        this.playAudioUrl(cachedUrl, clampedRate, reqId, finishLine, clean);
        return;
      }

      if (!this.ttsAvailable || clean.length > 750) {
        this.speakWithWebSpeech(clean, clampedRate, reqId, finishLine, undefined, voiceName);
        return;
      }

      const controller = new AbortController();
      this.activeAbort = controller;
      fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, voiceName }),
        signal: controller.signal,
      })
        .then(async (res) => {
          if (reqId !== this.speechReqId) return;
          if (!res.ok) {
            if (res.status === 503) this.ttsAvailable = false;
            throw new Error(`TTS HTTP ${res.status}`);
          }
          const blob = await res.blob();
          if (reqId !== this.speechReqId || blob.size === 0) throw new Error('Empty blob');
          const url = URL.createObjectURL(blob);
          this.setCacheEntry(cacheKey, url);
          this.playAudioUrl(url, clampedRate, reqId, finishLine, clean);
        })
        .catch((err) => {
          if (controller.signal.aborted || reqId !== this.speechReqId) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          this.speakWithWebSpeech(clean, clampedRate, reqId, finishLine, undefined, voiceName);
        });
    };

    playLineAt(0);
  }
}

export const audioEngine = new SoundEngine();

export interface SpeechEvalResult {
  transcript: string;
  score: number; // 0-100
  wordMatches: { word: string; matched: boolean }[];
}

function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/[^a-z0-9']/g, '');
}

export function evaluateSpokenResponse(target: string, spoken: string): SpeechEvalResult {
  const targetTokens = target.split(/\s+/).filter(Boolean);
  const spokenSet = new Set(
    spoken
      .split(/\s+/)
      .map(normalizeWord)
      .filter(Boolean)
  );

  let hits = 0;
  const wordMatches = targetTokens.map((raw) => {
    const clean = normalizeWord(raw);
    const matched = clean.length > 0 && spokenSet.has(clean);
    if (matched) hits += 1;
    return { word: raw, matched };
  });

  const score = targetTokens.length > 0 ? Math.round((hits / targetTokens.length) * 100) : 0;
  return {
    transcript: spoken,
    score,
    wordMatches,
  };
}

export interface SpeechRecognitionStartOptions {
  continuous?: boolean;
}

export interface SpeechRecognitionController {
  supported: boolean;
  start: (
    onResult: (transcript: string, isFinal: boolean) => void,
    onError: (reason: string) => void,
    onEnd: () => void,
    options?: SpeechRecognitionStartOptions
  ) => void;
  stop: () => void;
}

export function createSpeechRecognition(): SpeechRecognitionController {
  if (typeof window === 'undefined') {
    return { supported: false, start: () => {}, stop: () => {} };
  }

  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  const RecClass = win.SpeechRecognition || win.webkitSpeechRecognition;

  if (!RecClass) {
    return { supported: false, start: () => {}, stop: () => {} };
  }

  let recognition: SpeechRecognitionInstance | null = null;
  let manuallyStopped = true;
  let restartTimer: number | null = null;

  const clearRestartTimer = () => {
    if (restartTimer !== null) {
      window.clearTimeout(restartTimer);
      restartTimer = null;
    }
  };

  return {
    supported: true,
    start: (onResult, onError, onEnd, options) => {
      clearRestartTimer();
      manuallyStopped = false;
      const isContinuous = Boolean(options?.continuous);
      let committedTranscript = '';
      let currentSessionFinal = '';
      let restartCount = 0;

      const launchInstance = () => {
        if (manuallyStopped) return;
        try {
          const rec = new RecClass();
          recognition = rec;
          rec.lang = 'en-US';
          rec.interimResults = true;
          rec.maxAlternatives = 1;
          rec.continuous = isContinuous;

          rec.onresult = (event: SpeechRecognitionResultEvent) => {
            let sessionFinal = '';
            let sessionInterim = '';
            let anyFinal = false;
            for (let i = 0; i < event.results.length; i++) {
              const res = event.results[i];
              const chunk = res[0]?.transcript ?? '';
              if (res.isFinal) {
                sessionFinal += chunk + ' ';
                anyFinal = true;
              } else {
                sessionInterim += chunk + ' ';
              }
            }
            currentSessionFinal = sessionFinal.trim();
            const merged = [committedTranscript, currentSessionFinal, sessionInterim.trim()]
              .filter(Boolean)
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            onResult(merged, isContinuous ? false : anyFinal);
          };

          rec.onerror = (ev: { error?: string }) => {
            const errCode = ev.error || 'microphone_error';
            // In continuous manual-stop mode, ignore transient silence timeouts
            if (isContinuous && !manuallyStopped && errCode === 'no-speech') {
              return;
            }
            if (manuallyStopped && errCode === 'aborted') {
              return;
            }
            manuallyStopped = true;
            clearRestartTimer();
            onError(errCode);
          };

          rec.onend = () => {
            if (isContinuous && !manuallyStopped && restartCount < 12) {
              if (currentSessionFinal) {
                committedTranscript = [committedTranscript, currentSessionFinal]
                  .filter(Boolean)
                  .join(' ')
                  .replace(/\s+/g, ' ')
                  .trim();
                currentSessionFinal = '';
              }
              restartCount += 1;
              restartTimer = window.setTimeout(() => {
                launchInstance();
              }, 120);
              return;
            }
            manuallyStopped = true;
            clearRestartTimer();
            onEnd();
          };

          rec.start();
        } catch {
          manuallyStopped = true;
          clearRestartTimer();
          onError('start_failed');
        }
      };

      launchInstance();
    },
    stop: () => {
      manuallyStopped = true;
      clearRestartTimer();
      try {
        recognition?.stop();
      } catch {
        // ignore
      }
    },
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

export interface VoiceRecorderSession {
  supported: boolean;
  start: () => Promise<boolean>;
  stop: () => Promise<string | null>;
  cancel: () => void;
}

export function createVoiceRecorder(): VoiceRecorderSession {
  const canRecord =
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  if (!canRecord) {
    return {
      supported: false,
      start: async () => false,
      stop: async () => null,
      cancel: () => {},
    };
  }

  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let chunks: Blob[] = [];

  const cleanupStream = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
  };

  return {
    supported: true,
    start: async () => {
      try {
        cleanupStream();
        chunks = [];
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (ev: BlobEvent) => {
          if (ev.data && ev.data.size > 0) {
            chunks.push(ev.data);
          }
        };
        recorder.start();
        return true;
      } catch {
        cleanupStream();
        recorder = null;
        return false;
      }
    },
    stop: () =>
      new Promise<string | null>((resolve) => {
        if (!recorder || recorder.state === 'inactive') {
          cleanupStream();
          resolve(null);
          return;
        }
        const activeRecorder = recorder;
        activeRecorder.onstop = () => {
          const mimeType = activeRecorder.mimeType || 'audio/webm';
          const blob = new Blob(chunks, { type: mimeType });
          cleanupStream();
          recorder = null;
          if (blob.size > 0) {
            resolve(URL.createObjectURL(blob));
          } else {
            resolve(null);
          }
        };
        try {
          activeRecorder.stop();
        } catch {
          cleanupStream();
          recorder = null;
          resolve(null);
        }
      }),
    cancel: () => {
      try {
        if (recorder && recorder.state !== 'inactive') {
          recorder.stop();
        }
      } catch {
        // ignore
      }
      recorder = null;
      cleanupStream();
    },
  };
}
