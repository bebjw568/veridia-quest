export type MusicTrack =
  | 'intro'
  | 'title'
  | 'overworld'
  | 'village'
  | 'shop'
  | 'dungeon_roots'
  | 'dungeon_tides'
  | 'dungeon_ember'
  | 'dungeon_citadel'
  | 'boss'
  | 'final_boss'
  | 'none';

export type SfxId =
  | 'swordSlash'
  | 'swordBeam'
  | 'spinCharge'
  | 'spinRelease'
  | 'bushCut'
  | 'potBreak'
  | 'shieldBlock'
  | 'enemyHit'
  | 'enemyDie'
  | 'playerHurt'
  | 'rupeePickup'
  | 'heartPickup'
  | 'keyPickup'
  | 'chestOpen'
  | 'itemFanfare'
  | 'crestFanfare'
  | 'secretChime'
  | 'boomerangThrow'
  | 'hookshotFire'
  | 'hookshotLatch'
  | 'bombPlace'
  | 'bombExplode'
  | 'bowShoot'
  | 'fireRodCast'
  | 'lanternIgnite'
  | 'pegasusDash'
  | 'blockPush'
  | 'doorOpen'
  | 'dialogueBlip'
  | 'healSpring'
  | 'bossRoar'
  | 'titleSwordDrop'
  | 'lightningCrash'
  | 'victoryFanfare';

const NOTE_FREQ: Record<string, number> = {
  R: 0,
  A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, D6: 1174.66,
};

interface TrackDef {
  stepSec: number;
  leadWave: OscillatorType;
  leadGain: number;
  harmWave: OscillatorType;
  harmGain: number;
  bassGain: number;
  percMode?: 'march' | 'pulse' | 'soft' | 'none';
  lead: string[];
  harm: string[];
  bass: string[];
}

