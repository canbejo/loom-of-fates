// WebAudio Synthesizer for LOOM OF FATES — zero external audio files.
// Generates thread plucks, row chime arpeggios, card whooshes, hit thuds, and victory stings.

export function createAudioSynth() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'triangle', gainPeak = 0.14, delay = 0, slideTo = null) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, filterFreq = 900, gainPeak = 0.08, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playCardWhoosh() {
      noiseBurst(0.11, 1400, 0.07);
      tone(290, 0.09, 'sine', 0.06, 0, 520);
    },
    playThreadPluck(thread = 'warp') {
      const freq = thread === 'warp' ? 329.63 : thread === 'weft' ? 392.0 : 493.88;
      tone(freq, 0.24, 'triangle', 0.16, 0, freq * 0.992);
      tone(freq * 2, 0.14, 'sine', 0.06, 0.005);
    },
    playRowChime(pattern = 'mixed') {
      const notes =
        pattern === 'pure_warp' ? [329.63, 415.3, 493.88, 659.25] :
        pattern === 'pure_weft' ? [293.66, 392.0, 440.0, 587.33] :
        pattern === 'pure_gold' ? [392.0, 493.88, 587.33, 783.99] :
        [349.23, 440.0, 523.25, 659.25];
      notes.forEach((n, idx) => {
        tone(n, 0.34, 'triangle', 0.13, idx * 0.065);
        tone(n * 2, 0.18, 'sine', 0.04, idx * 0.065);
      });
    },
    playHitThud() {
      tone(145, 0.15, 'sawtooth', 0.14, 0, 48);
      noiseBurst(0.1, 420, 0.09);
    },
    playBlockClink() {
      tone(620, 0.12, 'triangle', 0.1, 0, 740);
      tone(930, 0.1, 'sine', 0.05, 0.02);
    },
    playClick() {
      tone(520, 0.05, 'triangle', 0.08, 0, 420);
    },
    playVictorySting() {
      const chord = [392.0, 493.88, 587.33, 783.99];
      chord.forEach((f, i) => tone(f, 0.55, 'triangle', 0.13, i * 0.08));
    },
    playDefeatChord() {
      const chord = [261.63, 233.08, 196.0, 155.56];
      chord.forEach((f, i) => tone(f, 0.55, 'sawtooth', 0.07, i * 0.1));
    },
  };
}
