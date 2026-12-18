import { BaryState, Body } from "astronomy-engine";
export const C = 299792.458,
  AU = 149597870.7,
  day = 86400000,
  year = 365.25 * day,
  LY = (C * year) / 1000;
export const planets = [
  "Sun",
  "Mercury",
  "Venus",
  "Earth",
  "Moon",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];
import data from "./missions.json";
const missions: Record<string, number[][]> = data;
export const craft = Object.keys(data);
export function pos(name: string, t: number) {
  if (Object.hasOwn(missions, name)) {
    const u = (t + 69184 - Date.UTC(2026, 0, 1)) / (2 * day),
      i = Math.floor(u),
      s = u - i,
      p = missions[name][i],
      q = missions[name][i + 1];
    if (!p || !q)
      throw Error(
        "Mission data covers 2026–27 only. Return to Now or choose a planet.",
      );
    return p
      .slice(0, 3)
      .map(
        (x, j) =>
          x +
          (q[j] - x) * s * s * (3 - 2 * s) +
          172800 * s * (1 - s) * ((1 - s) * p[j + 3] - s * q[j + 3]),
      );
  }
  const { x, y, z } = BaryState(name as Body, new Date(t));
  return [x * AU, y * AU, z * AU];
}
export const distance = (a: number[], b: number[]) =>
  Math.hypot(...a.map((x, i) => x - b[i]));
export function intercept(a: number[], target: (ms: number) => number[]) {
  let dt = 0;
  for (let i = 0; i < 16; i++) {
    const b = target(dt),
      next = (distance(a, b) * 1000) / C;
    if (Math.abs(dt - next) < 0.001) return { ms: next, b };
    dt = next;
  }
  throw Error("Interception failed");
}
export const stars: Record<string, number> = {
  "Proxima Centauri": 4.2465,
  "Alpha Centauri": 4.37,
  Sirius: 8.6,
  "Barnard’s Star": 5.96,
  Vega: 25,
  Betelgeuse: 550,
  Polaris: 447,
  "Galactic centre": 26000,
  "Andromeda Galaxy": 2500000,
};
export function route(from: string, to: string, t: number) {
  if (from === to) throw Error("Choose distinct endpoints");
  if (Object.hasOwn(stars, to)) {
    const km = stars[to] * LY,
      one = (km * 1000) / C,
      a = [0, 0, 0];
    return { a, b: [km, 0, 0], end: a, one, total: one * 2, km };
  }
  const a = pos(from, t),
    out = intercept(a, (d) => pos(to, t + d)),
    back = intercept(out.b, (d) => pos(from, t + out.ms + d));
  return {
    a,
    b: out.b,
    end: back.b,
    one: out.ms,
    total: out.ms + back.ms,
    km: (out.ms * C) / 1000,
  };
}
