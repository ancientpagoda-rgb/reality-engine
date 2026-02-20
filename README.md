# Reality Engine · Planetary Signal v2

A browser-based simulation of "reality" that evolves over time using public real-world data streams, rendered as layered ambient audio plus abstract visuals.

- **Cosmic:** space weather (NOAA Kp index)
- **Planetary:** global weather (Open-Meteo)
- **Human:** BTC price & volatility
- **Latent:** derived stability / entropy / mood

Audio & visuals share a single world state and regime system, updating smoothly over time.

## Features (current)

- Runs fully in the browser (no backend, no private keys)
- Data updates every ~2 minutes; world ticks every second
- Normalization and exponential moving average (EMA) smoothing for all inputs
- Layered ambient audio (40–150 Hz, 200–800 Hz, 800–3000 Hz)
- Canvas-based particle + orbit visualization driven by world parameters
- Regime detector (calm / drift / storm / turbulence / aurora / panic) with logged transitions
- Presets: Calm / Active / Deep Space (per-layer audio weights)
- Minimal UI: Start/Stop, audio/visual toggles, preset selector, optional event log and world snapshot

## Repo Structure

```text
reality-engine/
  index.html
  style.css
  app.js
  README.md
  /engine
    core.js
    regime.js
  /data
    fetcher.js
    normalize.js
    smoothing.js
  /render
    renderer.js
    sound.js
    soundMapping.js
    visual.js
```

## How It Works

### World Engine

`engine/core.js` holds the world state and accepts an optional `onRegimeChange` callback to react to regime transitions (used to log events).

- `cosmic`: `{ activity, stormIndex }`
- `planetary`: `{ temp, wind, precip, pressure }`
- `human`: `{ price, change24h, volatility }`
- `latent`: `{ stability, entropy, mood }`
- `regime`: one of `calm`, `drift`, `storm`, `turbulence`, `aurora`, `panic`

Every **1 second**, `engine.tick()` is called:

1. If it has been >2 minutes since the last data update, it asks `data/fetcher.js` for new normalized+smoothed values.
2. It updates the world sections.
3. It runs `engine/regime.js` to compute the current regime.

### Data Fetching & Smoothing

`data/fetcher.js` uses only public, no-key APIs:

- **Cosmic (NOAA SWPC)**
  - `https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json`
  - Last Kp sample is normalized and turned into `activity` and `stormIndex`.

- **Weather (Open-Meteo)**
  - `https://api.open-meteo.com/v1/forecast?latitude=40.0&longitude=-100.0&current=temperature_2m,pressure_msl,wind_speed_10m,precipitation`
  - Normalized temperature, wind speed, precipitation, and pressure.

- **Markets (BTC)**
  - `https://api.coindesk.com/v1/bpi/currentprice/BTC.json`
  - Normalized price and a simple volatility proxy based on change since last sample.

All raw values are mapped to 0..1 via `data/normalize.js` and then passed through EMAs created by `data/smoothing.js`:

```js
value = value + (sample - value) * factor;
```

Each dimension uses a slightly different smoothing factor to keep motion slow and organic.

On fetch failure, the system falls back to synthetic but slowly changing values so the simulation and soundscape keep evolving.

### Regime System

`engine/regime.js` inspects cosmic storm index, human volatility, weather intensity, and latent entropy to choose a regime:

- `calm`
- `drift`
- `storm`
- `turbulence`
- `aurora`
- `panic`

Latent variables are updated slowly each tick, so the regime has inertia and doesn’t flicker rapidly.

### Audio Renderer

`render/sound.js` + `render/soundMapping.js` implement a WebAudio-based ambient engine:

- **Cosmic layer (40–150 Hz)** – low-pass filtered noise with very slow filter LFO.
- **Planetary layer (200–800 Hz)** – band-pass filtered noise.
- **Human layer (800–3000 Hz)** – band-pass filtered noise with tremolo.

`mapCosmicToAudio`, `mapPlanetaryToAudio`, and `mapHumanToAudio` convert world values into filter frequencies, gains, and LFO parameters. Regimes gently bias gains and modulation depth (e.g., more motion in `storm`/`panic`, more weight in `aurora`).

Audio starts only after the user presses **Start**, satisfying browser autoplay policies.

### Visual Renderer

`render/visual.js` draws to a `<canvas>`:

- A dynamic radial background gradient reflecting cosmic activity and storms.
- Concentric orbits centered in the scene, with nodes moving around them; speed and brightness depend on volatility and magnitude of changes.
- A soft particle field whose flow responds to wind and latent entropy.

Visuals are updated on each world tick (1 Hz); motion is continuous but subtle.

### App Orchestration

`app.js` wires everything together:

- UI buttons (Start/Stop) and toggles (Audio, Visuals, Event Log).
- Start:
  - Creates the engine and renderer.
  - Ensures the AudioContext is resumed.
  - Starts a 1-second `setInterval` world tick loop.
- Each tick:
  - Calls `engine.tick()`.
  - Calls `renderer.render(world)`.
  - Updates the world snapshot list and regime label.

You can optionally show a rolling event log; it records preset changes and regime transitions over time.

## Running Locally

From the repo root:

```bash
cd reality-engine
# serve via any static server; for example (requires Node):
npx serve .
```

Then open the URL (e.g. `http://localhost:3000/reality-engine/`), press **Start**, and let it evolve.

Opening the HTML file directly via `file://` may break `fetch` due to browser security policies; use a local HTTP server instead.

## Deploying to GitHub Pages

1. Create a repository `reality-engine` (or similar) on GitHub.
2. Push this folder as the repo root.
3. In the repo’s **Settings → Pages**:
   - Source: `Deploy from a branch`
   - Branch: `main` (or `master`), folder `/ (root)`
4. Wait a minute for GitHub to publish, then visit:

```text
https://<your-username>.github.io/reality-engine/
```

Click **Start** to begin the simulation.

## Notes & Next Steps

This repository currently covers milestones M1–M4 (scaffold, data engine, audio, visuals). Next steps could include:

- Enriching the regime system and logging transitions as world events.
- Adding simple UI presets (Calm / Active / Deep Space) that tweak mappings.
- Visual cues for major anomalies (e.g., strong geomagnetic storm or market spike).
