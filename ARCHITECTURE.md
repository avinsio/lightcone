# Code tour

Follow a click on Transmit through these layers.

1. The interface in index.html and src/main.ts reads the endpoints, message and departure epoch. It snapshots a Flight with a random browser-generated ID. The preview refreshes on a slower cadence than rendering. A sent flight retains its original endpoints and solution.
2. src/physics.ts returns plain arrays in kilometres and durations in milliseconds. The fixed-point solver accepts a target function, so tests can substitute a synthetic trajectory. No Three.js objects enter physics.
3. src/storage.ts stores one IndexedDB record per ID. Writes resolve on transaction completion. The real-time mailbox derives status from the device clock and timestamps every time it opens. There is no background countdown. Imports recompute the route. Clearing site data erases messages. Local time and JSON can be edited, so the seal is purely a UI promise.
4. Playback is an affine clock. At every speed change, snapshot the displayed epoch and wall clock. The next frame adds elapsed wall time multiplied by the new rate. Pausing sets the effective slope to zero. This avoids integrating dropped frames. The seal check receives Date.now() separately.
5. src/scene.ts maps a dimensionless leg fraction to a bounded route. A static canvas holds stars, an orthographic Three.js pass renders bodies, and a foreground canvas handles reticles and diagrams. Only the chosen textures load into GPU memory. Meshes share a sphere and are reused from a finite body cache. The fragment shader brightens grazing angles for Earth and the wavefront. Without WebGL2 a clipped texture and radial shading replace the sphere.
6. The terminal uses explicit command branches and textContent. Sound is opt-in and synthesised locally. public/sw.js caches production resources. No message content is sent to a server.

## Engineering trade-offs

An offline snapshot keeps results reproducible and avoids querying Horizons at frame rate. A bounded data window prevents silent extrapolation. Renderer cost is capped by pixel ratio and a lower mobile resolution. Hidden documents skip frame work. The active scene and audio context live for the lifetime of the page. If embedding it in an SPA, add teardown for textures, materials, renderer, event listeners and audio context.
