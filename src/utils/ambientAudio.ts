/**
 * Pure Web Audio API Architectural Soundscape Generator
 * Produces a serene, subtle gallery/rotunda acoustic drone (100% offline, zero external files).
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private lfoInterval: number | null = null;
  private isPlaying = false;
  private targetVolume = 0.28;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setVolume(vol: number) {
    this.targetVolume = Math.max(0.02, Math.min(1, vol)) * 0.42;
    if (this.masterGain && this.ctx && this.isPlaying) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.targetVolume, now, 0.25);
    }
  }

  public start(volume = 0.65) {
    this.targetVolume = Math.max(0.02, Math.min(1, volume)) * 0.42;
    this.initContext();
    if (!this.ctx || this.isPlaying) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.connect(ctx.destination);
    this.masterGain = master;

    // Warm low-pass acoustic filter (stone rotunda resonance)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    filter.Q.setValueAtTime(1.2, now);
    filter.connect(master);

    // Harmonic architectural intervals (D2, A2, E3, A3 — pure open fifths/ninths, calm & contemplative)
    const freqs = [73.42, 110.0, 146.83, 164.81, 220.0];
    const gains = [0.36, 0.28, 0.18, 0.11, 0.08];

    this.nodes = [filter, master];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((idx - 2) * 3.5, now);

      oscGain.gain.setValueAtTime(gains[idx], now);
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start(now);

      this.nodes.push(osc, oscGain);
    });

    // Slow breathing LFO modulating filter cutoff (architectural light & air movement)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.07, now); // 14-second cycle
    lfoGain.gain.setValueAtTime(115, now);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(now);
    this.nodes.push(lfo, lfoGain);

    // Smooth fade-in
    master.gain.exponentialRampToValueAtTime(this.targetVolume, now + 1.4);
    this.isPlaying = true;
  }

  public stop() {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const currentMaster = this.masterGain;
    const activeNodes = [...this.nodes];

    currentMaster.gain.cancelScheduledValues(now);
    currentMaster.gain.setValueAtTime(Math.max(0.0001, currentMaster.gain.value), now);
    currentMaster.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);

    this.isPlaying = false;
    this.masterGain = null;
    this.nodes = [];

    if (this.lfoInterval) {
      window.clearInterval(this.lfoInterval);
      this.lfoInterval = null;
    }

    window.setTimeout(() => {
      activeNodes.forEach((n) => {
        try {
          if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
            (n as OscillatorNode).stop();
          }
          n.disconnect();
        } catch {
          // ignore already stopped
        }
      });
    }, 900);
  }

  public playSubtleClick() {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }
}

export const ambientAudio = new AmbientAudioEngine();
