// Synthesized Web Audio API sound effects (zero external assets required)

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      const saved = localStorage.getItem('ghostbunker_muted');
      if (saved === 'true') this.muted = true;
    } catch {
      // ignore storage restrictions
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem('ghostbunker_muted', String(muted));
    } catch {
      // ignore
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // user gesture required
      });
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDice(): void {
    for (let i = 0; i < 6; i++) {
      const freq = 220 + Math.random() * 240;
      this.tone(freq, 0.045, 'square', 0.03, i * 0.045, freq * 0.65);
    }
    this.tone(180, 0.08, 'triangle', 0.055, 0.28, 120);
  }

  public playStep(): void {
    this.tone(520, 0.045, 'sine', 0.03, 0, 390);
  }

  public playBuy(): void {
    this.tone(523.25, 0.1, 'triangle', 0.075, 0);
    this.tone(659.25, 0.12, 'triangle', 0.075, 0.07);
    this.tone(783.99, 0.18, 'triangle', 0.08, 0.14);
  }

  public playCash(): void {
    // Crisp cash register chime
    this.tone(1046.5, 0.08, 'sine', 0.06, 0);
    this.tone(1318.5, 0.16, 'sine', 0.07, 0.06);
    this.tone(1568, 0.22, 'triangle', 0.05, 0.11);
  }

  public playPay(): void {
    this.tone(330, 0.12, 'sawtooth', 0.04, 0, 240);
    this.tone(240, 0.16, 'sawtooth', 0.035, 0.08, 175);
  }

  public playCard(): void {
    this.tone(620, 0.06, 'sine', 0.045, 0, 880);
    this.tone(740, 0.11, 'triangle', 0.045, 0.05, 580);
  }

  public playJailAlarm(): void {
    for (let i = 0; i < 3; i++) {
      this.tone(640, 0.13, 'sawtooth', 0.05, i * 0.18, 420);
    }
  }

  public playBuild(): void {
    this.tone(392, 0.08, 'triangle', 0.07, 0);
    this.tone(587.33, 0.14, 'triangle', 0.075, 0.07);
  }

  public playBankrupt(): void {
    this.tone(311, 0.24, 'sawtooth', 0.05, 0, 233);
    this.tone(233, 0.3, 'sawtooth', 0.05, 0.2, 146);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, i === notes.length - 1 ? 0.45 : 0.14, 'triangle', 0.08, i * 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
