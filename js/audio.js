// Synthesized Web Audio sound effects (no external audio assets required).
const SoundFX = (() => {
  let ctx = null;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.08, endFreq = null, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playFootstep() {
    playTone(135 + Math.random() * 25, 0.055, 'triangle', 0.035, 70);
  }

  function playSwitch() {
    playTone(520, 0.06, 'square', 0.045, 780);
    playTone(780, 0.08, 'sine', 0.04, null, 0.05);
  }

  function playDoor(isOpen) {
    if (isOpen) {
      playTone(180, 0.24, 'sawtooth', 0.04, 310);
    } else {
      playTone(260, 0.22, 'sawtooth', 0.04, 120);
    }
  }

  function playAlert() {
    playTone(540, 0.14, 'sawtooth', 0.09, 980);
    playTone(760, 0.22, 'sawtooth', 0.09, 1080, 0.12);
  }

  function playVictory() {
    playTone(523.25, 0.14, 'triangle', 0.08, null, 0);
    playTone(659.25, 0.14, 'triangle', 0.08, null, 0.12);
    playTone(783.99, 0.32, 'triangle', 0.09, null, 0.24);
  }

  function playFailure() {
    playTone(280, 0.22, 'sawtooth', 0.07, 190, 0);
    playTone(190, 0.38, 'sawtooth', 0.07, 110, 0.18);
  }

  return {
    playFootstep,
    playSwitch,
    playDoor,
    playAlert,
    playVictory,
    playFailure,
  };
})();
