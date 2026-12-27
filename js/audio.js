// All sound is made in code, so there are no audio files to download.
// Browsers block sound until the visitor clicks or presses a key: see unlock().
const Sound = {
  ctx: null,
  muted: false,

  unlock() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (this.ctx || !AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.6;
    this.master.connect(this.ctx.destination);

    const seconds = 2;
    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * seconds, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.wind = this.loop('lowpass', 420);
    this.scrape = this.loop('bandpass', 1900);
    this.wind.gain.value = 0.07;
  },

  // Endless filtered noise. Returns its volume control.
  loop(filterType, frequency) {
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const volume = this.ctx.createGain();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = filterType;
    filter.frequency.value = frequency;
    volume.gain.value = 0;
    source.connect(filter).connect(volume).connect(this.master);
    source.start();
    return volume;
  },

  setMuted(muted) {
    this.muted = muted;
    if (this.ctx) this.master.gain.value = muted ? 0 : 0.6;
    if (muted) this.hush();
  },

  hush() {
    if (window.speechSynthesis) speechSynthesis.cancel();
  },

  setScrape(amount) {
    if (this.ctx) this.scrape.gain.setTargetAtTime(amount * 0.35, this.ctx.currentTime, 0.04);
  },

  burst(length, frequency, volume) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    source.buffer = this.noise;
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + length);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(now, Math.random());
    source.stop(now + length);
  },

  tone(from, to, length, volume, type = 'sawtooth') {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + length);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + length);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + length);
  },

  slap() {
    this.burst(0.18, 9000, 1.6);
    this.tone(190, 45, 0.25, 0.9, 'sine');
  },
  door() {
    this.burst(0.25, 500, 1.4);
    this.tone(110, 40, 0.2, 0.7, 'sine');
  },

  // Uses the browser's built-in voice. If there is none, she squawks instead.
  say(text, anger) {
    if (!this.ctx || this.muted) return;
    if (anger > 0.6) this.tone(700, 1300, 0.35, 0.12);

    const voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    if (!voices.length) {
      const syllables = Math.min(10, Math.ceil(text.length / 4));
      for (let i = 0; i < syllables; i++) {
        const pitch = 330 + anger * 300 + Math.random() * 180;
        setTimeout(() => this.tone(pitch, pitch * 0.7, 0.12, 0.18), i * 110);
      }
      return;
    }
    speechSynthesis.cancel();
    // Lower case stops some voices spelling out CAPITALS letter by letter.
    const speech = new SpeechSynthesisUtterance(text.toLowerCase());
    speech.voice = voices.find(v => v.lang === 'en-GB' && /female|martha|kate|serena/i.test(v.name))
      || voices.find(v => v.lang.startsWith('en')) || voices[0];
    speech.pitch = 1.35 + anger * 0.65;
    speech.rate = 1.05 + anger * 0.35;
    speechSynthesis.speak(speech);
  },
};

if (window.speechSynthesis) speechSynthesis.getVoices();   // asks the browser to load them early
