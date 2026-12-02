import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AudioSynthesisService {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private volume: number = 0.5;

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  public playTone(freq: number, type: OscillatorType, duration: number, gainMultiplier: number = 1.0): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      const targetGain = this.volume * gainMultiplier * 0.3;
      gain.gain.setValueAtTime(targetGain, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Audio context silently handled
    }
  }

  public playClick(): void {
    this.playTone(600, 'sine', 0.05, 0.4);
  }

  public playSuccess(): void {
    this.playTone(523.25, 'triangle', 0.1, 0.6);
    setTimeout(() => this.playTone(659.25, 'triangle', 0.1, 0.6), 80);
    setTimeout(() => this.playTone(783.99, 'triangle', 0.2, 0.7), 160);
  }

  public playError(): void {
    this.playTone(260, 'sawtooth', 0.12, 0.7);
    setTimeout(() => this.playTone(220, 'sawtooth', 0.18, 0.8), 90);
  }

  public playCoin(): void {
    this.playTone(987.77, 'sine', 0.08, 0.6);
    setTimeout(() => this.playTone(1318.51, 'sine', 0.2, 0.7), 60);
  }

  public playLevelUp(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.15, 0.7), idx * 75);
    });
  }

  public playDialogueBlip(): void {
    this.playTone(480 + Math.random() * 80, 'sine', 0.03, 0.15);
  }

  public playPop(): void {
    this.playTone(750, 'sine', 0.04, 0.4);
  }
}
