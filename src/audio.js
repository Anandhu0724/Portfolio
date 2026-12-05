// Web Audio API + Web Speech API AudioManager (zero external files required).
// Handles Master/Music/SFX/Voice/Ambience buses, surface footsteps, ambience with stereo panning,
// 7 original zone chiptune themes, underwater low-pass filtering, NPC voice blips, and optional TTS.

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  R: 0
};

// Original chiptune themes per zone (melody + bass)
const THEMES = {
  village: {
    tempo: 122,
    wave: "triangle",
    melody: ["E4", "G4", "A4", "G4", "E5", "D5", "C5", "A4", "G4", "A4", "C5", "D5", "E5", "C5", "A4", "G4"],
    bass: ["C3", "C3", "G3", "G3", "A3", "A3", "F3", "F3", "C3", "C3", "F3", "F3", "G3", "G3", "C3", "G3"]
  },
  lab: {
    tempo: 132,
    wave: "square",
    melody: ["A4", "C5", "E5", "A5", "G5", "E5", "D5", "C5", "B4", "D5", "G5", "E5", "C5", "B4", "A4", "R"],
    bass: ["A3", "A3", "E3", "E3", "F3", "F3", "G3", "G3", "D3", "D3", "E3", "E3", "A3", "E3", "A3", "R"]
  },
  arena: {
    tempo: 140,
    wave: "square",
    melody: ["D4", "A4", "D5", "F5", "E5", "D5", "C5", "A4", "G4", "A4", "C5", "E5", "D5", "A4", "F4", "D4"],
    bass: ["D3", "D3", "A3", "A3", "C3", "C3", "G3", "G3", "D3", "D3", "F3", "G3", "A3", "A3", "D3", "R"]
  },
  ridge: {
    tempo: 118,
    wave: "sawtooth",
    melody: ["E4", "B4", "C5", "B4", "G4", "E4", "F4", "G4", "A4", "C5", "B4", "G4", "F4", "E4", "D4", "E4"],
    bass: ["E3", "E3", "C3", "C3", "D3", "D3", "E3", "E3", "A3", "A3", "G3", "G3", "F3", "F3", "E3", "B3"]
  },
  lake: {
    tempo: 98,
    wave: "sine",
    melody: ["G4", "B4", "D5", "G5", "E5", "D5", "B4", "G4", "A4", "C5", "E5", "D5", "B4", "A4", "G4", "R"],
    bass: ["G3", "R", "D3", "R", "C3", "R", "G3", "R", "F3", "R", "C3", "R", "D3", "R", "G3", "R"]
  },
  underwater: {
    tempo: 82,
    wave: "sine",
    melody: ["E4", "G4", "B4", "D5", "C5", "B4", "G4", "E4", "F4", "A4", "C5", "B4", "A4", "G4", "E4", "R"],
    bass: ["E3", "R", "B3", "R", "C3", "R", "G3", "R", "F3", "R", "C3", "R", "G3", "R", "E3", "R"]
  },
  house: {
    tempo: 104,
    wave: "triangle",
    melody: ["C5", "G4", "E4", "G4", "A4", "C5", "B4", "G4", "F4", "A4", "G4", "E4", "D4", "F4", "E4", "C4"],
    bass: ["C3", "G3", "E3", "G3", "F3", "C3", "G3", "D3", "F3", "C3", "G3", "E3", "D3", "G3", "C3", "R"]
  }
};

