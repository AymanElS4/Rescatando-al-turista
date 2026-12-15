import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class SpeechService {
  private synth: SpeechSynthesis | null = null;
  private currentOwner: object | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
    }
  }

  public speak(text: string, lang: string = 'en-US'): void {
    this.startSpeaking(text, lang, null);
  }

  public speakWithOwner(owner: object, text: string, lang: string = 'en-US'): void {
    this.startSpeaking(text, lang, owner);
  }

  private startSpeaking(text: string, lang: string, owner: object | null): void {
    if (!this.synth) {
      console.warn('Speech synthesis is not available in this browser.');
      return;
    }

    try {
      if (this.synth.speaking || this.synth.pending) {
        this.synth.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 0.9;
      utterance.pitch = 1.0;

      const voices = this.synth.getVoices();
      if (voices.length === 0) {
        console.warn('No speech voices are listed yet; using the browser default voice.');
      }

      const language = lang.split('-')[0].toLowerCase();
      const matchingVoices = voices.filter(v => v.lang.toLowerCase().startsWith(language));
      const preferred = matchingVoices.find(v => v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha'))
        ?? matchingVoices.find(v => v.default)
        ?? matchingVoices[0];
      if (preferred) {
        utterance.voice = preferred;
      }

      this.currentOwner = owner;
      this.currentUtterance = utterance;
      utterance.onerror = event => {
        this.clearCurrentUtterance(utterance);
        if (event.error === 'interrupted' || event.error === 'canceled') {
          return;
        }

        console.error('Speech synthesis failed:', {
          text,
          lang,
          voice: preferred?.name ?? 'browser default',
          availableVoices: voices.map(({ name, lang: voiceLang }) => ({ name, lang: voiceLang })),
          userAgent: navigator.userAgent,
          error: event.error,
        });
      };
      utterance.onend = () => this.clearCurrentUtterance(utterance);

      this.synth.speak(utterance);
    } catch (error) {
      this.clearCurrentUtterance();
      console.error('Unable to start speech synthesis:', {
        text,
        lang,
        error,
      });
    }
  }

  public cancel(owner?: object): void {
    if (owner && this.currentOwner !== owner) {
      return;
    }

    if (this.synth && (this.synth.speaking || this.synth.pending)) {
      this.synth.cancel();
    }
    this.clearCurrentUtterance();
  }

  private clearCurrentUtterance(utterance?: SpeechSynthesisUtterance): void {
    if (utterance && this.currentUtterance !== utterance) {
      return;
    }
    this.currentOwner = null;
    this.currentUtterance = null;
  }
}
