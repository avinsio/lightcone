# lightcone

a browser-based space communication simulator that lets you send messages between celestial bodies and observe how long they take to travel at the speed of light.

built with typescript, three.js, webgl and astronomy engine.

## running locally

requires node.js 22.12+ or 24.

```sh
npm install
npm run dev
```

## features

- real-time and accelerated simulation
- planetary positions and orbital calculations
- one-way and round-trip communication delays
- signal tracking and expanding wavefronts
- interactive space-time diagrams
- interstellar and intergalactic destinations
- personal time capsules
- local message storage
- built-in developer terminal

## how it works

the speed of light in a vacuum is exactly 299,792.458 km/s.

since planets move while a signal is travelling, the simulator calculates the predicted position of the destination at the time of arrival. the return journey is calculated independently.

for distant stars and galaxies, approximate catalogue distances are used.

## controls

- drag to rotate the view
- scroll to zoom
- use the timeline to move through a transmission
- select the crosshair to follow a signal
- press the backtick key to open the terminal and type `help`

## storage

messages are stored locally using indexeddb. you can export and import them as json.

time capsules follow your device's clock, regardless of the simulation speed. they aren't encrypted or tamper-proof.

everything runs in the browser. no backend, authentication or api keys are required.

## development

```sh
npm ci 
npm test
npm run build
npm run preview
```

## documentation

- [physics](PHYSICS.md)
- [architecture](ARCHITECTURE.md)
- [deployment](DEPLOYMENT.md)
- [sources and credits](ATTRIBUTION.md)
- [contributing](CONTRIBUTING.md)
