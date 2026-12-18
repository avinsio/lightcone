import "./style.css";
import {
  createIcons,
  createElement,
  Orbit,
  Inbox,
  FlaskConical,
  VolumeX,
  Volume2,
  CircleHelp,
  Maximize,
  RadioTower,
  ArrowDownUp,
  Send,
  Activity,
  MoveUpRight,
  Waves,
  ChartNoAxesCombined,
  Focus,
  RotateCcw,
  SkipForward,
  CalendarClock,
  Crosshair,
  Grid3x3,
  Tags,
  Pause,
  Play,
} from "lucide";
import {
  route,
  planets,
  craft,
  stars,
  AU,
  LY,
  C,
  day,
  year,
  pos,
  distance,
} from "./physics";
import { db, Flight, elapsed, status, sealed, validate } from "./storage";
import { draw, fit, magnify } from "./scene";
createIcons({
  icons: {
    Orbit,
    Inbox,
    FlaskConical,
    VolumeX,
    CircleHelp,
    Maximize,
    RadioTower,
    ArrowDownUp,
    Send,
    Activity,
    MoveUpRight,
    Waves,
    ChartNoAxesCombined,
    Focus,
    RotateCcw,
    SkipForward,
    CalendarClock,
    Crosshair,
    Grid3x3,
    Tags,
  },
});
const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
const val = (id: string) => $(id).value;
const write = (id: string, s: string) => {
  if ($(id).textContent !== s) $(id).textContent = s;
};
const html = (id: string, s: string) => {
  if ($(id).innerHTML !== s) $(id).innerHTML = s;
};
const on = (id: string) => $(id).classList.contains("on");
const dialog = document.querySelector("dialog")!,
  output = document.querySelector("output")!;
let timer = 0;
function toast(s: string) {
  output.hidden = false;
  output.textContent = s;
  clearTimeout(timer);
  timer = window.setTimeout(() => (output.hidden = true), 3200);
}
window.onunhandledrejection = (e) => toast(String(e.reason));
function modal(name: string, body: string) {
  write("title", name);
  html("content", body);
  if (!dialog.open) dialog.showModal();
}
$("close").onclick = () => dialog.close();
const options = (label: string, list: string[]) =>
  '<optgroup label="' +
  label +
  '">' +
  list.map((n) => "<option>" + n + "</option>").join("") +
  "</optgroup>";
$("origin").innerHTML = options("Solar system", planets);
$("dest").innerHTML =
  $("origin").innerHTML +
  options("Spacecraft · 2026–27", craft) +
  options("Stars", Object.keys(stars).slice(0, -2)) +
  options("Galactic", Object.keys(stars).slice(-2));
$("origin").value = "Earth";
$("dest").value = "Moon";
const speeds = [1, 10, 100, 1000, 10000, 100000, 1000000, 86400, 31557600];
$("speed").innerHTML =
  speeds
    .map(
      (n, i) =>
        '<option value="' +
        n +
        '">' +
        (i === 7
          ? "Day / s"
          : i === 8
            ? "Year / s"
            : n.toLocaleString("en-US") + "×") +
        "</option>",
    )
    .join("") + '<option value="custom">Custom…</option>';
const num = (n: number) =>
  n > 1e12 ? n.toExponential(4) : Math.round(n).toLocaleString("en-US");
const stamp = (t: number) =>
  Math.abs(t) > 8.64e15
    ? "Year ≈ " + num(1970 + t / year)
    : new Date(t).toISOString().replace("T", " ").slice(0, 19) + " UTC";
const duration = (d: number) =>
  d >= year
    ? (d / year).toLocaleString("en-US", { maximumFractionDigits: 4 }) + " yr"
    : d >= day
      ? (d / day).toFixed(2) + " d"
      : d >= 36e5
        ? Math.floor(d / 36e5) + " h " + Math.floor((d % 36e5) / 60000) + " min"
        : d >= 60000
          ? Math.floor(d / 60000) +
            " min " +
            Math.floor((d % 60000) / 1000) +
            " s"
          : (d / 1000).toFixed(3) + " s";
const row = (name: string, v: string) =>
  '<div class="row"><span>' + name + "</span><span>" + v + "</span></div>";
