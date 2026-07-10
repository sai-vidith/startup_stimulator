class SoundManager {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
  }

  playBeep(freq = 600, duration = 0.08) {
    try {
      this.initCtx();
      if (!this.ctx) return;
      // Resume context if suspended (browser security autoplays check)
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      
      gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio playback failed:", e);
    }
  }

  playSuccess() {
    try {
      this.initCtx();
      this.playBeep(523.25, 0.1); // C5
      setTimeout(() => this.playBeep(659.25, 0.1), 80); // E5
      setTimeout(() => this.playBeep(783.99, 0.25), 160); // G5
    } catch (e) {
      console.warn(e);
    }
  }

  playAlert() {
    try {
      this.initCtx();
      this.playBeep(880, 0.12);
      setTimeout(() => this.playBeep(1200, 0.2), 120);
    } catch (e) {
      console.warn(e);
    }
  }

  playCrash() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(45, this.ctx.currentTime + 1.0);
      
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 1.0);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 1.0);
    } catch (e) {
      console.warn("Audio playback failed:", e);
    }
  }
}

export const audio = new SoundManager();
export default audio;
