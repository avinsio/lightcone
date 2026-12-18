import { route, planets, craft, stars } from "./physics";
export type Flight = ReturnType<typeof route> & {
  id: string;
  t: number;
  from: string;
  to: string;
  message: string;
  echo: boolean;
  lock: boolean;
  freq: string;
};
export const elapsed = (
  anchor: number,
  start: number,
  now: number,
  speed: number,
) => anchor + (now - start) * speed;
export function status(f: Flight, now: number) {
  const d = now - f.t;
  return d < 0
    ? "Scheduled"
    : now < f.t + f.one
      ? "In transit"
      : !f.echo
        ? "Arrived"
        : now < f.t + f.total
          ? "Returning"
          : "Returned";
}
export const sealed = (f: Flight, now: number) => f.lock && now < f.t + f.total;
export function validate(f: Flight) {
  if (
    !f ||
    typeof f.id !== "string" ||
    !/^LC-[A-F0-9]{12}$/.test(f.id) ||
    typeof f.message !== "string" ||
    f.message.length > 280 ||
    typeof f.echo !== "boolean" ||
    typeof f.lock !== "boolean" ||
    (f.lock && !f.echo) ||
    !Number.isFinite(f.t) ||
    Math.abs(f.t) > 8e12 ||
    !planets.includes(f.from) ||
    ![...planets, ...craft, ...Object.keys(stars)].includes(f.to) ||
    typeof f.freq !== "string"
  )
    throw Error("Invalid flight");
  return { ...f, ...route(f.from, f.to, f.t) };
}
export function db(op: "read" | "write" | "delete", rows: Flight[] = []) {
  return new Promise<Flight[]>((resolve, reject) => {
    const req = indexedDB.open("lightcone", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("signals", { keyPath: "id" });
    req.onerror = () => reject(Error("Local storage unavailable"));
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction(
          "signals",
          op === "read" ? "readonly" : "readwrite",
        ),
        store = tx.objectStore("signals");
      for (const row of rows)
        if (op === "delete") store.delete(row.id);
        else store.add(row);
      const result = store.getAll();
      tx.oncomplete = () => {
        db.close();
        resolve(result.result.sort((a, b) => b.t - a.t));
      };
      tx.onabort = () => {
        db.close();
        reject(Error("Storage failed or duplicate flight"));
      };
    };
  });
}