let records: Flight[] = [],
  active: Flight | undefined,
  mode = "beam",
  speed = 1,
  playing = true,
  anchor = Date.now(),
  base = anchor,
  real = true,
  previous = "",
  last = 0,
  lastCalc = 0;
const clock = () =>
  real ? Date.now() : elapsed(anchor, base, Date.now(), playing ? speed : 0);
function seek(t: number, run = playing, rate = speed, live = false) {
  anchor = t;
  base = Date.now();
  speed = rate;
  playing = run;
  real = live;
  last = 0;
  $("play").replaceChildren(createElement(run ? Pause : Play));
  $("play").title = run ? "Pause" : "Resume";
  if (
    !Array.from(($("speed") as unknown as HTMLSelectElement).options).some(
      (o) => o.value === String(rate),
    )
  )
    $("speed").insertAdjacentHTML(
      "beforeend",
      '<option value="' + rate + '">' + rate + "×</option>",
    );
  $("speed").value = String(rate);
}
const present = () => seek(Date.now(), true, 1, true);
present();
function updateCount() {
  write("count", String(records.length));
}
db("read").then((rows) => {
  records = rows;
  updateCount();
  if (rows.length && !active) load(rows[0]);
});
function plan(t: number): Flight {
  const from = val("origin"),
    to = val("dest");
  return {
    ...route(from, to, t),
    from,
    to,
    t,
    id: "—",
    message: val("msg"),
    echo: $("echo").checked,
    lock: $("lock").checked,
    freq: val("freq"),
  };
}
let preview = plan(clock());
function load(f: Flight) {
  active = f;
  $("origin").value = f.from;
  $("dest").value = f.to;
  $("echo").checked = f.echo;
  $("lock").checked = f.lock;
  $("echo").disabled = f.lock;
  $("freq").value = f.freq;
  $("swap").disabled = !planets.includes(f.to);
  present();
  fit();
  dialog.close();
}
function change() {
  if (val("origin") === val("dest"))
    $("dest").value = val("origin") === "Earth" ? "Moon" : "Earth";
  active = undefined;
  lastCalc = 0;
  last = 0;
  fit();
  $("swap").disabled = !planets.includes(val("dest"));
  tone(530, 0.18, 960);
  try {
    preview = plan(clock());
  } catch (e) {
    toast(String(e));
    $("dest").value = val("origin") === "Earth" ? "Moon" : "Earth";
    change();
  }
}
$("origin").onchange = change;
$("dest").onchange = () => {
  if (val("origin") === val("dest"))
    $("origin").value = val("dest") === "Earth" ? "Moon" : "Earth";
  change();
};
$("swap").onclick = () => {
  const n = val("dest");
  $("dest").value = val("origin");
  $("origin").value = n;
  change();
};
$("lock").onchange = () => {
  if ($("lock").checked) $("echo").checked = true;
  $("echo").disabled = $("lock").checked;
  last = 0;
};
$("msg").oninput = () => write("length", val("msg").length + " / 280");
async function transmit() {
  const t = real ? Date.now() : clock();
  if (Math.abs(t) > 8e12) throw Error("Return to Now before sending");
  if ($("lock").checked && !real)
    throw Error("Select Now to seal a real-time capsule");
  const f = plan(t);
  f.id =
    "LC-" + crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
  active = f;
  previous = "";
  last = 0;
  tone(650, 0.32, 1450);
  $("msg").value = "";
  write("length", "0 / 280");
  if (innerWidth <= 850) {
    $("left").classList.add("fold");
    write("hideL", "+");
  }
  records = await db("write", [f]);
  updateCount();
}
$("send").onclick = transmit;
$("play").onclick = () => seek(clock(), !playing);
$("now").onclick = present;
$("reset").onclick = () => {
  seek(active?.t ?? Date.now(), false, 1);
  fit();
};
$("jump").onclick = () => {
  if (active)
    seek(
      Math.ceil(
        active.t +
          (clock() >= active.t + active.one && active.echo
            ? active.total
            : active.one),
      ),
      false,
    );
  else toast("Transmit a signal first");
};
$("scrub").oninput = () => {
  const f = active || preview;
  seek(
    active
      ? f.t + (Number(val("scrub")) / 10000) * (f.echo ? f.total : f.one)
      : Date.now() + (day * Number(val("scrub"))) / 10000,
    false,
  );
};
function setRate(n: number) {
  if (n > 0 && n <= 1e12) seek(clock(), true, n);
  else toast("Choose a positive speed up to 10¹²×");
}
$("speed").onchange = () => {
  const n = val("speed");
  $("speed").value = String(speed);
  setRate(
    Number(n === "custom" ? prompt("Seconds per second", String(speed)) : n),
  );
};
$("date").onclick = () => {
  modal(
    "Set simulation time",
    '<label>UTC date and time<input id="when" type="datetime-local" min="1800-01-01T00:00" max="2199-12-31T23:59" value="' +
      new Date(Math.min(7e12, Math.max(-5e12, clock())))
        .toISOString()
        .slice(0, 16) +
      '"></label><button id="set">Apply</button>',
  );
  $("set").onclick = () => {
    if (!$("when").checkValidity() || !val("when")) return;
    seek(Date.parse(val("when") + "Z"), false);
    dialog.close();
    change();
  };
};
for (const id of ["beam", "solar", "wave", "diagram"])
  $(id).onclick = () => {
    $(mode).classList.remove("on");
    mode = id;
    $(id).classList.add("on");
    fit();
  };
