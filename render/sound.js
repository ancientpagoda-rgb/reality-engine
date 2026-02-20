// Audio renderer: maps world state into 3 layered ambient bands.

import { mapCosmicToAudio, mapPlanetaryToAudio, mapHumanToAudio } from './soundMapping.js';

export function createAudioEngine({ onEvent }) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let masterGain = null;
  let layers = null;
  let enabled = true;
  let presetWeights = { cosmic: 0.6, planetary: 0.6, human: 0.7 };

  function ensureBase() {
    if (ctx) return;
    ctx = new AudioContextClass();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(ctx.destination);
    layers = createLayers(ctx, masterGain);
  }

  async function ensureContext() {
    ensureBase();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  }

  function setPresetWeights(weights) {
    presetWeights = { ...presetWeights, ...weights };
  }

  function setEnabled(flag) {
    enabled = flag;
    if (layers) {
      layers.setMasterEnabled(enabled);
    }
  }

  function suspend() {
    if (ctx) ctx.suspend();
  }

  function render(world) {
    if (!ctx || !layers || !enabled) return;
    const { cosmic, planetary, human, regime } = world;

    const cosmicParams = mapCosmicToAudio(cosmic, regime, presetWeights.cosmic);
    const planetaryParams = mapPlanetaryToAudio(planetary, regime, presetWeights.planetary);
    const humanParams = mapHumanToAudio(human, regime, presetWeights.human);

    layers.updateCosmic(cosmicParams);
    layers.updatePlanetary(planetaryParams);
    layers.updateHuman(humanParams);
  }

  function createLayers(ctx, master) {
    // Similar to Planetary Signal v1 but wrapped for reuse.
    // Cosmic
    const cosmicNoise = ctx.createBufferSource();
    const cosmicBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const cd = cosmicBuffer.getChannelData(0);
    for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() * 2 - 1) * 0.5;
    cosmicNoise.buffer = cosmicBuffer;
    cosmicNoise.loop = true;

    const cosmicFilter = ctx.createBiquadFilter();
    cosmicFilter.type = 'lowpass';
    cosmicFilter.frequency.value = 120;

    const cosmicGain = ctx.createGain();
    cosmicGain.gain.value = 0.25;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.03;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 12;

    lfo.connect(lfoGain).connect(cosmicFilter.frequency);
    cosmicNoise.connect(cosmicFilter).connect(cosmicGain).connect(master);
    cosmicNoise.start();
    lfo.start();

    // Planetary
    const pNoise = ctx.createBufferSource();
    const pBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const pd = pBuf.getChannelData(0);
    for (let i = 0; i < pd.length; i++) pd[i] = (Math.random() * 2 - 1) * 0.5;
    pNoise.buffer = pBuf;
    pNoise.loop = true;

    const pFilter = ctx.createBiquadFilter();
    pFilter.type = 'bandpass';
    pFilter.frequency.value = 400;
    pFilter.Q.value = 0.8;

    const pGain = ctx.createGain();
    pGain.gain.value = 0.18;

    pNoise.connect(pFilter).connect(pGain).connect(master);
    pNoise.start();

    // Human
    const hNoise = ctx.createBufferSource();
    const hBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const hd = hBuf.getChannelData(0);
    for (let i = 0; i < hd.length; i++) hd[i] = (Math.random() * 2 - 1) * 0.35;
    hNoise.buffer = hBuf;
    hNoise.loop = true;

    const hFilter = ctx.createBiquadFilter();
    hFilter.type = 'bandpass';
    hFilter.frequency.value = 1200;
    hFilter.Q.value = 0.9;

    const hGain = ctx.createGain();
    hGain.gain.value = 0.14;

    const hLfo = ctx.createOscillator();
    hLfo.type = 'sine';
    hLfo.frequency.value = 1.0;
    const hLfoGain = ctx.createGain();
    hLfoGain.gain.value = 0.1;
    hLfo.connect(hLfoGain).connect(hGain.gain);

    hNoise.connect(hFilter).connect(hGain).connect(master);
    hNoise.start();
    hLfo.start();

    let masterEnabled = true;

    function setMasterEnabled(flag) {
      masterEnabled = flag;
      master.gain.setTargetAtTime(flag ? 0.5 : 0.0, ctx.currentTime, 0.5);
    }

    return {
      setMasterEnabled,
      updateCosmic(params) {
        cosmicFilter.frequency.setTargetAtTime(params.filterFreq, ctx.currentTime, 4.0);
        cosmicGain.gain.setTargetAtTime(params.gain, ctx.currentTime, 6.0);
      },
      updatePlanetary(params) {
        pFilter.frequency.setTargetAtTime(params.centerFreq, ctx.currentTime, 2.0);
        pGain.gain.setTargetAtTime(params.gain, ctx.currentTime, 3.0);
      },
      updateHuman(params) {
        hFilter.frequency.setTargetAtTime(params.centerFreq, ctx.currentTime, 1.2);
        hLfo.frequency.setTargetAtTime(params.tremoloRate, ctx.currentTime, 1.5);
        hLfoGain.gain.setTargetAtTime(params.tremoloDepth, ctx.currentTime, 1.5);
        hGain.gain.setTargetAtTime(params.gain, ctx.currentTime, 2.5);
      },
    };
  }

  return { ensureContext, setEnabled, suspend, render, setPresetWeights };
}
