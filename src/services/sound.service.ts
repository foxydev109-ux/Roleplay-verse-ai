
import { Injectable, signal, effect, inject } from '@angular/core';
import { StoreService } from './store.service';

@Injectable({
  providedIn: 'root'
})
export class SoundService {
  private store = inject(StoreService);
  private audioCtx: AudioContext | null = null;
  
  // State
  soundEnabled = signal(true);
  isMusicPlaying = signal(false);

  // Audio Nodes
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private vinylNode: AudioBufferSourceNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  
  // Music Scheduler state
  private nextNoteTime = 0;
  private timerID: any;
  private beatCount = 0;

  constructor() {
    this.initAudio();
    
    effect(() => {
      const user = this.store.user();
      if (!this.audioCtx) return;
      
      const settings = user ? user.settings : {
        musicEnabled: true,
        musicVolume: 0.4,
        ambientVolume: 0.5,
        sfxEnabled: true
      };

      // Music enabled state
      if (settings.musicEnabled && !this.isMusicPlaying()) {
        this.startMusic();
      } else if (!settings.musicEnabled && this.isMusicPlaying()) {
        this.stopMusic();
      }

      const t = this.audioCtx.currentTime;

      // Volumes
      if (this.musicGain) {
         this.musicGain.gain.linearRampToValueAtTime(settings.musicVolume * 0.4, t + 0.2); // Capped music vol to 40%
      }
      if (this.ambientGain) {
        this.ambientGain.gain.linearRampToValueAtTime(settings.ambientVolume, t + 0.2);
      }
      
      // SFX enabled state
      this.soundEnabled.set(settings.sfxEnabled);
    });
  }

