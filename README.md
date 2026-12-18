# LIGHTCONE

A local astronomical messaging simulator. No real transmissions, account, database server or API key. Use Node 22.12+ or Node 24.

```sh
npm install
npm run dev
```

Open the address printed by Vite. For a reproducible build use npm ci, npm test, npm run build and npm run preview. The included dist/ is ready to serve over HTTP. Opening index.html via file:// will not load modules.

## First flight

1. Leave Earth and Moon selected, enter a message, enable Return signal and press Transmit. Watch the two legs in real time.
2. Select Mars, send again, choose 100× and try Wavefront. Drag to rotate or scroll to zoom. The crosshair follows the pulse. Space-time shows both possible legs. Jump pauses at the next reception. Reset pauses at emission. Now restores the device clock.
3. In Experiments, reframe for Proxima Centauri. Choose Now and Future self capsule. A year per second previews the journey. The mailbox stays sealed until the device date reaches the return date.
4. Use the calendar for UTC departures. Before launch the slider previews up to one day from now. After launch it spans the selected trip. The console estimates a new departure while telemetry tracks the last sent flight. The frequency is educational metadata only.
5. Press backtick and type help for the terminal. On narrow screens tap either bottom panel to expand it.

Data is local to the exact browser profile and origin, including port. Exports are plain JSON, including sealed text. Back up before changing hosts or clearing browser data. Import validates and recomputes flights, skipping existing IDs. Browser storage can be evicted. An offline production cache installs after a successful online visit where service workers are available. Reload once online before relying on it.

Read PHYSICS.md for assumptions, ARCHITECTURE.md for a code tour, DEPLOYMENT.md for Cloudflare Pages, ATTRIBUTION.md for sources and CONTRIBUTING.md for tests.
