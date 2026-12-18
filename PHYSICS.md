# From a position to an arrival

We compute in kilometres and milliseconds using JavaScript binary64 numbers. A Julian year is 365.25 days, one AU is 149,597,870.7 km, and one light-year is c times 31,557,600 seconds. The SI vacuum speed is exactly 299,792,458 m/s. S-band and optical carriers have different wavelengths but travel at c in vacuum.

## Interception

Let A be the barycentric sender position at t₀. Set Δ₀ = 0. Evaluate Δₙ₊₁ = 1000 ‖B(t₀ + Δₙ) − A‖₂ / 299792.458. Each evaluation sums the squared x, y and z differences under a square root. The first step is the stationary light time. A body moving away adds distance while the wave is travelling.

The reverse triangle inequality bounds the iteration's contraction factor by the maximum target speed divided by c. A target moving at 30 km/s shrinks timing errors by roughly four decimal places per iteration. The stop rule is a change below 0.001 ms, limited to 16 iterations. This is a numerical tolerance. JavaScript Date has millisecond resolution and model uncertainties dominate. Start the return from the intercept point at the reception epoch, targeting the moving original sender. Processing takes zero time. Both legs are straight in the common inertial approximation. Range in telemetry is the outgoing path length to interception.

## Positions and time

- [Astronomy Engine](https://github.com/cosinekitty/astronomy) BaryState supplies geometric, uncorrected equatorial J2000 vectors in AU relative to the solar-system barycentre. Dates use UTC as a proxy for UT1. The library handles its dynamical time conversion. No additional apparent-position correction is applied.
- [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/manual.html) vectors for -31, -32, -98 and -170 are bundled in src/missions.json. See scripts/horizons.py for the complete reproducible query. Frame is ICRF, barycentre 500@0, km and km/s. Treat EQJ and ICRF as aligned here. Approximate TDB by UTC + 69.184 s over 2026–27. A cubic Hermite curve matches both positions and velocities at two-day knots. The endpoint slopes are multiplied by 172800 seconds to convert them into derivatives with respect to the unit interpolation parameter. These predictions can change after manoeuvres. Trips needing a sample beyond coverage are unavailable.
- No Shapiro delay, plasma, atmosphere, occultation, finite body radius, antenna pointing, relativity, leap-second tracking or signal loss. This cannot be used for navigation. Historical light uses backward iteration from the receiver today. The radio-history experiment uses c times elapsed time.

## External checks

At JD 2461041.5 TDB (2026-01-01 00:00 TDB), tests/model.test.ts compares simultaneous geometric centre distances with independent Horizons vectors for 399, 301 and 10. Reproduce using scripts/horizons.py with those target IDs. Observed absolute range differences were about 11.4 km for the Moon and 185 km for the Sun. Regression bounds of 150 and 15,000 km allow for model error while catching unit or epoch mistakes. One epoch does not establish accuracy across dates. NASA's [mean Earth–Moon and Earth–Sun ranges](https://science.nasa.gov/moon/by-the-numbers/) imply about 1.28 and 499 seconds. Tests also check a linearly receding target with an analytic solution.

## Distant endpoints

The source is the solar neighbourhood. All local origins are co-located on this scale. A fixed route axis uses (0,0,0) and (D,0,0). An echo takes 2D/c. No proper motion, radial velocity, expansion or galaxy extent is modelled. These illustrative rounded distances in ly are configurable in src/physics.ts.

| Destination | ly |
|---|---:|
| Proxima Centauri | 4.2465 |
| Alpha Centauri A/B | 4.37 |
| Sirius | 8.6 |
| Barnard's Star | 5.96 |
| Vega | 25 |
| Betelgeuse | 550 |
| Polaris | 447 |
| Galactic centre | 26,000 |
| Andromeda | 2,500,000 |

See [NASA on the Alpha Centauri system](https://science.nasa.gov/sun/facts/), [SIMBAD stellar catalogue](https://simbad.cds.unistra.fr/simbad/sim-fid) and [NASA on M31](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/). Stellar estimates differ between catalogues, especially Betelgeuse and Polaris. The last digits do not imply measurement accuracy. Beyond Date range the display uses a Julian-year estimate.

## What the drawing means

The route is a schematic with enlarged globes, nominal spin periods, illustrative solar lighting, an artistic starting longitude and guide ellipses. The signal crosses the visible gap, while the wave radius is proportional to centre distance from a fixed emission point in route coordinates. Neither is a photon rest frame. The system plot uses projected heliocentric longitude, log(1 + radius / 50 million km) and schematic rings, with an off-scale marker for nonplanetary destinations. The space-time view collapses the route to one spatial dimension, freezes endpoint lines and plots the actual delay ratio for the hypothetical echo. Small transverse movements and return displacement are suppressed. Long playback clamps local orbital graphics to ±8 trillion ms from 1970. No screen coordinates enter the solver.
