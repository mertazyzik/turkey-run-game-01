// All sound is synthesised with WebAudio: no audio files, no network. Each effect is a
// short oscillator/noise burst; the music is a tiny autumn loop of triangle-wave notes.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A minor-key autumn jig, one note per beat. Frequencies in Hz.
  const MELODY = [392, 440, 523, 440, 392, 330, 392, 0, 392, 440, 523, 659, 587, 523, 440, 0];

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.15, freq = 800, delay = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    gobble() {
      // Two quick descending clucks, the turkey's war cry.
      tone(520, 0.09, 'square', 0.08, 380);
      tone(480, 0.09, 'square', 0.08, 340, 0.1);
      tone(420, 0.14, 'square', 0.09, 260, 0.2);
    },
    jump() {
      tone(300, 0.18, 'sine', 0.1, 620);
    },
    slide() {
      noise(0.18, 0.08, 500);
    },
    corn() {
      tone(880, 0.08, 'triangle', 0.1);
      tone(1318, 0.12, 'triangle', 0.1, null, 0.07);
    },
    feather() {
      tone(660, 0.1, 'triangle', 0.1);
      tone(880, 0.1, 'triangle', 0.1, null, 0.09);
      tone(1108, 0.18, 'triangle', 0.1, null, 0.18);
    },
    chilli() {
      tone(220, 0.25, 'sawtooth', 0.08, 880);
    },
    hit() {
      noise(0.25, 0.2, 300);
      tone(160, 0.3, 'sawtooth', 0.12, 60);
    },
    knife() {
      noise(0.22, 0.1, 2400);
    },
    nearMiss() {
      tone(1046, 0.07, 'triangle', 0.09);
    },
    farmerClose() {
      tone(98, 0.16, 'square', 0.07, 70);
      tone(98, 0.16, 'square', 0.07, 70, 0.22);
    },
    win() {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.14));
    },
    lose() {
      [392, 370, 349, 311].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.18));
    },
    startMusic() {
      if (musicTimer || !ensure()) return;
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const f = MELODY[musicStep % MELODY.length];
        musicStep += 1;
        if (f) tone(f, 0.22, 'triangle', 0.045);
      }, 240);
    },
    stopMusic() {
      if (musicTimer) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