  private initAudio() {
    if (typeof window !== 'undefined' && !this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
        
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = 0.5;
        this.masterGain.connect(this.audioCtx.destination);

        this.musicGain = this.audioCtx.createGain();
        this.musicGain.gain.value = 0.0;
        this.musicGain.connect(this.masterGain);
        
        this.ambientGain = this.audioCtx.createGain();
        this.ambientGain.gain.value = 0.0;
        this.ambientGain.connect(this.masterGain);
      }
    }
  }

  public async resume() {
    if (this.audioCtx?.state === 'suspended') {
      await this.audioCtx.resume();
    }
  }
  
  // ==========================================
  // AMBIANCE SYSTEM
  // ==========================================
  
  async playAmbiance(soundUrl: string) {
    if (!this.audioCtx || !this.ambientGain) return;
    this.resume();
    
    if (this.ambientSource) {
      this.stopAmbiance();
    }

    try {
      const response = await fetch(soundUrl);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.audioCtx.decodeAudioData(arrayBuffer);
      
      this.ambientSource = this.audioCtx.createBufferSource();
      this.ambientSource.buffer = audioBuffer;
      this.ambientSource.loop = true;
      this.ambientSource.connect(this.ambientGain);
      this.ambientSource.start();
      
      const t = this.audioCtx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(t);
      this.ambientGain.gain.setValueAtTime(0, t);
      const targetVolume = this.store.user()?.settings.ambientVolume ?? 0.5;
      this.ambientGain.gain.linearRampToValueAtTime(targetVolume, t + 3);

    } catch(e) { console.error('Failed to load ambiance:', e); }
  }
  
  stopAmbiance() {
    if (!this.audioCtx || !this.ambientGain || !this.ambientSource) return;
    const t = this.audioCtx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(t);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, t);
    this.ambientGain.gain.linearRampToValueAtTime(0, t + 2);
    
    const source = this.ambientSource;
    setTimeout(() => { source.stop(); }, 2000);
    this.ambientSource = null;
  }
  
  // ==========================================
  // MUSIC SYSTEM (Lo-Fi Generator)
  // ==========================================

  private startMusic() {
    if (!this.audioCtx || !this.musicGain || this.isMusicPlaying()) return;
    this.resume();
    this.isMusicPlaying.set(true);
    
    const t = this.audioCtx.currentTime;
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setValueAtTime(0, t);
    const targetVolume = (this.store.user()?.settings.musicVolume ?? 0.4) * 0.4;
    this.musicGain.gain.linearRampToValueAtTime(targetVolume, t + 2);

    this.startVinylNoise();

    this.nextNoteTime = this.audioCtx.currentTime + 0.1;
    this.beatCount = 0;
    this.scheduler();
  }

  private stopMusic() {
    if (!this.musicGain || !this.audioCtx) return;
    this.isMusicPlaying.set(false);
    
    const t = this.audioCtx.currentTime;
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, t);
    this.musicGain.gain.linearRampToValueAtTime(0, t + 1);

    setTimeout(() => {
      if (this.vinylNode) {
        this.vinylNode.stop();
        this.vinylNode = null;
      }
      clearTimeout(this.timerID);
    }, 1000);
  }

  private scheduler() {
    if (!this.isMusicPlaying() || !this.audioCtx) return;
    while (this.nextNoteTime < this.audioCtx.currentTime + 0.1) {
      this.scheduleBeat(this.nextNoteTime);
      this.advanceBeat();
    }
    this.timerID = setTimeout(() => this.scheduler(), 25);
  }

  private advanceBeat() {
    const tempo = 80;
    const secondsPerBeat = 60.0 / tempo;
    this.nextNoteTime += 0.5 * secondsPerBeat;
    this.beatCount++;
  }

  private scheduleBeat(time: number) {
    const beat = this.beatCount % 16;
    if (beat === 0 || beat === 7 || beat === 10) this.playKick(time);
    if (beat === 4 || beat === 12) this.playSnare(time);
    if (beat % 2 === 0) this.playHiHat(time);
    if (this.beatCount % 32 === 0) this.playChord(time, 'Cmaj9');
    if (this.beatCount % 32 === 16) this.playChord(time, 'Fmaj9');
  }

  private startVinylNoise() {
    if (!this.audioCtx || !this.musicGain) return;
    const bufferSize = this.audioCtx.sampleRate * 2;
    const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = data[i];
      data[i] *= 3.5;
    }
    this.vinylNode = this.audioCtx.createBufferSource();
    this.vinylNode.buffer = buffer;
    this.vinylNode.loop = true;
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800;
    const gain = this.audioCtx.createGain();
    gain.gain.value = 0.05;
    this.vinylNode.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    this.vinylNode.start();
  }

  private playKick(time: number) {
    if (!this.audioCtx || !this.musicGain) return;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.5);
    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);
    osc.start(time);
    osc.stop(time + 0.5);
  }

  private playSnare(time: number) {
    if (!this.audioCtx || !this.musicGain) return;
    const noiseSrc = this.audioCtx.createBufferSource();
    noiseSrc.buffer = this.createNoiseBuffer();
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1500;
    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    noiseSrc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noiseSrc.start(time);
    noiseSrc.stop(time + 0.2);
  }

  private playHiHat(time: number) {
    if (!this.audioCtx || !this.musicGain) return;
    const noiseSrc = this.audioCtx.createBufferSource();
    noiseSrc.buffer = this.createNoiseBuffer();
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0.15, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    noiseSrc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noiseSrc.start(time);
    noiseSrc.stop(time + 0.05);
  }

  private playChord(time: number, chord: 'Cmaj9' | 'Fmaj9') {
    if (!this.audioCtx || !this.musicGain) return;
    const freqs = chord === 'Cmaj9' ? [261.63, 329.63, 392.00, 493.88] : [174.61, 220.00, 261.63, 329.63];
    freqs.forEach((f) => {
      const osc = this.audioCtx!.createOscillator();
      const gain = this.audioCtx!.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.detune.value = Math.random() * 10 - 5;
      const filter = this.audioCtx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, time);
      filter.frequency.linearRampToValueAtTime(600, time + 2);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain!);
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.05, time + 1);
      gain.gain.linearRampToValueAtTime(0, time + 4);
      osc.start(time);
      osc.stop(time + 4);
    });
  }

  private createNoiseBuffer(): AudioBuffer {
    const bufferSize = this.audioCtx!.sampleRate;
    const buffer = this.audioCtx!.createBuffer(1, bufferSize, this.audioCtx!.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // ==========================================
  // SFX SYSTEM
  // ==========================================

  playTapSound() {
    if (!this.soundEnabled() || !this.audioCtx || !this.masterGain) return;
    this.resume();
    const t = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.1);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playKeystrokeSound() {
    if (!this.soundEnabled() || !this.audioCtx || !this.masterGain) return;
    this.resume();
    const t = this.audioCtx.currentTime;
    const noiseSrc = this.audioCtx.createBufferSource();
    noiseSrc.buffer = this.createNoiseBuffer();
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2000;
    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    noiseSrc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noiseSrc.start(t);
    noiseSrc.stop(t + 0.05);
    const osc = this.audioCtx.createOscillator();
    const gain2 = this.audioCtx.createGain();
    osc.connect(gain2);
    gain2.connect(this.masterGain);
    osc.frequency.setValueAtTime(200, t);
    gain2.gain.setValueAtTime(0.1, t);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  playSendSound() {
    if (!this.soundEnabled() || !this.audioCtx || !this.masterGain) return;
    this.resume();
    const t = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.15);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playReceiveSound() {
    if (!this.soundEnabled() || !this.audioCtx || !this.masterGain) return;
    this.resume();
    const t = this.audioCtx.currentTime;
    const playTone = (freq: number, startTime: number, vol: number) => {
      const osc = this.audioCtx!.createOscillator();
      const gain = this.audioCtx!.createGain();
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.0);
      osc.start(startTime);
      osc.stop(startTime + 1.0);
    };
    playTone(523.25, t, 0.2);
    playTone(659.25, t + 0.1, 0.2);
  }
}