// Optional pre-recorded voice line manifest (populate if adding MP3s under assets/voice/)
export const REGISTERED_VOICE_CLIPS = {};

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.muted = false;
    this.volumes = {
      master: 0.75,
      music: 0.45,
      sfx: 0.8,
      voice: 0.75,
      ambience: 0.5
    };
    this.voiceSpeechEnabled = false;
    this.voices = [];
    this.preferredVoice = null;

    this.buses = {};
    this.worldFilter = null;
    this.noiseBuffer = null;

    this.currentTheme = null;
    this.musicStep = 0;
    this.musicTimer = null;
    this.musicFade = 1;

    this.currentAmbience = "village";
    this.isNight = false;
    this.isUnderwater = false;
    this.ambienceTimer = null;
    this.ambiencePan = 0;
    this.ambienceDistFactor = 1;

    this.stepParity = 0;
    this.activeExternalAudio = null;

    this.initSpeechVoices();
    document.addEventListener("visibilitychange", () => this.handleVisibility());
  }

  initSpeechVoices() {
    if (!("speechSynthesis" in window)) return;
    const pick = () => {
      try {
        this.voices = window.speechSynthesis.getVoices() || [];
        this.preferredVoice =
          this.voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en-in")) ||
          this.voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en")) ||
          this.voices[0] ||
          null;
      } catch {
        this.voices = [];
      }
    };
    pick();
    window.speechSynthesis.onvoiceschanged = pick;
  }

  unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.buses.master = this.ctx.createGain();
      this.worldFilter = this.ctx.createBiquadFilter();
      this.worldFilter.type = "lowpass";
      this.worldFilter.frequency.value = 18000;

      this.buses.music = this.ctx.createGain();
      this.buses.sfx = this.ctx.createGain();
      this.buses.voice = this.ctx.createGain();
      this.buses.ambience = this.ctx.createGain();

      this.buses.music.connect(this.worldFilter);
      this.buses.sfx.connect(this.worldFilter);
      this.buses.ambience.connect(this.worldFilter);
      this.buses.voice.connect(this.buses.master);
      this.worldFilter.connect(this.buses.master);
      this.buses.master.connect(this.ctx.destination);

      this.buildNoiseBuffer();
      this.applyVolumes();
      this.unlocked = true;
      this.startLoops();
    } catch {
      // AudioContext blocked or unsupported
    }
  }

  buildNoiseBuffer() {
    const len = this.ctx.sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  applyVolumes() {
    if (!this.ctx || !this.buses.master) return;
    const now = this.ctx.currentTime;
    const masterGain = this.muted ? 0 : this.volumes.master;
    this.buses.master.gain.setTargetAtTime(masterGain, now, 0.03);
    this.buses.music.gain.setTargetAtTime(this.volumes.music * 0.35 * this.musicFade, now, 0.08);
    this.buses.sfx.gain.setTargetAtTime(this.volumes.sfx * 0.7, now, 0.03);
    this.buses.voice.gain.setTargetAtTime(this.volumes.voice * 0.65, now, 0.03);
    this.buses.ambience.gain.setTargetAtTime(this.volumes.ambience * 0.35, now, 0.1);
  }

  setVolume(channel, val) {
    this.volumes[channel] = Math.max(0, Math.min(1, val));
    this.applyVolumes();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) this.cancelSpeech();
    this.applyVolumes();
  }

  setUnderwaterMode(active) {
    this.isUnderwater = Boolean(active);
    if (!this.ctx || !this.worldFilter) return;
    this.worldFilter.frequency.setTargetAtTime(
      active ? 750 : 18000,
      this.ctx.currentTime,
      0.18
    );
  }

  handleVisibility() {
    if (!this.ctx) return;
    if (document.hidden) {
      this.ctx.suspend().catch(() => {});
      this.cancelSpeech();
    } else if (!this.muted) {
      this.ctx.resume().catch(() => {});
    }
  }

  setZoneAudio(musicKey, ambienceKey, isNight = false, distFactor = 1, pan = 0) {
    this.isNight = isNight;
    this.ambienceDistFactor = Math.max(0.25, Math.min(1, distFactor));
    this.ambiencePan = Math.max(-0.8, Math.min(0.8, pan));
    this.currentAmbience = ambienceKey || "village";

    if (musicKey && musicKey !== this.currentTheme) {
      this.currentTheme = musicKey;
      this.musicStep = 0;
      // Gentle crossfade dip
      if (this.ctx) {
        this.musicFade = 0.25;
        this.applyVolumes();
        setTimeout(() => {
          this.musicFade = 1;
          this.applyVolumes();
        }, 260);
      }
    }
  }

  startLoops() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (this.ambienceTimer) clearInterval(this.ambienceTimer);

    let lastTick = performance.now();
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.muted || document.hidden || !this.currentTheme) return;
      const theme = THEMES[this.currentTheme] || THEMES.village;
      const stepMs = (60000 / theme.tempo) / 2;
      const nowMs = performance.now();
      if (nowMs - lastTick < stepMs * 0.9) return;
      lastTick = nowMs;

      const idx = this.musicStep % theme.melody.length;
      const mNote = theme.melody[idx];
      const bNote = theme.bass[idx];
      if (mNote && NOTE_FREQ[mNote]) {
        this.playTone(NOTE_FREQ[mNote], 0.14, theme.wave, 0.14, this.buses.music);
      }
      if (bNote && NOTE_FREQ[bNote]) {
        this.playTone(NOTE_FREQ[bNote], 0.18, "triangle", 0.16, this.buses.music);
      }
      this.musicStep++;
    }, 60);

    // Periodic ambient soundscape generator
    this.ambienceTimer = setInterval(() => {
      if (!this.ctx || this.muted || document.hidden) return;
      this.emitAmbienceEvent();
    }, 1100);
  }

  emitAmbienceEvent() {
    if (!this.ctx || !this.noiseBuffer) return;
    const amb = this.currentAmbience;
    const pan = this.ambiencePan + (Math.random() - 0.5) * 0.5;
    const vol = 0.22 * this.ambienceDistFactor;

    if (this.isUnderwater || amb === "underwater") {
      // Muffled deep current + bubble pop
      this.playNoise(0.45, 320, "lowpass", vol * 0.7, this.buses.ambience, pan);
      if (Math.random() < 0.55) {
        this.playBubble(vol);
      }
      return;
    }

    if (this.isNight && amb !== "house") {
      // Crickets chirp + occasional owl
      if (Math.random() < 0.7) {
        const base = 3600 + Math.random() * 400;
        for (let i = 0; i < 3; i++) {
          setTimeout(() => this.playTone(base, 0.035, "sine", vol * 0.18, this.buses.ambience, pan), i * 65);
        }
      } else if (Math.random() < 0.25) {
        this.playTone(390, 0.22, "sine", vol * 0.25, this.buses.ambience, pan);
        setTimeout(() => this.playTone(330, 0.3, "sine", vol * 0.22, this.buses.ambience, pan), 240);
      }
      return;
    }

    if (amb === "village" || amb === "forest") {
      // Wind rustle + bird chirps
      this.playNoise(0.5, amb === "forest" ? 900 : 1200, "bandpass", vol * 0.28, this.buses.ambience, pan);
      if (Math.random() < 0.55) {
        const f1 = 1400 + Math.random() * 900;
        this.playTone(f1, 0.07, "sine", vol * 0.22, this.buses.ambience, pan);
        setTimeout(() => this.playTone(f1 * 1.25, 0.08, "sine", vol * 0.18, this.buses.ambience, pan), 90);
      }
    } else if (amb === "lake") {
      // Water lapping + occasional frog croak
      this.playNoise(0.65, 550, "bandpass", vol * 0.4, this.buses.ambience, pan);
      if (Math.random() < 0.28) {
        this.playTone(145, 0.1, "sawtooth", vol * 0.18, this.buses.ambience, pan);
        setTimeout(() => this.playTone(175, 0.12, "sawtooth", vol * 0.15, this.buses.ambience, pan), 130);
      }
    } else if (amb === "ridge") {
      // High wind + distant keyboard typing ticks
      this.playNoise(0.7, 700, "bandpass", vol * 0.35, this.buses.ambience, pan);
      if (Math.random() < 0.6) {
        for (let i = 0; i < 4; i++) {
          setTimeout(() => this.playNoise(0.02, 2400, "highpass", vol * 0.2, this.buses.ambience, pan), i * 85);
        }
      }
    } else if (amb === "house") {
      // Gentle clock tick
      this.playTone(900, 0.02, "triangle", vol * 0.15, this.buses.ambience, 0.2);
    } else if (amb === "lab") {
      // Soft server hum
      this.playTone(110, 0.45, "sine", vol * 0.12, this.buses.ambience, 0);
    }
  }

  playTone(freq, dur = 0.1, type = "square", gainVal = 0.25, bus = null, pan = 0) {
    if (!this.ctx || this.muted) return;
    const targetBus = bus || this.buses.sfx;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    if (this.ctx.createStereoPanner && pan !== 0) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      osc.connect(g);
      g.connect(p);
      p.connect(targetBus);
    } else {
      osc.connect(g);
      g.connect(targetBus);
    }
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playNoise(dur = 0.08, freq = 1000, filterType = "bandpass", gainVal = 0.25, bus = null, pan = 0) {
    if (!this.ctx || !this.noiseBuffer || this.muted) return;
    const targetBus = bus || this.buses.sfx;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(g);
    if (this.ctx.createStereoPanner && pan !== 0) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      p.connect(targetBus);
    } else {
      g.connect(targetBus);
    }
    src.start(now, Math.random() * 0.4, dur);
  }

  playFootstep(surface = "grass", running = false) {
    if (!this.ctx || this.muted) return;
    this.stepParity = 1 - this.stepParity;
    const pitchMod = (this.stepParity === 0 ? 1 : 0.92) * (0.95 + Math.random() * 0.1);
    const vol = running ? 0.34 : 0.22;

    switch (surface) {
      case "dirt":
        this.playNoise(0.055, 1100 * pitchMod, "bandpass", vol * 0.8, this.buses.sfx);
        break;
      case "wood":
        this.playTone(155 * pitchMod, 0.05, "triangle", vol * 0.75, this.buses.sfx);
        break;
      case "stone":
        this.playTone(320 * pitchMod, 0.035, "square", vol * 0.35, this.buses.sfx);
        this.playNoise(0.025, 2200 * pitchMod, "highpass", vol * 0.35, this.buses.sfx);
        break;
      case "sand":
        this.playNoise(0.075, 1600 * pitchMod, "bandpass", vol * 0.65, this.buses.sfx);
        break;
      case "water":
        this.playNoise(0.09, 850 * pitchMod, "bandpass", vol * 0.9, this.buses.sfx);
        this.playTone(260 * pitchMod, 0.06, "sine", vol * 0.3, this.buses.sfx);
        break;
      case "carpet":
        this.playTone(95 * pitchMod, 0.045, "sine", vol * 0.5, this.buses.sfx);
        break;
      case "grass":
      default:
        this.playNoise(0.05, 1800 * pitchMod, "bandpass", vol * 0.65, this.buses.sfx);
        break;
    }
  }

  playBikeTick() {
    this.playTone(760 + Math.random() * 80, 0.02, "triangle", 0.12, this.buses.sfx);
  }

  playBikeBell() {
    this.playTone(1320, 0.12, "sine", 0.38, this.buses.sfx);
    setTimeout(() => this.playTone(1760, 0.18, "sine", 0.32, this.buses.sfx), 70);
  }

  playBump() {
    this.playTone(110, 0.08, "sawtooth", 0.28, this.buses.sfx);
  }

  playSplash() {
    this.playNoise(0.24, 950, "bandpass", 0.55, this.buses.sfx);
    this.playTone(320, 0.14, "sine", 0.25, this.buses.sfx);
  }

  playBubble(vol = 0.35) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
    g.gain.setValueAtTime(vol * 0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.buses.sfx);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playDoor() {
    this.playTone(220, 0.07, "square", 0.25);
    setTimeout(() => this.playTone(330, 0.1, "triangle", 0.25), 75);
  }

  playWardrobe() {
    this.playTone(280, 0.06, "triangle", 0.25);
    setTimeout(() => this.playTone(420, 0.08, "triangle", 0.22), 65);
  }

  playChest() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => setTimeout(() => this.playTone(f, 0.14, "square", 0.24), i * 85));
  }

  playCollectible() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((f, i) => setTimeout(() => this.playTone(f, 0.12, "triangle", 0.28), i * 65));
  }

  playZoneDiscover() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => setTimeout(() => this.playTone(f, 0.16, "triangle", 0.24), i * 95));
  }

  playMenuMove() {
    this.playTone(620, 0.035, "square", 0.14);
  }

  playMenuSelect() {
    this.playTone(520, 0.05, "square", 0.18);
    setTimeout(() => this.playTone(780, 0.08, "square", 0.18), 45);
  }

  playMenuBack() {
    this.playTone(420, 0.05, "square", 0.16);
    setTimeout(() => this.playTone(280, 0.08, "square", 0.16), 45);
  }

  playPageTurn() {
    this.playNoise(0.08, 2200, "bandpass", 0.25);
  }

  playVoiceBlip(pitch = 460) {
    if (!this.ctx || this.muted) return;
    const jitter = (Math.random() - 0.5) * 35;
    this.playTone(pitch + jitter, 0.04, "square", 0.14, this.buses.voice);
  }

  speakLine(text, { pitch = 1.0, rate = 1.05, lineId = null } = {}) {
    this.cancelSpeech();
    if (this.muted) return;

    // Optional registered pre-recorded clip (safe: only loads if registered)
    if (lineId && REGISTERED_VOICE_CLIPS[lineId]) {
      try {
        const audio = new Audio(REGISTERED_VOICE_CLIPS[lineId]);
        audio.volume = this.volumes.master * this.volumes.voice;
        this.activeExternalAudio = audio;
        audio.play().catch(() => {});
        return;
      } catch {
        // Fallback silently
      }
    }

    if (!this.voiceSpeechEnabled || !("speechSynthesis" in window)) return;
    try {
      const utt = new SpeechSynthesisUtterance(text);
      if (this.preferredVoice) utt.voice = this.preferredVoice;
      utt.pitch = Math.max(0.5, Math.min(2, pitch));
      utt.rate = Math.max(0.7, Math.min(1.6, rate));
      utt.volume = Math.max(0, Math.min(1, this.volumes.master * this.volumes.voice));
      window.speechSynthesis.speak(utt);
    } catch {
      // Silent fallback to blips
    }
  }

  cancelSpeech() {
    if (this.activeExternalAudio) {
      try {
        this.activeExternalAudio.pause();
      } catch {}
      this.activeExternalAudio = null;
    }
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }
}