const TRACKS: Record<Exclude<MusicTrack, 'none'>, TrackDef> = {
  intro: {
    stepSec: 0.24,
    leadWave: 'triangle', leadGain: 0.1,
    harmWave: 'sine', harmGain: 0.055,
    bassGain: 0.09, percMode: 'soft',
    lead: ['D4', 'R', 'A4', 'R', 'G4', 'F4', 'E4', 'R', 'D4', 'E4', 'F4', 'A4', 'G4', 'R', 'R', 'R', 'Bb4', 'R', 'A4', 'G4', 'F4', 'R', 'E4', 'D4', 'E4', 'R', 'A4', 'R', 'D5', 'R', 'R', 'R'],
    harm: ['F3', 'R', 'C4', 'R', 'Bb3', 'A3', 'G3', 'R', 'F3', 'R', 'A3', 'C4', 'Bb3', 'R', 'R', 'R', 'D4', 'R', 'C4', 'Bb3', 'A3', 'R', 'G3', 'F3', 'A3', 'R', 'Cs4', 'R', 'F4', 'R', 'R', 'R'],
    bass: ['D3', 'R', 'D3', 'R', 'Bb2', 'R', 'C3', 'R', 'D3', 'R', 'F3', 'R', 'C3', 'R', 'G3', 'R', 'Bb2', 'R', 'F3', 'R', 'A2', 'R', 'D3', 'R', 'A2', 'R', 'E3', 'R', 'D3', 'R', 'A2', 'R'],
  },
  title: {
    stepSec: 0.19,
    leadWave: 'square', leadGain: 0.052,
    harmWave: 'triangle', harmGain: 0.06,
    bassGain: 0.085, percMode: 'soft',
    lead: ['G4', 'B4', 'D5', 'G5', 'Fs5', 'E5', 'D5', 'R', 'C5', 'E5', 'G5', 'Fs5', 'E5', 'D5', 'B4', 'R', 'A4', 'C5', 'E5', 'D5', 'C5', 'B4', 'A4', 'R', 'D5', 'R', 'Fs5', 'R', 'G5', 'R', 'R', 'R'],
    harm: ['B3', 'D4', 'G4', 'B4', 'A4', 'G4', 'Fs4', 'R', 'E4', 'G4', 'C5', 'B4', 'A4', 'G4', 'D4', 'R', 'C4', 'E4', 'A4', 'G4', 'Fs4', 'E4', 'D4', 'R', 'Fs4', 'R', 'A4', 'R', 'B4', 'R', 'R', 'R'],
    bass: ['G3', 'R', 'D3', 'R', 'G3', 'R', 'D3', 'R', 'C3', 'R', 'G3', 'R', 'G3', 'R', 'D3', 'R', 'A3', 'R', 'E3', 'R', 'D3', 'R', 'A3', 'R', 'D3', 'R', 'A3', 'R', 'G3', 'R', 'D3', 'R'],
  },
  overworld: {
    stepSec: 0.145,
    leadWave: 'square', leadGain: 0.055,
    harmWave: 'triangle', harmGain: 0.052,
    bassGain: 0.09, percMode: 'march',
    lead: [
      'G4', 'R', 'D4', 'G4', 'G4', 'A4', 'B4', 'C5', 'D5', 'R', 'D5', 'D5', 'Eb5', 'F5', 'G5', 'R',
      'G5', 'R', 'F5', 'Eb5', 'D5', 'R', 'C5', 'Bb4', 'C5', 'D5', 'C5', 'Bb4', 'A4', 'R', 'R', 'R',
      'G4', 'R', 'B4', 'D5', 'E5', 'R', 'D5', 'C5', 'B4', 'R', 'A4', 'G4', 'A4', 'R', 'D5', 'R',
      'C5', 'B4', 'A4', 'G4', 'Fs4', 'G4', 'A4', 'D4', 'G4', 'R', 'D4', 'G4', 'G4', 'R', 'R', 'R',
    ],
    harm: [
      'B3', 'R', 'B3', 'D4', 'B3', 'C4', 'D4', 'E4', 'G4', 'R', 'G4', 'F4', 'G4', 'A4', 'Bb4', 'R',
      'Bb4', 'R', 'A4', 'G4', 'F4', 'R', 'Eb4', 'D4', 'Eb4', 'F4', 'Eb4', 'D4', 'C4', 'R', 'R', 'R',
      'B3', 'R', 'D4', 'G4', 'G4', 'R', 'F4', 'E4', 'D4', 'R', 'C4', 'B3', 'D4', 'R', 'Fs4', 'R',
      'E4', 'D4', 'C4', 'B3', 'A3', 'B3', 'C4', 'Fs3', 'B3', 'R', 'B3', 'D4', 'B3', 'R', 'R', 'R',
    ],
    bass: [
      'G3', 'R', 'D3', 'R', 'G3', 'R', 'D3', 'R', 'G3', 'R', 'Bb3', 'R', 'G3', 'R', 'D3', 'R',
      'Eb3', 'R', 'Bb3', 'R', 'F3', 'R', 'C3', 'R', 'C3', 'R', 'G3', 'R', 'D3', 'R', 'A3', 'R',
      'G3', 'R', 'D3', 'R', 'C3', 'R', 'G3', 'R', 'G3', 'R', 'D3', 'R', 'D3', 'R', 'A3', 'R',
      'C3', 'R', 'G3', 'R', 'D3', 'R', 'A3', 'R', 'G3', 'R', 'D3', 'R', 'G3', 'R', 'R', 'R',
    ],
  },
  village: {
    stepSec: 0.2,
    leadWave: 'triangle', leadGain: 0.095,
    harmWave: 'sine', harmGain: 0.045,
    bassGain: 0.075, percMode: 'none',
    lead: ['C5', 'R', 'G4', 'E4', 'F4', 'G4', 'A4', 'R', 'G4', 'F4', 'E4', 'D4', 'E4', 'R', 'R', 'R', 'D5', 'R', 'B4', 'G4', 'A4', 'B4', 'C5', 'R', 'B4', 'A4', 'G4', 'Fs4', 'G4', 'R', 'R', 'R'],
    harm: ['E4', 'R', 'E4', 'C4', 'D4', 'E4', 'F4', 'R', 'E4', 'D4', 'C4', 'B3', 'C4', 'R', 'R', 'R', 'G4', 'R', 'G4', 'D4', 'F4', 'G4', 'A4', 'R', 'G4', 'F4', 'E4', 'D4', 'E4', 'R', 'R', 'R'],
    bass: ['C3', 'R', 'G3', 'R', 'F3', 'R', 'C3', 'R', 'G3', 'R', 'D3', 'R', 'C3', 'R', 'G3', 'R', 'G3', 'R', 'D3', 'R', 'F3', 'R', 'C3', 'R', 'G3', 'R', 'D3', 'R', 'C3', 'R', 'G3', 'R'],
  },
  shop: {
    stepSec: 0.2,
    leadWave: 'triangle', leadGain: 0.1,
    harmWave: 'square', harmGain: 0.025,
    bassGain: 0.08, percMode: 'soft',
    lead: ['C5', 'E5', 'G5', 'E5', 'F5', 'A5', 'G5', 'R', 'E5', 'G5', 'F5', 'D5', 'C5', 'R', 'R', 'R', 'D5', 'F5', 'A5', 'F5', 'G5', 'E5', 'C5', 'R', 'D5', 'E5', 'F5', 'D5', 'E5', 'R', 'G4', 'R'],
    harm: ['E4', 'G4', 'C5', 'G4', 'A4', 'C5', 'B4', 'R', 'G4', 'B4', 'A4', 'F4', 'E4', 'R', 'R', 'R', 'F4', 'A4', 'C5', 'A4', 'B4', 'G4', 'E4', 'R', 'F4', 'G4', 'A4', 'F4', 'G4', 'R', 'D4', 'R'],
    bass: ['C3', 'R', 'G3', 'R', 'F3', 'R', 'C3', 'R', 'G3', 'R', 'D3', 'R', 'C3', 'R', 'G3', 'R', 'D3', 'R', 'A3', 'R', 'C3', 'R', 'G3', 'R', 'G3', 'R', 'B3', 'R', 'C3', 'R', 'G3', 'R'],
  },
  dungeon_roots: {
    stepSec: 0.21,
    leadWave: 'triangle', leadGain: 0.095,
    harmWave: 'sine', harmGain: 0.04,
    bassGain: 0.095, percMode: 'soft',
    lead: ['D4', 'R', 'F4', 'E4', 'D4', 'R', 'A3', 'R', 'Bb3', 'R', 'A3', 'G3', 'A3', 'R', 'R', 'R', 'D4', 'R', 'G4', 'F4', 'E4', 'R', 'C4', 'R', 'D4', 'R', 'E4', 'C4', 'D4', 'R', 'R', 'R'],
    harm: ['F3', 'R', 'A3', 'G3', 'F3', 'R', 'E3', 'R', 'G3', 'R', 'F3', 'E3', 'E3', 'R', 'R', 'R', 'F3', 'R', 'Bb3', 'A3', 'G3', 'R', 'E3', 'R', 'F3', 'R', 'G3', 'E3', 'F3', 'R', 'R', 'R'],
    bass: ['D3', 'R', 'D3', 'R', 'A3', 'R', 'D3', 'R', 'Bb2', 'R', 'F3', 'R', 'A2', 'R', 'E3', 'R', 'D3', 'R', 'D3', 'R', 'C3', 'R', 'G3', 'R', 'Bb2', 'R', 'A2', 'R', 'D3', 'R', 'A2', 'R'],
  },
  dungeon_tides: {
    stepSec: 0.22,
    leadWave: 'sine', leadGain: 0.11,
    harmWave: 'triangle', harmGain: 0.055,
    bassGain: 0.085, percMode: 'none',
    lead: ['C5', 'G4', 'Eb5', 'G4', 'D5', 'G4', 'C5', 'R', 'Ab4', 'Eb4', 'C5', 'Eb4', 'Bb4', 'F4', 'G4', 'R', 'Eb5', 'Bb4', 'G5', 'Bb4', 'F5', 'C5', 'Eb5', 'R', 'D5', 'C5', 'Bb4', 'G4', 'C5', 'R', 'R', 'R'],
    harm: ['Eb4', 'R', 'G4', 'R', 'F4', 'R', 'Eb4', 'R', 'C4', 'R', 'Eb4', 'R', 'D4', 'R', 'D4', 'R', 'G4', 'R', 'Bb4', 'R', 'A4', 'R', 'G4', 'R', 'F4', 'R', 'D4', 'R', 'Eb4', 'R', 'R', 'R'],
    bass: ['C3', 'R', 'G3', 'R', 'C3', 'R', 'G3', 'R', 'Ab3', 'R', 'Eb3', 'R', 'Bb3', 'R', 'G3', 'R', 'Eb3', 'R', 'Bb3', 'R', 'F3', 'R', 'C3', 'R', 'G3', 'R', 'D3', 'R', 'C3', 'R', 'G3', 'R'],
  },
  dungeon_ember: {
    stepSec: 0.175,
    leadWave: 'sawtooth', leadGain: 0.042,
    harmWave: 'square', harmGain: 0.032,
    bassGain: 0.1, percMode: 'pulse',
    lead: ['E4', 'R', 'F4', 'E4', 'D4', 'R', 'A3', 'B3', 'C4', 'R', 'E4', 'F4', 'E4', 'R', 'R', 'R', 'A4', 'R', 'Bb4', 'A4', 'G4', 'F4', 'E4', 'R', 'F4', 'E4', 'D4', 'Cs4', 'D4', 'R', 'E4', 'R'],
    harm: ['B3', 'R', 'C4', 'B3', 'A3', 'R', 'E3', 'Gs3', 'A3', 'R', 'C4', 'D4', 'B3', 'R', 'R', 'R', 'C4', 'R', 'D4', 'C4', 'Bb3', 'A3', 'G3', 'R', 'A3', 'G3', 'F3', 'E3', 'F3', 'R', 'G3', 'R'],
    bass: ['E3', 'E3', 'R', 'E3', 'A2', 'R', 'A2', 'R', 'C3', 'R', 'C3', 'R', 'E3', 'R', 'B2', 'R', 'A2', 'A2', 'R', 'A2', 'D3', 'R', 'C3', 'R', 'Bb2', 'R', 'A2', 'R', 'D3', 'R', 'E3', 'R'],
  },
  dungeon_citadel: {
    stepSec: 0.185,
    leadWave: 'square', leadGain: 0.045,
    harmWave: 'triangle', harmGain: 0.06,
    bassGain: 0.095, percMode: 'march',
    lead: ['A4', 'R', 'E4', 'A4', 'C5', 'B4', 'A4', 'R', 'G4', 'R', 'F4', 'E4', 'F4', 'R', 'E4', 'R', 'A4', 'C5', 'E5', 'D5', 'C5', 'B4', 'A4', 'R', 'B4', 'C5', 'D5', 'E5', 'E5', 'R', 'R', 'R'],
    harm: ['C4', 'R', 'C4', 'E4', 'E4', 'D4', 'C4', 'R', 'B3', 'R', 'A3', 'Gs3', 'A3', 'R', 'Gs3', 'R', 'E4', 'E4', 'A4', 'F4', 'E4', 'D4', 'C4', 'R', 'D4', 'E4', 'F4', 'Gs4', 'B4', 'R', 'R', 'R'],
    bass: ['A2', 'R', 'E3', 'R', 'A2', 'R', 'E3', 'R', 'G3', 'R', 'D3', 'R', 'F3', 'R', 'E3', 'R', 'A2', 'R', 'E3', 'R', 'F3', 'R', 'D3', 'R', 'E3', 'R', 'B2', 'R', 'E3', 'R', 'E3', 'R'],
  },
  boss: {
    stepSec: 0.125,
    leadWave: 'sawtooth', leadGain: 0.052,
    harmWave: 'square', harmGain: 0.032,
    bassGain: 0.095, percMode: 'pulse',
    lead: ['E4', 'E4', 'G4', 'E4', 'A4', 'E4', 'Bb4', 'A4', 'G4', 'Fs4', 'E4', 'R', 'B3', 'E4', 'G4', 'R', 'E4', 'E4', 'A4', 'G4', 'Fs4', 'G4', 'A4', 'B4', 'C5', 'B4', 'A4', 'G4', 'Fs4', 'E4', 'B3', 'R'],
    harm: ['B3', 'B3', 'E4', 'B3', 'E4', 'B3', 'F4', 'E4', 'D4', 'C4', 'B3', 'R', 'G3', 'B3', 'E4', 'R', 'B3', 'B3', 'E4', 'D4', 'C4', 'D4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4', 'C4', 'B3', 'G3', 'R'],
    bass: ['E3', 'E3', 'R', 'E3', 'E3', 'R', 'E3', 'G3', 'E3', 'E3', 'R', 'E3', 'D3', 'R', 'B2', 'R', 'C3', 'C3', 'R', 'C3', 'D3', 'D3', 'R', 'D3', 'E3', 'E3', 'R', 'E3', 'B2', 'A2', 'G2', 'Fs3'],
  },
  final_boss: {
    stepSec: 0.115,
    leadWave: 'sawtooth', leadGain: 0.055,
    harmWave: 'square', harmGain: 0.04,
    bassGain: 0.105, percMode: 'pulse',
    lead: ['D5', 'D5', 'F5', 'E5', 'D5', 'C5', 'Bb4', 'C5', 'D5', 'A4', 'F5', 'E5', 'D5', 'R', 'Cs5', 'R', 'D5', 'E5', 'F5', 'G5', 'A5', 'G5', 'F5', 'E5', 'F5', 'D5', 'Bb4', 'A4', 'G4', 'A4', 'D5', 'R'],
    harm: ['F4', 'F4', 'A4', 'G4', 'F4', 'E4', 'D4', 'E4', 'F4', 'D4', 'A4', 'G4', 'F4', 'R', 'E4', 'R', 'F4', 'G4', 'A4', 'Bb4', 'C5', 'Bb4', 'A4', 'G4', 'A4', 'F4', 'D4', 'Cs4', 'Bb3', 'Cs4', 'F4', 'R'],
    bass: ['D3', 'D3', 'R', 'D3', 'D3', 'R', 'Bb2', 'C3', 'D3', 'D3', 'R', 'D3', 'A2', 'R', 'A2', 'R', 'Bb2', 'Bb2', 'R', 'Bb2', 'C3', 'C3', 'R', 'C3', 'D3', 'R', 'Bb2', 'R', 'A2', 'R', 'D3', 'R'],
  },
};

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.45;
  private currentTrack: MusicTrack = 'none';
  private stepIndex = 0;
  private musicTimer: number | null = null;
  private suspendedByVisibility = false;

  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.suspendedByVisibility = true;
        this.stopMusicTimer();
      } else if (this.suspendedByVisibility) {
        this.suspendedByVisibility = false;
        if (this.currentTrack !== 'none' && !this.muted) {
          this.startMusicTimer();
        }
      }
    });
  }

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Subtle SNES SPC700-style slapback reverb echo bus
      this.delayNode = this.ctx.createDelay(0.5);
      this.delayNode.delayTime.value = 0.16;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.18;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.14;
      this.delayNode.connect(fb);
      fb.connect(this.delayNode);
      this.delayNode.connect(wet);
      wet.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.currentTrack !== 'none' && this.musicTimer === null && !this.muted) {
      this.startMusicTimer();
    }
  }

  private createNoiseBuffer(): AudioBuffer {
    const len = this.ctx!.sampleRate * 0.6;
    const buf = this.ctx!.createBuffer(1, len, this.ctx!.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  isMuted(): boolean { return this.muted; }
  getVolume(): number { return this.volume; }

  setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
    if (this.muted) this.stopMusicTimer();
    else if (this.currentTrack !== 'none' && this.ctx) this.startMusicTimer();
    return this.muted;
  }

  playMusic(track: MusicTrack): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopMusicTimer();
    if (track !== 'none' && !this.muted && this.ctx && !document.hidden) {
      this.startMusicTimer();
    }
  }

  private stopMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startMusicTimer(): void {
    this.stopMusicTimer();
    if (this.currentTrack === 'none') return;
    const def = TRACKS[this.currentTrack];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.stepIndex;
      const lFreq = NOTE_FREQ[def.lead[idx % def.lead.length]] ?? 0;
      const hFreq = NOTE_FREQ[def.harm[idx % def.harm.length]] ?? 0;
      const bFreq = NOTE_FREQ[def.bass[idx % def.bass.length]] ?? 0;

      if (lFreq > 0) this.tone(lFreq, def.leadWave, def.stepSec * 0.88, def.leadGain, now, undefined, true);
      if (hFreq > 0) this.tone(hFreq, def.harmWave, def.stepSec * 0.84, def.harmGain, now, undefined, true);
      if (bFreq > 0) this.tone(bFreq, 'triangle', def.stepSec * 0.9, def.bassGain, now);

      if (def.percMode === 'pulse' && idx % 2 === 1) {
        this.noiseBurst(0.032, 0.025, 2200, now);
      } else if (def.percMode === 'march' && idx % 4 === 2) {
        this.noiseBurst(0.028, 0.018, 1800, now);
      } else if (def.percMode === 'soft' && idx % 4 === 0) {
        this.noiseBurst(0.022, 0.012, 1200, now);
      }

      this.stepIndex++;
    }, Math.round(def.stepSec * 1000));
  }

  private tone(
    freq: number,
    type: OscillatorType,
    duration: number,
    gainVal: number,
    startTime?: number,
    endFreq?: number,
    useEcho = false,
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    }
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    if (useEcho && this.delayNode) g.connect(this.delayNode);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  private noiseBurst(duration: number, gainVal: number, filterFreq: number, startTime?: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = startTime ?? this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  sfx(id: SfxId): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;

    switch (id) {
      case 'swordSlash':
        this.noiseBurst(0.09, 0.16, 2600, t);
        this.tone(620, 'triangle', 0.07, 0.09, t, 220);
        break;
      case 'swordBeam':
        this.tone(1046, 'square', 0.14, 0.09, t, 520, true);
        this.tone(1318, 'triangle', 0.18, 0.08, t, 880, true);
        break;
      case 'spinCharge':
        this.tone(440, 'square', 0.12, 0.07, t, 880);
        break;
      case 'spinRelease':
        this.noiseBurst(0.18, 0.2, 3400, t);
        this.tone(520, 'square', 0.22, 0.09, t, 1040, true);
        break;
      case 'bushCut':
        this.noiseBurst(0.11, 0.14, 1500, t);
        break;
      case 'potBreak':
        this.noiseBurst(0.14, 0.2, 2200, t);
        this.tone(360, 'triangle', 0.08, 0.12, t, 120);
        break;
      case 'shieldBlock':
        this.tone(1100, 'square', 0.06, 0.11, t, 800);
        this.tone(1600, 'triangle', 0.09, 0.08, t + 0.02, 1200);
        break;
      case 'enemyHit':
        this.tone(240, 'sawtooth', 0.09, 0.12, t, 90);
        break;
      case 'enemyDie':
        this.noiseBurst(0.18, 0.18, 1100, t);
        this.tone(320, 'square', 0.16, 0.1, t, 75);
        break;
      case 'playerHurt':
        this.tone(200, 'sawtooth', 0.14, 0.16, t, 70);
        this.tone(150, 'square', 0.16, 0.1, t + 0.05, 60);
        break;
      case 'rupeePickup':
        this.tone(987, 'square', 0.06, 0.09, t);
        this.tone(1318, 'square', 0.14, 0.1, t + 0.055);
        break;
      case 'heartPickup':
        this.tone(587, 'triangle', 0.07, 0.14, t);
        this.tone(880, 'triangle', 0.14, 0.14, t + 0.06);
        break;
      case 'keyPickup':
        this.tone(784, 'square', 0.08, 0.1, t);
        this.tone(1046, 'square', 0.08, 0.1, t + 0.07);
        this.tone(1568, 'square', 0.18, 0.11, t + 0.14, undefined, true);
        break;
      case 'chestOpen':
        [392, 494, 587, 784].forEach((f, i) => this.tone(f, 'square', i === 3 ? 0.28 : 0.12, 0.11, t + i * 0.11, undefined, true));
        break;
      case 'itemFanfare':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 'square', i === 3 ? 0.45 : 0.12, 0.12, t + i * 0.1, undefined, true));
        break;
      case 'crestFanfare':
        [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 'square', i === 5 ? 0.65 : 0.14, 0.12, t + i * 0.11, undefined, true));
        break;
      case 'secretChime':
        [392, 370, 311, 220, 207, 330, 415, 523].forEach((f, i) => this.tone(f, 'triangle', 0.14, 0.14, t + i * 0.09, undefined, true));
        break;
      case 'boomerangThrow':
        this.tone(660, 'sine', 0.08, 0.1, t, 880);
        break;
      case 'hookshotFire':
        this.noiseBurst(0.12, 0.14, 3400, t);
        this.tone(920, 'square', 0.09, 0.08, t, 460);
        break;
      case 'hookshotLatch':
        this.tone(1320, 'square', 0.06, 0.11, t, 1560);
        this.noiseBurst(0.05, 0.1, 2800, t);
        break;
      case 'bombPlace':
        this.tone(180, 'triangle', 0.1, 0.14, t, 110);
        break;
      case 'bombExplode':
        this.noiseBurst(0.45, 0.3, 620, t);
        this.tone(110, 'sawtooth', 0.35, 0.2, t, 36);
        break;
      case 'bowShoot':
        this.tone(720, 'triangle', 0.09, 0.12, t, 280);
        this.noiseBurst(0.05, 0.08, 3000, t);
        break;
      case 'fireRodCast':
        this.noiseBurst(0.2, 0.18, 1200, t);
        this.tone(420, 'sawtooth', 0.22, 0.12, t, 180, true);
        break;
      case 'lanternIgnite':
        this.noiseBurst(0.15, 0.15, 1600, t);
        this.tone(360, 'triangle', 0.16, 0.1, t, 640);
        break;
      case 'pegasusDash':
        this.noiseBurst(0.16, 0.16, 1800, t);
        this.tone(240, 'triangle', 0.14, 0.12, t, 540);
        break;
      case 'blockPush':
        this.noiseBurst(0.2, 0.14, 480, t);
        this.tone(95, 'triangle', 0.2, 0.1, t, 82);
        break;
      case 'doorOpen':
        this.noiseBurst(0.25, 0.18, 900, t);
        this.tone(220, 'square', 0.12, 0.08, t, 440);
        break;
      case 'dialogueBlip':
        this.tone(540 + Math.random() * 80, 'square', 0.03, 0.045, t);
        break;
      case 'healSpring':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 'triangle', 0.16, 0.11, t + i * 0.08, undefined, true));
        break;
      case 'bossRoar':
        this.tone(160, 'sawtooth', 0.45, 0.18, t, 60);
        this.noiseBurst(0.4, 0.2, 500, t);
        break;
      case 'titleSwordDrop':
        this.tone(1568, 'square', 0.12, 0.13, t, 987, true);
        this.tone(2093, 'triangle', 0.35, 0.11, t + 0.02, 1318, true);
        this.noiseBurst(0.14, 0.18, 3200, t);
        break;
      case 'lightningCrash':
        this.noiseBurst(0.55, 0.28, 850, t);
        this.tone(90, 'sawtooth', 0.4, 0.15, t, 35);
        break;
      case 'victoryFanfare':
        [523, 523, 523, 659, 784, 659, 1046].forEach((f, i) => {
          const delay = [0, 0.14, 0.28, 0.42, 0.6, 0.78, 0.94][i];
          this.tone(f, 'square', i === 6 ? 0.65 : 0.13, 0.12, t + delay, undefined, true);
        });
        break;
    }
  }
}