for (const id of ["track", "grid", "paths", "labels"])
  $(id).onclick = () => {
    $(id).classList.toggle("on");
  };
$("home").onclick = () => {
  fit();
  $("track").classList.remove("on");
};
$("plus").onclick = () => magnify(1.25);
$("minus").onclick = () => magnify(0.8);
$("full").onclick = () => {
  document.body.classList.toggle("wide");
};
$("sim").onclick = () => {
  document.body.classList.remove("wide");
  $("beam").click();
  dialog.close();
};
for (const [id, panel, other] of [
  ["hideL", "left", "right"],
  ["hideR", "right", "left"],
]) {
  const fold = () => {
    if (innerWidth <= 850) {
      $(other).classList.add("fold");
      write(other === "left" ? "hideL" : "hideR", "+");
    }
    write(id, $(panel).classList.toggle("fold") ? "+" : "−");
  };
  $(id).parentElement!.onclick = fold;
}
if (innerWidth <= 850) {
  $("left").classList.add("fold");
  $("right").classList.add("fold");
  write("hideL", "+");
  write("hideR", "+");
}
function frame(ts: number) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const t = clock();
  if (!active && Math.abs(t) > 8e12) {
    present();
    toast("Preview range exceeded. Returned to Now.");
    return;
  }
  if (!active && (!lastCalc || ts - lastCalc > 1000)) {
    try {
      preview = plan(t);
      lastCalc = ts;
    } catch {
      present();
      change();
      return;
    }
  }
  const f = active || preview,
    d = active ? Math.max(0, t - f.t) : 0,
    back = !!active && f.echo && t >= f.t + f.one,
    len = back ? f.total - f.one : f.one,
    spent =
      active && t >= f.t + (back ? f.total : f.one)
        ? len
        : Math.max(0, Math.min(len, back ? d - f.one : d)),
    p = spent / len;
  const state = active ? status(f, t) : "Standby";
  if (previous !== state) {
    if (["Arrived", "Returned", "Returning"].includes(state))
      tone(1180, 0.35, 720);
    previous = state;
    last = 0;
  }
  if (!last || ts - last > 100) {
    last = ts;
    write("utc", stamp(t));
    write("live", real ? "REAL TIME" : playing ? speed + "× SIM" : "PAUSED");
    write(
      "status",
      "●  " +
        (state === "Returned" && f.from === "Earth" && f.to === "Mars"
          ? "MARS ACK RECEIVED"
          : state.toUpperCase()),
    );
    html(
      "range",
      '<div class="caption">Signal distance</div><big>' +
        num(f.km) +
        ' <span>km</span></big><div class="caption">' +
        (f.km / AU).toPrecision(4) +
        " AU</div>",
    );
    html(
      "stats",
      row("One-way delay", duration(f.one)) +
        row("Round trip", duration(f.total)) +
        row("Velocity", "299,792.458 km/s"),
    );
    html(
      "signal",
      '<div class="caption">' +
        (back ? "Return" : "Signal") +
        ' progress</div><progress max="1" value="' +
        p +
        '"></progress>' +
        row("Travelled", num((spent * C) / 1000) + " km") +
        row("Remaining", num(((len - spent) * C) / 1000) + " km") +
        row("Time left", duration(len - spent)) +
        row("Progress", (p * 100).toFixed(2) + "%"),
    );
    const deep = Object.hasOwn(stars, f.to);
    $("solar").title = deep ? "Interstellar distance scale" : "Solar system";
    let next = f,
      valid = true;
    try {
      if (active && Math.abs(t) < 8e12) next = plan(t);
      else if (active) valid = false;
    } catch {
      valid = false;
    }
    write(
      "estimate",
      !valid
        ? "Select Now for another flight"
        : ($("echo").checked ? "Return" : "Arrival") +
            " · " +
            stamp(
              (active ? t : next.t) +
                ($("echo").checked ? next.total : next.one),
            ).replace(" UTC", "Z"),
    );
    write(
      "more",
      [
        f.id + " · " + f.from + " → " + f.to,
        f.freq,
        "Start " + stamp(f.t),
        "Arrival " + stamp(f.t + f.one),
        "Echo " + stamp(f.t + f.total),
        "Elapsed " + duration(d),
        (f.km / LY).toPrecision(6) + " ly",
        deep
          ? "Static catalogue estimate"
          : craft.includes(f.to)
            ? "JPL Horizons + Astronomy Engine"
            : "Astronomy Engine · moving target",
        deep ? "Route axis (km)" : "Barycentric EQJ (km)",
        "Start XYZ " + f.a.map(num).join(" / "),
        "Intercept XYZ " + f.b.map(num).join(" / "),
      ].join("\n"),
    );
    if (!active && real) $("scrub").value = "0";
    if (active)
      $("scrub").value = String((10000 * d) / (f.echo ? f.total : f.one));
    if (dialog.open && $("entries")) refreshMail();
  }
  draw({
    from: f.from,
    to: f.to,
    p,
    back,
    t: Math.min(8e12, Math.max(-8e12, t)),
    active: !!active,
    mode,
    grid: on("grid"),
    paths: on("paths"),
    labels: on("labels"),
    follow: on("track"),
    ratio: f.total / f.one,
    delay: duration(f.one),
  });
}
requestAnimationFrame(frame);
let audio: AudioContext | undefined;
function tone(hz: number, d = 0.045, end = hz) {
  if (!audio || !on("sound")) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  g.gain.value = 0.038;
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + d);
}
$("sound").onclick = () => {
  audio ??= new AudioContext();
  audio.resume();
  const yes = $("sound").classList.toggle("on");
  $("sound").replaceChildren(createElement(yes ? Volume2 : VolumeX));
  $("sound").title = yes ? "Mute" : "Sound off";
  tone(80, 1.5, 46);
};
document.addEventListener("click", (e) => {
  if ((e.target as Element).closest("button")) tone(920);
});
function refreshMail() {
  records.forEach((f, i) => {
    if ($("entry" + i))
      write(
        "entry" + i,
        [
          f.from + " → " + f.to + " · " + status(f, Date.now()),
          f.id + " · " + num(f.km) + " km",
          "Sent " + stamp(f.t),
          "Arrival " + stamp(f.t + f.one),
          f.echo ? "Return " + stamp(f.t + f.total) : "",
          sealed(f, Date.now())
            ? "Sealed until return"
            : f.message || "(empty pulse)",
          f.from === "Earth" &&
          f.to === "Mars" &&
          f.echo &&
          status(f, Date.now()) === "Returned"
            ? "Mars ACK · message received"
            : "",
        ]
          .filter(Boolean)
          .join("\n"),
      );
  });
}
function mailbox() {
  modal(
    "Cosmic mailbox",
    'Device clock · local storage only. Clearing site data removes messages. Capsules use the honour system. Exports include plaintext.<p><button id="export">Export JSON</button><button id="import">Import JSON</button><input hidden type="file" accept=".json" id="file"></p><div id="entries">' +
      (records
        .map(
          (_, i) =>
            '<hr><div class="entry" id="entry' +
            i +
            '"></div><button id="open' +
            i +
            '">Track</button><button id="del' +
            i +
            '">Delete</button>',
        )
        .join("") || "No transmissions yet.") +
      "</div>",
  );
  refreshMail();
  records.forEach((f, i) => {
    $("open" + i).onclick = () => load(f);
    $("del" + i).onclick = async () => {
      if (confirm("Delete this message?")) {
        records = await db("delete", [f]);
        if (active?.id === f.id) change();
        updateCount();
        mailbox();
      }
    };
  });
  $("export").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(records, null, 2)], {
        type: "application/json",
      }),
    );
    a.download = "lightcone.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("import").onclick = () => $("file").click();
  $("file").onchange = async () => {
    try {
      const file = $("file").files![0];
      if (!file) return;
      if (file.size > 1e7) throw Error("10 MB limit");
      const rows = JSON.parse(await file.text());
      if (!Array.isArray(rows) || rows.length > 5000)
        throw Error("Invalid archive");
      records = await db(
        "write",
        rows.map(validate).filter((f) => !records.some((r) => r.id === f.id)),
      );
      updateCount();
      mailbox();
    } catch (e) {
      alert("Import rejected. " + e);
    }
  };
}
$("mail").onclick = mailbox;
$("info").onclick = () =>
  modal(
    "How Lightcone works",
    `
<h3>One second, 299,792.458 km</h3>
This simulator sends no radio waves. Frequency changes wavelength (λ = c/f), never the vacuum speed. Audio is instrument feedback.
<p>At emission we fix the sender’s barycentric position. Starting at Δt = 0, repeat Δt ← ‖receiver(t + Δt) − sender(t)‖ / c until the change is under 1 μs. The receiver moves much slower than light, so this converges quickly. At arrival we start over for the echo.</p>
<h3>Reading the displays</h3>
Planet sizes, lighting and orbit guides are illustrative. The beam spans the visible gap. The wave expands from the emission centre. The system view compresses orbital radii. Choose a star and open System for a logarithmic distance ladder. In space-time, read upward for later events and across for distance. Vertical lines represent fixed endpoints in this simplified diagram. The two sloping rays bound the future light cone. Drag to rotate the route or scroll to zoom.
<h3>Models and limits</h3>
<a href="https://github.com/cosinekitty/astronomy">Astronomy Engine</a> supplies geometric EQJ barycentric vectors using UTC input. Spacecraft use cached <a href="https://ssd.jpl.nasa.gov/horizons/">JPL Horizons</a> samples every two days for 2026–27, with cubic interpolation. Stars and galaxies use rounded static distances from the solar neighbourhood. No proper motion, relativity, atmosphere, obstruction or processing delay. Distant dates are approximate.
<p>Playback affects the screen. Mailbox delivery always uses the device clock. Use Now before sealing a capsule. Messages stay in this browser. Back up via Mailbox.</p>
Maps © <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Press the backtick key for the terminal.`,
  );
