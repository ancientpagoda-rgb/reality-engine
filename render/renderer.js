import { createAudioEngine } from './sound.js';
import { createVisualEngine } from './visual.js';

export function setupRenderer({ audioEnabled, visualsEnabled, onEvent }) {
  const audio = createAudioEngine({ onEvent });
  const visuals = createVisualEngine();

  audio.setEnabled(audioEnabled);
  visuals.setEnabled(visualsEnabled);

  function setAudioEnabled(enabled) {
    audio.setEnabled(enabled);
  }

  function setVisualsEnabled(enabled) {
    visuals.setEnabled(enabled);
  }

  function setPreset(weights) {
    audio.setPresetWeights(weights);
  }

  function render(world) {
    audio.render(world);
    visuals.render(world);
  }

  async function ensureAudioContext() {
    await audio.ensureContext();
  }

  function suspendAudio() {
    audio.suspend();
  }

  return { render, setAudioEnabled, setVisualsEnabled, setPreset, ensureAudioContext, suspendAudio };
}
