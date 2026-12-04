import { FarmAnimalSpeciesId, GameSettings, PetSpeciesId } from '../types/game';

export type FootstepSurface = 'grass' | 'wood' | 'stone' | 'water';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private weatherGain: GainNode | null = null;
  private ambientStarted = false;
  private windNode: AudioNode | null = null;
  private rainNode: AudioNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private shortNoiseBuf: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private settings: GameSettings | null = null;
  private worldTimeHour = 9.0;

  public unlock(settings?: GameSettings): void {
    if (settings) this.settings = settings;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.weatherGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.weatherGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applySettings(this.settings);
      this.startAmbience();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public applySettings(settings: GameSettings | null): void {
    if (!settings) return;
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain || !this.weatherGain) return;
    const now = this.ctx.currentTime;
    const master = settings.muted ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, now, 0.05);
    this.weatherGain.gain.setTargetAtTime(settings.weatherVolume ?? 0.7, now, 0.05);
  }

  private startAmbience(): void {
    if (this.ambientStarted || !this.ctx || !this.musicGain || !this.weatherGain) return;
    this.ambientStarted = true;

    // Gentle filtered wind & rain buffers
    const bufLen = this.ctx.sampleRate * 2;
    const windBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const windData = windBuf.getChannelData(0);
    const rainBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const rainData = rainBuf.getChannelData(0);
    const shortLen = Math.floor(this.ctx.sampleRate * 0.25);
    this.shortNoiseBuf = this.ctx.createBuffer(1, shortLen, this.ctx.sampleRate);
    const shortData = this.shortNoiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      windData[i] = last * 2.4;
      rainData[i] = white * 0.5;
      if (i < shortLen) shortData[i] = white;
    }

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = windBuf;
    windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 420;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.07;
    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.weatherGain);
    windSrc.start();
    this.windNode = windSrc;

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;
    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 1450;
    this.rainFilter.Q.value = 0.6;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0001;
    rainSrc.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.weatherGain);
    rainSrc.start();
    this.rainNode = rainSrc;

    // Soft atmospheric exploration chord progression
    const scale = [220, 261.63, 329.63, 392, 440, 523.25];
    let step = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (this.settings?.muted || (this.settings?.musicVolume ?? 1) < 0.02) return;
      const now = this.ctx.currentTime;
      const freq = scale[(step * 2 + Math.floor(Math.random() * 2)) % scale.length];
      step += 1;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.035, now + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 3.3);

      // Time-of-day ambience: morning birds (05:30-10:00) vs night crickets (20:00-05:30)
      const isNight = this.worldTimeHour >= 20 || this.worldTimeHour < 5.5;
      const isMorning = this.worldTimeHour >= 5.5 && this.worldTimeHour < 10.5;
      if (isNight && Math.random() < 0.55) {
        const c = this.ctx.createOscillator();
        const cg = this.ctx.createGain();
        const t = now + 0.3 + Math.random() * 1.4;
        c.type = 'sine';
        c.frequency.setValueAtTime(3400 + Math.random() * 400, t);
        cg.gain.setValueAtTime(0.0001, t);
        cg.gain.exponentialRampToValueAtTime(0.012, t + 0.03);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        cg.gain.exponentialRampToValueAtTime(0.011, t + 0.14);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);
        c.connect(cg);
        cg.connect(this.musicGain);
        c.start(t);
        c.stop(t + 0.23);
      } else if ((isMorning || Math.random() < 0.35) && Math.random() < 0.65) {
        const b = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        const t = now + 0.4 + Math.random() * 1.2;
        b.type = 'triangle';
        b.frequency.setValueAtTime(1600 + Math.random() * 600, t);
        b.frequency.exponentialRampToValueAtTime(2200 + Math.random() * 500, t + 0.08);
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.exponentialRampToValueAtTime(isMorning ? 0.028 : 0.018, t + 0.02);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        b.connect(bg);
        bg.connect(this.musicGain);
        b.start(t);
        b.stop(t + 0.16);
      }
    }, 3400);
  }

  public setTimeOfDay(hour: number): void {
    this.worldTimeHour = hour;
  }

  public setWeatherFactor(isRaining: boolean): void {
    this.setWeatherAudio(isRaining ? 0.65 : 0, isRaining ? 0.45 : 0.18, false);
  }

  public setWeatherAudio(rainIntensity: number, windStrength: number, isInside: boolean): void {
    if (!this.ctx || !this.windGain || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const muffle = isInside ? 0.35 : 1.0;
    const targetWind = (0.04 + windStrength * 0.22) * muffle;
    const targetRain = (rainIntensity > 0.05 ? 0.03 + rainIntensity * 0.19 : 0.0001) * muffle;
    this.windGain.gain.setTargetAtTime(targetWind, now, 0.35);
    this.rainGain.gain.setTargetAtTime(targetRain, now, 0.35);
    if (this.rainFilter) {
      this.rainFilter.frequency.setTargetAtTime(isInside ? 520 : 1450, now, 0.35);
    }
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(isInside ? 260 : 420 + windStrength * 260, now, 0.35);
    }
  }

  public playThunder(): void {
    if (!this.ctx || !this.weatherGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Deep rumble + crisp crack
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 1.6);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.24, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.9);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, now);
    lp.frequency.exponentialRampToValueAtTime(110, now + 1.6);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.weatherGain);
    osc.start(now);
    osc.stop(now + 2.0);
  }

  public playUiClick(): void {
    this.tone(540, 680, 0.055, 'sine', 0.08);
  }

  private noiseBurst(freq: number, q: number, dur: number, vol: number, type: BiquadFilterType = 'bandpass'): void {
    if (!this.ctx || !this.sfxGain || !this.shortNoiseBuf || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.shortNoiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  public playFootstep(isSprint: boolean, surface: FootstepSurface = 'grass'): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    if (surface === 'water') {
      this.noiseBurst(1100 * pitchJitter, 0.9, isSprint ? 0.13 : 0.09, isSprint ? 0.09 : 0.06, 'bandpass');
      this.tone(320 * pitchJitter, 190, 0.08, 'sine', isSprint ? 0.06 : 0.04);
      return;
    }

    if (surface === 'wood') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((isSprint ? 175 : 145) * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.065);
      g.gain.setValueAtTime(isSprint ? 0.095 : 0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.085);
      return;
    }

    if (surface === 'stone') {
      this.noiseBurst(2200 * pitchJitter, 1.4, 0.04, isSprint ? 0.055 : 0.035, 'highpass');
      this.tone((isSprint ? 210 : 175) * pitchJitter, 82, 0.055, 'triangle', isSprint ? 0.075 : 0.05);
      return;
    }

    // Grass / earth step: soft thud + subtle blade rustle
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((isSprint ? 118 : 94) * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);
    g.gain.setValueAtTime(isSprint ? 0.082 : 0.048, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
    this.noiseBurst(1600 * pitchJitter, 0.8, 0.055, isSprint ? 0.032 : 0.018, 'bandpass');
  }

  public playLand(intensity = 1, surface: FootstepSurface = 'grass'): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const scale = Math.max(0.4, Math.min(1.5, intensity));
    if (surface === 'water') {
      this.playSplash(scale);
      return;
    }
    const baseF = surface === 'wood' ? 145 : surface === 'stone' ? 185 : 105;
    this.tone(baseF, 44, 0.12, 'triangle', 0.11 * scale);
    this.noiseBurst(surface === 'stone' ? 1800 : 950, 0.9, 0.08, 0.045 * scale, 'bandpass');
  }

  public playSplash(intensity = 1): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const scale = Math.max(0.4, Math.min(1.5, intensity));
    this.noiseBurst(1250, 0.75, 0.18, 0.1 * scale, 'bandpass');
    this.tone(440, 210, 0.12, 'sine', 0.05 * scale);
  }

  public playNodeBreak(kind: 'tree' | 'stone' | 'iron' | 'crystal' | 'bush'): void {
    if (kind === 'crystal') {
      this.tone(1046, 1568, 0.24, 'sine', 0.11);
    } else if (kind === 'tree' || kind === 'bush') {
      this.tone(150, 62, 0.2, 'triangle', 0.14);
      this.noiseBurst(1200, 0.9, 0.12, 0.06, 'bandpass');
    } else {
      this.tone(240, 78, 0.16, 'square', 0.09);
      this.noiseBurst(1900, 1.1, 0.1, 0.05, 'bandpass');
    }
  }

  public playJump(): void {
    this.tone(160, 320, 0.14, 'sine', 0.1);
  }

  public playSwing(isEnergy = false): void {
    if (isEnergy) {
      this.tone(480, 190, 0.18, 'sawtooth', 0.11);
    } else {
      this.tone(240, 110, 0.12, 'triangle', 0.12);
    }
  }

  public playBowRelease(isCrystal = false): void {
    this.tone(isCrystal ? 780 : 380, isCrystal ? 260 : 140, 0.15, 'triangle', 0.13);
  }

  public playBlaster(): void {
    this.tone(920, 180, 0.2, 'sawtooth', 0.12);
  }

  public playHit(kind: 'wood' | 'stone' | 'crystal' | 'flesh'): void {
    if (kind === 'crystal') {
      this.tone(980, 1320, 0.22, 'sine', 0.14);
    } else if (kind === 'stone') {
      this.tone(310, 120, 0.11, 'square', 0.1);
    } else if (kind === 'wood') {
      this.tone(190, 85, 0.11, 'triangle', 0.14);
    } else {
      this.tone(160, 70, 0.12, 'sawtooth', 0.12);
    }
  }

  public playCraftSuccess(): void {
    this.tone(440, 554, 0.12, 'sine', 0.12);
    setTimeout(() => this.tone(659, 880, 0.18, 'sine', 0.12), 110);
  }

  public playBuildPlace(): void {
    this.tone(140, 210, 0.14, 'triangle', 0.16);
  }

  public playDiscovery(): void {
    this.tone(392, 523, 0.18, 'sine', 0.11);
    setTimeout(() => this.tone(523, 784, 0.28, 'sine', 0.11), 150);
  }

  public playDoorOpen(isOpen: boolean): void {
    if (isOpen) {
      this.tone(180, 240, 0.06, 'triangle', 0.12);
      setTimeout(() => this.tone(140, 195, 0.22, 'sine', 0.07), 55);
    } else {
      this.tone(210, 130, 0.08, 'triangle', 0.11);
      setTimeout(() => this.tone(95, 60, 0.09, 'sine', 0.15), 90);
    }
  }

  public playSleepLullaby(): void {
    this.tone(392, 329.6, 0.35, 'sine', 0.08);
    setTimeout(() => this.tone(329.6, 261.6, 0.45, 'sine', 0.07), 280);
    setTimeout(() => this.tone(3400, 3550, 0.09, 'sine', 0.03), 520);
  }

  public playMorningWake(wakeHour: number): void {
    const isMorning = wakeHour >= 5 && wakeHour < 11.5;
    if (isMorning) {
      this.tone(1750, 2350, 0.11, 'triangle', 0.07);
      setTimeout(() => this.tone(2100, 2650, 0.1, 'triangle', 0.07), 160);
      setTimeout(() => this.tone(523.25, 659.25, 0.26, 'sine', 0.08), 320);
    } else {
      this.tone(440, 523.25, 0.24, 'sine', 0.08);
    }
  }

  public playHeartMoment(): void {
    this.tone(523.25, 659.25, 0.16, 'sine', 0.09);
    setTimeout(() => this.tone(659.25, 783.99, 0.24, 'sine', 0.09), 120);
  }

  public playFireIgnite(): void {
    this.noiseBurst(760, 0.7, 0.24, 0.16, 'bandpass');
    this.tone(240, 95, 0.22, 'sawtooth', 0.1);
  }

  public playExtinguishSteam(): void {
    this.noiseBurst(2600, 0.5, 0.36, 0.18, 'highpass');
    this.tone(620, 280, 0.18, 'sine', 0.09);
  }

  public playBeastRoar(): void {
    this.tone(140, 62, 0.38, 'sawtooth', 0.11);
    setTimeout(() => this.tone(110, 52, 0.28, 'triangle', 0.09), 100);
  }

  public playFishSplash(): void {
    this.noiseBurst(1350, 1.0, 0.14, 0.12, 'bandpass');
    this.tone(480, 640, 0.1, 'sine', 0.08);
  }

  public playPetSound(species: PetSpeciesId): void {
    switch (species) {
      case 'dog':
        this.tone(240, 390, 0.09, 'triangle', 0.11);
        setTimeout(() => this.tone(280, 200, 0.11, 'triangle', 0.1), 110);
        break;
      case 'cat':
        this.tone(580, 740, 0.18, 'sine', 0.08);
        setTimeout(() => this.tone(720, 480, 0.22, 'sine', 0.07), 140);
        break;
      case 'rabbit':
        this.tone(920, 1280, 0.07, 'sine', 0.06);
        break;
      case 'parrot':
        this.tone(1150, 1850, 0.12, 'triangle', 0.09);
        setTimeout(() => this.tone(1650, 1200, 0.13, 'triangle', 0.08), 120);
        break;
      case 'songbird':
        this.tone(1900, 2550, 0.09, 'sine', 0.08);
        setTimeout(() => this.tone(2300, 2900, 0.09, 'sine', 0.07), 100);
        break;
      case 'fox':
        this.tone(720, 1080, 0.11, 'triangle', 0.09);
        setTimeout(() => this.tone(960, 640, 0.12, 'triangle', 0.08), 110);
        break;
      case 'turtle':
        this.tone(210, 170, 0.12, 'sine', 0.06);
        break;
    }
  }

  public playFarmSound(species: FarmAnimalSpeciesId): void {
    switch (species) {
      case 'chicken':
        this.tone(640, 860, 0.07, 'triangle', 0.09);
        setTimeout(() => this.tone(740, 560, 0.08, 'triangle', 0.08), 85);
        break;
      case 'duck':
        this.tone(420, 310, 0.12, 'sawtooth', 0.07);
        setTimeout(() => this.tone(440, 320, 0.12, 'sawtooth', 0.06), 140);
        break;
      case 'cow':
        this.tone(135, 110, 0.42, 'sawtooth', 0.07);
        break;
      case 'goat':
        this.tone(360, 460, 0.16, 'sawtooth', 0.06);
        setTimeout(() => this.tone(440, 390, 0.14, 'sawtooth', 0.05), 110);
        break;
      case 'sheep':
        this.tone(290, 245, 0.28, 'triangle', 0.09);
        break;
      case 'pig':
        this.tone(190, 290, 0.11, 'sawtooth', 0.07);
        setTimeout(() => this.tone(210, 260, 0.1, 'sawtooth', 0.06), 130);
        break;
      case 'horse':
        this.tone(490, 740, 0.16, 'triangle', 0.09);
        setTimeout(() => this.tone(720, 340, 0.25, 'triangle', 0.08), 160);
        break;
      case 'alpaca':
        this.tone(310, 380, 0.22, 'sine', 0.08);
        break;
      case 'goose':
        this.tone(510, 390, 0.16, 'sawtooth', 0.08);
        setTimeout(() => this.tone(540, 420, 0.16, 'sawtooth', 0.07), 165);
        break;
    }
  }

  private tone(
    fStart: number,
    fEnd: number,
    dur: number,
    type: OscillatorType,
    vol: number,
  ): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public dispose(): void {
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (this.windNode && 'stop' in this.windNode) {
      try {
        (this.windNode as AudioBufferSourceNode).stop();
      } catch {
        // ignore
      }
    }
    if (this.rainNode && 'stop' in this.rainNode) {
      try {
        (this.rainNode as AudioBufferSourceNode).stop();
      } catch {
        // ignore
      }
    }
    this.ctx?.close().catch(() => {});
  }
}

export const soundEngine = new SoundEngine();