function experiment() {
  const f = active || preview;
  let past = Date.now() - f.one;
  if (!Object.hasOwn(stars, f.to))
    try {
      const observer = pos(f.from, Date.now());
      for (let i = 0; i < 6; i++)
        past = Date.now() - (1000 * distance(observer, pos(f.to, past))) / C;
    } catch {
      past = NaN;
    }
  modal(
    "Experiments",
    `<h3>${f.from} → ${f.to}</h3>Constant speed over the same path length
 ${[0.0014, 0.25, 17, C * 0.01, C * 0.1, C].map((v, i) => row(["Walk · 1.4 m/s", "Aircraft · 900 km/h", "Probe · 17 km/s", "0.01 c", "0.1 c", "Light"][i], duration((f.km * 1000) / v))).join("")}
 <h3>Light from the past</h3>Light received now left ${f.to} around ${isFinite(past) ? stamp(past) : "an epoch outside mission coverage"}.
 <h3>Scale explorer</h3>Choose a destination to reframe the route from Earth.<p id="choices"></p>
 <h3>Radio history</h3><label>Hypothetical Earth broadcast<input type="date" id="history" value="1977-09-05" max="${new Date().toISOString().slice(0, 10)}"></label><p id="radius"></p><canvas style="position:static;width:100%;height:auto" id="radio" width="450" height="110"></canvas>
 <h3>Mars conversation</h3>Send your typed message and wait for a local automatic acknowledgement. Accelerate playback to preview its return.<button id="mars">Send to Mars and request ACK</button>`,
  );
  for (const n of [
    "Moon",
    "Mars",
    "Neptune",
    "Proxima Centauri",
    "Vega",
    "Galactic centre",
    "Andromeda Galaxy",
  ]) {
    const b = document.createElement("button");
    b.textContent = n;
    $("choices").append(b);
    b.onclick = () => {
      dialog.close();
      $("origin").value = "Earth";
      $("dest").value = n;
      $("beam").click();
      change();
    };
  }
  $("mars").onclick = () => {
    dialog.close();
    present();
    $("origin").value = "Earth";
    $("dest").value = "Mars";
    $("echo").checked = true;
    $("lock").checked = false;
    $("echo").disabled = false;
    change();
    transmit();
  };
  function radio() {
    const r = (Date.now() - Date.parse(val("history"))) / year;
    const g = ($("radio") as unknown as HTMLCanvasElement).getContext("2d")!;
    g.clearRect(0, 0, 450, 110);
    if (!(r >= 0)) return write("radius", "Choose a past date");
    write(
      "radius",
      "Radius today ≈ " + r.toFixed(3) + " ly · logarithmic distance",
    );
    const x = (v: number) =>
      10 + (425 * Math.log1p(v)) / Math.log1p(Math.max(100, r));
    g.fillStyle = "#59dfed33";
    g.fillRect(10, 46, x(r) - 10, 14);
    g.fillStyle = "#ffa840";
    g.fillRect(x(r), 37, 2, 32);
    [0, 4.2465, 8.6, 25, 100].forEach((v, i) => {
      g.fillStyle = "white";
      g.fillRect(x(v), 48, 2, 10);
      g.font = "11px monospace";
      g.textAlign = i === 0 ? "left" : i === 4 ? "right" : "center";
      g.fillText(
        ["Earth", "Proxima", "Sirius", "Vega", "100 ly"][i],
        x(v),
        i % 2 ? 28 : 84,
      );
    });
  }
  $("history").oninput = radio;
  radio();
}
$("lab").onclick = experiment;
document.onkeydown = (e) => {
  if (
    e.key !== "`" ||
    dialog.open ||
    ["INPUT", "TEXTAREA"].includes((e.target as Element).tagName)
  )
    return;
  e.preventDefault();
  modal(
    "Terminal",
    '<pre id="log">Type help</pre><input id="cmd" aria-label="Command">',
  );
  $("cmd").focus();
  $("cmd").onkeydown = (k) => {
    if (k.key !== "Enter") return;
    const raw = val("cmd").trim(),
      [op, arg, b] = raw.toLowerCase().split(/\s+/),
      body = (s: string) => planets.find((n) => n.toLowerCase() === s);
    let out = "OK";
    $("cmd").value = "";
    try {
      if (op === "help")
        out =
          'observe mars · distance earth mars · transmit "hello" · speed 1000 · follow signal · grid on · orbits off · time now · clear';
      else if (op === "observe" && body(arg)) {
        $("dest").value = body(arg)!;
        $("dest").dispatchEvent(new Event("change"));
        $("beam").click();
      } else if (op === "distance" && body(arg) && body(b))
        out = num(route(body(arg)!, body(b)!, clock()).km) + " km";
      else if (/^transmit ".{1,280}"$/i.test(raw)) {
        $("msg").value = raw.slice(10, -1);
        transmit();
      } else if (op === "speed" && Number(arg) > 0 && Number(arg) <= 1e12)
        setRate(Number(arg));
      else if (raw === "follow signal") $("track").classList.add("on");
      else if (["grid", "orbits"].includes(op) && ["on", "off"].includes(arg))
        $(op === "grid" ? op : "paths").classList.toggle("on", arg === "on");
      else if (raw === "time now") present();
      else if (op === "clear") return write("log", "");
      else out = "Unknown command. Type help.";
    } catch (e) {
      out = String(e);
    }
    $("log").textContent += "\n> " + raw + "\n" + out;
    $("cmd").scrollIntoView();
  };
};
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() => toast("Offline cache unavailable"));
