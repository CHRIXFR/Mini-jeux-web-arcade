import { createModalService } from '../shared/modal.js';
import { createTopbarService } from '../shared/topbar.js';

export function createServices({ storage, router, onResult }) {
  const testMode = new URLSearchParams(location.search).has('test');
  let audioContext = null;
  let melodyTimers = [];
  let audioContextId = 'base';

  function getAudioContext() {
    if (audioContext) return audioContext;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    audioContext = new AudioContext();
    return audioContext;
  }

  function playTone(frequency, type = 'sine', duration = 0.1, volume = 0.1, delay = 0) {
    if (audio.muted) return;
    const context = getAudioContext();
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + Math.max(0, Number(delay) || 0);
    const end = start + Math.max(0.02, Number(duration) || 0.1);
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(Math.max(40, Number(frequency) || 440), start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, Number(volume) || 0.1), start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }

  function stopMelody() {
    melodyTimers.forEach((timer) => window.clearTimeout(timer));
    melodyTimers = [];
  }

  const audio = {
    get muted() {
      return storage.get('audio-muted', true) !== false;
    },
    toggleMute() {
      const muted = !this.muted;
      storage.set('audio-muted', muted);
      if (muted) stopMelody();
      const context = getAudioContext();
      if (context && context.state === 'suspended' && !muted) context.resume().catch(() => {});
      return muted;
    },
    setContext(id) {
      audioContextId = id || 'base';
    },
    playMusic() {
      return audioContextId;
    },
    stopMusic() {
      stopMelody();
    },
    playTone,
    playMelody(notes = [], bpm = 120, defaultType = 'square') {
      stopMelody();
      const beat = 60 / Math.max(30, Number(bpm) || 120);
      let elapsed = 0;
      for (const note of Array.isArray(notes) ? notes : []) {
        const duration = Math.max(0.04, Number(note.d) || 0.25) * beat;
        const frequency = Number(note.f ?? note.freq ?? note.frequency ?? 440);
        const type = note.type || defaultType;
        if (frequency > 0)
          melodyTimers.push(window.setTimeout(() => playTone(frequency, type, duration, 0.08), elapsed * 1000));
        elapsed += duration;
      }
    },
    stopMelody,
    pauseMusic() {
      stopMelody();
    },
    suspendBgm(suspended) {
      if (suspended) stopMelody();
    },
    playMove() {
      playTone(260, 'triangle', 0.06, 0.08);
    },
    playRotate() {
      playTone(420, 'square', 0.07, 0.08);
    },
    playDrop() {
      playTone(180, 'triangle', 0.08, 0.08);
    },
    playLineClear() {
      playTone(620, 'sine', 0.1, 0.1);
    },
    playTetris() {
      playTone(760, 'sine', 0.12, 0.12);
      playTone(980, 'triangle', 0.14, 0.1, 0.1);
    },
    playGameOver() {
      playTone(150, 'sawtooth', 0.25, 0.12);
    },
  };
  const modal = createModalService({ router, onResult });
  const topbar = createTopbarService();
  const dictionary = {
    words: null,
    async getWords() {
      if (!this.words) {
        const response = await fetch(new URL('../games/data/French ODS dictionary.json', import.meta.url));
        if (!response.ok) throw new Error('Dictionnaire indisponible');
        this.words = await response.json();
      }
      return this.words;
    },
  };
  return {
    storage,
    dictionary,
    router,
    testMode,
    formatTime(seconds) {
      const total = Math.max(0, Math.floor(Number(seconds) || 0));
      return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    },
    audio,
    modal,
    toast(message) {
      const node = document.createElement('div');
      node.className = 'toast';
      node.textContent = String(message);
      document.body.append(node);
      window.setTimeout(() => node.remove(), 2800);
    },
    topbar,
  };
}
