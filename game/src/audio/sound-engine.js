/**
 * Procedural WebAudio sound engine (zero external assets, starts on user gesture):
 * - Airspeed-modulated paper-wing wind rush
 * - Rising warm steam-thermal updraft shimmer
 * - Pentatonic wind-chime ring capture & koto-inspired victory fanfare
 * - Pigeon wing scatter, stall flutter, and hazard clip feedback
 */

import { clamp } from '../math3d.js';

export function createSoundEngine() {
  let ctx = null;
  let muted = false;
  let windGain = null;
  let windFilter = null;
  let thermalGain = null;
  let thermalOsc = null;
  let lastStallBeep = 0;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      ctx = new AudioCtx();

      // Continuous white-noise buffer for silky paper-plane air rush
      const sampleRate = ctx.sampleRate;
      const len = sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 420;
      windFilter.Q.value = 1.4;

      windGain = ctx.createGain();
      windGain.gain.value = 0.001;

      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      noise.start();

      // Warm steam-thermal updraft shimmer hum
      thermalOsc = ctx.createOscillator();
      thermalOsc.type = 'sine';
      thermalOsc.frequency.value = 330;

      thermalGain = ctx.createGain();
      thermalGain.gain.value = 0.0001;

      thermalOsc.connect(thermalGain);
      thermalGain.connect(ctx.destination);
      thermalOsc.start();
    } catch {
      ctx = null;
    }
  }

  function updateContinuous(plane, isPlaying) {
    if (!ctx || !windGain || !thermalGain) return;
    const now = ctx.currentTime;
    if (muted || !isPlaying || plane.crashed) {
      windGain.gain.setTargetAtTime(0.0001, now, 0.12);
      thermalGain.gain.setTargetAtTime(0.0001, now, 0.12);
      return;
    }

    const spdNorm = clamp((plane.speed - 12) / 36, 0, 1);
    windFilter.frequency.setTargetAtTime(280 + spdNorm * 780, now, 0.08);
    windGain.gain.setTargetAtTime(0.02 + spdNorm * 0.065, now, 0.08);

    const therm = clamp(plane.thermalIntensity, 0, 1);
    thermalOsc.frequency.setTargetAtTime(320 + therm * 190 + Math.max(0, plane.vsi) * 8, now, 0.1);
    thermalGain.gain.setTargetAtTime(therm * 0.045, now, 0.1);

    if (plane.stalling && now - lastStallBeep > 0.55) {
      lastStallBeep = now;
      playTone(220, 165, 0.14, 'triangle', 0.06);
    }
  }

  function playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.09, delay = 0) {
    if (!ctx || muted) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playRingChime(ringIndex = 0) {
    // Japanese pentatonic wind-chime triad (D5, E5, G5, A5, B5, D6)
    const scale = [587.3, 659.3, 784.0, 880.0, 987.8, 1174.7];
    const base = scale[ringIndex % scale.length];
    playTone(base, base * 1.004, 0.42, 'sine', 0.11, 0);
    playTone(base * 1.5, base * 1.5, 0.35, 'triangle', 0.06, 0.07);
  }

  function playPigeonScatter() {
    if (!ctx || muted) return;
    for (let i = 0; i < 4; i++) {
      playTone(640 + i * 95, 380 + i * 40, 0.09, 'triangle', 0.035, i * 0.045);
    }
  }

  function playHazardBump() {
    playTone(170, 72, 0.24, 'sawtooth', 0.09, 0);
    playTone(310, 140, 0.18, 'triangle', 0.06, 0.04);
  }

  function playVictoryFanfare() {
    const notes = [587.3, 659.3, 784.0, 880.0, 1174.7];
    notes.forEach((n, idx) => {
      playTone(n, n, 0.55, 'triangle', 0.09, idx * 0.09);
    });
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return {
    unlock,
    updateContinuous,
    playRingChime,
    playPigeonScatter,
    playHazardBump,
    playVictoryFanfare,
    toggleMute,
    isMuted: () => muted,
  };
}
