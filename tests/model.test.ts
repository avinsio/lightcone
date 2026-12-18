import { it, expect } from "vitest";
import { C, AU, LY, route, intercept } from "../src/physics";
const t = Date.UTC(2026, 11, 18);
it("vacuum units", () => {
  expect(AU / C).toBeCloseTo(499.005, 3);
  expect(LY / C).toBeCloseTo(31557600, 6);
});
it("Moon", () => expect(route("Earth", "Moon", t).one).toBeCloseTo(1282, -2));
it("Sun", () =>
  expect(Math.abs(route("Earth", "Sun", t).one / 1000 - 499)).toBeLessThan(10));
it("receding target", () =>
  expect(intercept([0], (d) => [C + (C * d) / 10000]).ms).toBeCloseTo(
    1000 / 0.9,
    3,
  ));
it("independent return", () => {
  const r = route("Earth", "Mars", t);
  expect(r.total).not.toBe(2 * r.one);
  expect(r.total - r.one).toBeCloseTo(
    (Math.hypot(...r.end.map((x, i) => x - r.b[i])) * 1000) / C,
    5,
  );
});
it("reject same", () => expect(() => route("Earth", "Earth", t)).toThrow());
import "fake-indexeddb/auto";
import { elapsed, db, sealed, status, validate } from "../src/storage";
const f = {
  ...route("Earth", "Moon", t),
  from: "Earth",
  to: "Moon",
  t,
  message: "test",
  lock: true,
  echo: true,
  id: "LC-123456ABCDEF",
  freq: "S",
};
it("speed and pause", () => {
  expect(elapsed(1, 10, 20, 100)).toBe(1001);
  expect(elapsed(1, 10, 20, 0)).toBe(1);
});
it("reopen and unlock by wall time", async () => {
  await db("write", [f]);
  const [saved] = await db("read");
  expect(saved).toEqual(f);
  expect(status(saved, t + 1500)).toBe("Returning");
  expect(sealed(saved, t + 1500)).toBe(true);
  expect(sealed(saved, t + 3000)).toBe(false);
  await db("delete", [saved]);
  expect(await db("read")).toEqual([]);
});
it("invalid imports", () => expect(() => validate({ ...f, t: NaN })).toThrow());
it("stellar delay", () =>
  expect(route("Earth", "Proxima Centauri", t).one / 31557600000).toBeCloseTo(
    4.2465,
  ));
it("Voyager", () =>
  expect(route("Earth", "Voyager 1", t).km / AU).toBeGreaterThan(160));
import { pos, distance } from "../src/physics";
it("JPL Horizons geometric ranges, JD 2461041.5 TDB", () => {
  const epoch = Date.UTC(2026, 0, 1) - 69184;
  const earth = [-26531002.41556548, 132064399.5462592, 57268703.37495859];
  const moon = [-26386676.68807356, 132353983.7038041, 57428862.29796027];
  const sun = [-458863.9674035421, -767304.103760174, -311195.5872581376];
  for (const [n, v, tol] of [
    ["Moon", moon, 150],
    ["Sun", sun, 15000],
  ] as const) {
    const residual = Math.abs(
      distance(pos("Earth", epoch), pos(n, epoch)) - distance(earth, v),
    );
    console.log(n, residual, "km");
    expect(residual).toBeLessThan(tol);
  }
});
it("stellar arrival at the recorded timestamp", () => {
  const star = {
    ...f,
    to: "Proxima Centauri",
    ...route("Earth", "Proxima Centauri", t),
  };
  expect(status(star, t + star.one)).toBe("Returning");
  expect(status(star, t + star.total)).toBe("Returned");
  expect(status({ ...star, echo: false }, t + star.one)).toBe("Arrived");
});
