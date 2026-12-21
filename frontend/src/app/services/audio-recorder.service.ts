import { Injectable } from '@angular/core';

const SPEECH_SAMPLE_RATE = 16000;

@Injectable({ providedIn: 'root' })
export class AudioRecorderService {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private startInProgress = false;
  private startRequestId = 0;

  /** Indica si el navegador permite grabar audio (micrófono + MediaRecorder). */
  isSupported(): boolean {
    return typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== 'undefined';
  }

  async start(): Promise<void> {
    if (this.startInProgress || this.stream || this.recorder) {
      throw new Error('Ya hay una grabación activa.');
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      throw new Error('Este navegador no permite grabar audio.');
    }

    this.startInProgress = true;
    const requestId = ++this.startRequestId;
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: { ideal: 1 },
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: true },
        },
      });
      if (requestId !== this.startRequestId) {
        throw new Error('El inicio de la grabación fue cancelado.');
      }
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
        .find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      this.chunks = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };
      recorder.start();
      this.stream = stream;
      this.recorder = recorder;
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      throw error;
    } finally {
      this.startInProgress = false;
    }
  }

  async stop(): Promise<Blob> {
    const recorder = this.recorder;
    if (!recorder || recorder.state !== 'recording') {
      throw new Error('No hay una grabación activa.');
    }

    let rawAudio: Blob;
    try {
      rawAudio = await new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => resolve(new Blob(this.chunks, { type: recorder.mimeType }));
        recorder.onerror = () => reject(new Error('No se pudo completar la grabación de audio.'));
        recorder.stop();
      });
    } finally {
      this.releaseStream();
      this.recorder = null;
      this.chunks = [];
    }

    return this.convertToWav(rawAudio);
  }

  cancel(): void {
    this.startRequestId++;
    const recorder = this.recorder;
    this.recorder = null;
    if (recorder?.state === 'recording') {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      recorder.stop();
    }
    this.releaseStream();
    this.chunks = [];
  }

  private async convertToWav(rawAudio: Blob): Promise<Blob> {
    const context = new AudioContext();
    try {
      const decoded = await context.decodeAudioData(await rawAudio.arrayBuffer());
      const mono = new Float32Array(decoded.length);
      for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
        const samples = decoded.getChannelData(channel);
        for (let index = 0; index < samples.length; index++) {
          mono[index] += samples[index] / decoded.numberOfChannels;
        }
      }

      const outputLength = Math.ceil(mono.length * SPEECH_SAMPLE_RATE / decoded.sampleRate);
      const pcm = new ArrayBuffer(44 + outputLength * 2);
      const view = new DataView(pcm);
      this.writeWavHeader(view, outputLength);
      for (let index = 0; index < outputLength; index++) {
        const sourcePosition = index * decoded.sampleRate / SPEECH_SAMPLE_RATE;
        const leftIndex = Math.floor(sourcePosition);
        const rightIndex = Math.min(leftIndex + 1, mono.length - 1);
        const fraction = sourcePosition - leftIndex;
        const sample = mono[leftIndex] * (1 - fraction) + mono[rightIndex] * fraction;
        const clipped = Math.max(-1, Math.min(1, sample));
        view.setInt16(44 + index * 2, clipped < 0 ? clipped * 0x8000 : clipped * 0x7fff, true);
      }
      return new Blob([pcm], { type: 'audio/wav' });
    } finally {
      await context.close();
    }
  }

  private writeWavHeader(view: DataView, sampleCount: number): void {
    const writeString = (offset: number, value: string) => {
      for (let index = 0; index < value.length; index++) {
        view.setUint8(offset + index, value.charCodeAt(index));
      }
    };
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + sampleCount * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, SPEECH_SAMPLE_RATE, true);
    view.setUint32(28, SPEECH_SAMPLE_RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, sampleCount * 2, true);
  }

  private releaseStream(): void {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }
}
