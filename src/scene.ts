import * as T from "three";
import { pos, planets, craft, stars, day } from "./physics";
const el = (id: string) => document.getElementById(id) as HTMLCanvasElement;
const hud = el("hud"),
  ctx = hud.getContext("2d")!,
  sky = el("stars"),
  gl = el("gl");
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 10000);
cam.position.z = 5000;
const renderer = gl.getContext("webgl2")
  ? new T.WebGLRenderer({ canvas: gl, alpha: true, antialias: true })
  : null;
scene.add(new T.AmbientLight(0xffffff, 0.14));
const sun = new T.DirectionalLight(0xfffaff, 3.4);
sun.position.set(5, 3, 2);
scene.add(sun);
const geo = new T.SphereGeometry(1, 80, 48),
  loader = new T.TextureLoader(),
  cache = new Map<string, T.Group>();
const maps: Record<string, string> = {
  Earth: "earth_daymap",
  Venus: "venus_atmosphere",
};
const rotation = [
  25, 58.65, -243, 0.99727, 27.32, 1.026, 0.414, 0.444, -0.718, 0.671, -6.39,
];
function texture(name: string) {
  const t = loader.load("/" + name + ".jpg");
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function shell(color: string, power: number) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color(color) }, p: { value: power } },
    vertexShader:
      "varying float z;void main(){z=abs((normalMatrix*normal).z/length(normalMatrix*normal));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "uniform vec3 tint;uniform float p;varying float z;void main(){gl_FragColor=vec4(tint,.035+.56*pow(1.-z,p));}",
  });
}
const bubble = new T.Mesh(geo, shell("#ffb14b", 4));
scene.add(bubble);
function globe(n: string, x: number, y: number, r: number, t: number) {
  let g = cache.get(n);
  const i = planets.indexOf(n);
  if (!g) {
    g = new T.Group();
    cache.set(n, g);
    scene.add(g);
    const tex = i >= 0 && i < 10 ? texture(maps[n] || n.toLowerCase()) : null;
    const mat =
      n === "Sun" || i < 0
        ? new T.MeshBasicMaterial({
            map: tex,
            color: tex ? "white" : "#ffdbac",
          })
        : new T.MeshPhongMaterial({
            map: tex,
            color: tex ? "white" : "#bcaaa0",
            shininess: 4,
            specular: 0x08090a,
          });
    g.add(new T.Mesh(geo, mat));
    if (n === "Earth") {
      const clouds = new T.Mesh(
        geo,
        new T.MeshLambertMaterial({
          alphaMap: texture("earth_clouds"),
          transparent: true,
        }),
      );
      clouds.scale.setScalar(1.006);
      g.add(clouds);
      const rim = new T.Mesh(geo, shell("#57b7ff", 3));
      rim.scale.setScalar(1.013);
      g.add(rim);
    }
    if (n === "Saturn") {
      const ring = new T.Mesh(
        new T.RingGeometry(1.25, 2, 100),
        new T.MeshBasicMaterial({
          color: 0xc2ad8a,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.67,
        }),
      );
      ring.rotation.x = 1.3;
      g.add(ring);
    }
  }
  g.visible = true;
  g.position.set(x, -y, 0);
  g.scale.setScalar(r);
  g.rotation.z = n === "Earth" ? -0.32 : 0.18;
  g.rotation.x = 0.16;
  g.children[0].rotation.y =
    -1.9 + 2 * Math.PI * ((t / day / (rotation[i] || 1)) % 1);
  if (n === "Earth") g.children[1].rotation.y = g.children[0].rotation.y + 0.15;
}
let w = 0,
  h = 0,
  angle = 0,
  tilt = 0,
  zoom = 1,
  target = 1,
  pan = 0,
  reveal = 1;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
export function fit() {
  angle = tilt = 0;
  target = 1;
  reveal = reduced ? 1 : 0;
}
export function magnify(f: number) {
  target = Math.max(0.18, Math.min(8, target * f));
}
hud.onwheel = (e) => {
  e.preventDefault();
  magnify(Math.exp(-e.deltaY * 0.001));
};
hud.onpointerdown = (e) => hud.setPointerCapture(e.pointerId);
hud.onpointermove = (e) => {
  if (hud.hasPointerCapture(e.pointerId)) {
    angle += e.movementX * 0.007;
    tilt += e.movementY * 0.007;
  }
};
function resize() {
  w = hud.clientWidth;
  h = hud.clientHeight;
  const d = Math.min(devicePixelRatio, w < 850 ? 1 : 1.75);
  for (const c of [hud, sky]) {
    c.width = w * d;
    c.height = h * d;
    c.getContext("2d")!.scale(d, d);
  }
  renderer?.setPixelRatio(d);
  renderer?.setSize(w, h, false);
  Object.assign(cam, { left: 0, right: w, top: 0, bottom: -h });
  cam.updateProjectionMatrix();
  const s = sky.getContext("2d")!;
  for (let i = 0; i < (w * h) / 470; i++) {
    const x = Math.random() * w,
      y = Math.random() * h,
      r = Math.random() ** 6;
    s.fillStyle = "rgba(202,222,255," + (0.12 + Math.random() * 0.69) + ")";
    s.beginPath();
    s.arc(x, y, 0.32 + r * 0.77, 0, 7);
    s.fill();
    if (r > 0.96) {
      s.fillStyle = "#71adff18";
      s.fillRect(x - 4, y, 8, 1);
      s.fillRect(x, y - 4, 1, 8);
    }
  }
}
const amber = "#ffb451",
  cyan = "#69e4ee",
  white = "#e6f0fa",
  dim = "#95a6ba";
function line(
  x: number,
  y: number,
  X: number,
  Y: number,
  c: string,
  d: number[] = [],
) {
  ctx.strokeStyle = c;
  ctx.setLineDash(d);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(X, Y);
  ctx.stroke();
  ctx.setLineDash([]);
}
function dot(x: number, y: number, r: number, c: string, fill = true) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = ctx.strokeStyle = c;
  fill ? ctx.fill() : ctx.stroke();
}
function text(s: string, x: number, y: number, c = white, size = 11) {
  ctx.fillStyle = c;
  ctx.font = size + 'px "IBM Plex Mono",monospace';
  ctx.textAlign = "center";
  ctx.fillText(s, x, y);
}
function body(
  n: string,
  x: number,
  y: number,
  r: number,
  t: number,
  labels: boolean,
  tag: string,
) {
  const earth = n === "Earth",
    color = earth ? "#459dff" : n === "Moon" ? "#d5d7e0" : "#ffad62";
  const glow = ctx.createRadialGradient(x, y, r * 0.96, x, y, r * 1.55);
  glow.addColorStop(0, color + (earth ? "88" : "31"));
  glow.addColorStop(0.24, color + "17");
  glow.addColorStop(1, color + "00");

  if (craft.includes(n)) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 47, r / 47);
    ctx.rotate(-0.5);
    ctx.fillStyle = "#ceb077";
    ctx.fillRect(-12, -13, 24, 26);
    for (const sign of [-1, 1]) {
      ctx.fillStyle = "#40648e";
      ctx.fillRect(14 * sign, -10, 32 * sign, 20);
      for (let j = 14; j <= 46; j += 8)
        line(j * sign, -10, j * sign, 10, white);
      line(sign * 14, 0, sign * 46, 0, white);
    }
    dot(0, 0, 10, "#d4dee5");
    dot(-2, -3, 3, "#60666d");
    ctx.restore();
  } else if (n === "Andromeda Galaxy" || n === "Galactic centre") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5);
    ctx.scale(1.6, 0.52);
    for (let i = 0; i < 1250; i++) {
      const a = i * 2.4,
        d = r * (i / 1250) ** 1.6;
      dot(
        d * Math.cos(a),
        d * Math.sin(a),
        1,
        i < 300 ? "#ffdfb86a" : "#b9d9ff5a",
      );
    }
    ctx.restore();
  } else if (renderer) globe(n, x, y, r, t);
  else {
    const img = (
      cache.get(n)?.children[0] as T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>
    )?.material.map?.image as HTMLImageElement;
    globe(n, x, y, r, t);
    ctx.save();
    dot(x, y, r, color);
    ctx.clip();
    if (img?.width) ctx.drawImage(img, x - r * 2, y - r, 4 * r, 2 * r);
    const shade = ctx.createRadialGradient(
      x + r * 0.6,
      y - r * 0.4,
      0,
      x + r * 0.6,
      y - r * 0.4,
      r * 1.5,
    );
    shade.addColorStop(0, "#0000");
    shade.addColorStop(1, "#020512fa");
    ctx.fillStyle = shade;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.rect(x - r * 2, y - r * 2, r * 4, r * 4);
  ctx.clip("evenodd");
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  ctx.restore();
  if (labels) {
    const k = tag === "ORIGIN" ? cyan : amber;
    text(
      n.length > 8 ? n.toUpperCase() : n.toUpperCase().split("").join(" "),
      x,
      y + r + 30,
      white,
      13,
    );
    text(tag, x, y + r + 48, k, 10);
  }
}
export type Frame = {
  from: string;
  to: string;
  t: number;
  p: number;
  back: boolean;
  active: boolean;
  mode: string;
  grid: boolean;
  paths: boolean;
  labels: boolean;
  follow: boolean;
  ratio: number;
  delay: string;
};
export function draw(f: Frame) {
  if (w !== hud.clientWidth || h !== hud.clientHeight) resize();
  ctx.clearRect(0, 0, w, h);
  cache.forEach((g) => (g.visible = false));
  bubble.visible = false;
  zoom += (target - zoom) * (reduced ? 1 : 0.16);
  reveal += (1 - reveal) * 0.12;
  const mobile = w <= 850,
    W = mobile
      ? w
      : w - 2 * (document.getElementById("left")!.offsetWidth + w * 0.02),
    cx = w / 2,
    cy = h * 0.46;
  if (f.grid)
    for (let j = -50; j < 50; j++) {
      line(cx + j * 40, 0, cx + j * 40, h, "#84d6fd16");
      line(0, cy + j * 40, w, cy + j * 40, "#84d6fd16");
    }
  const s = Math.min(W * 0.6, h * 0.62) * zoom,
    a = angle - 0.36,
    dx = s * Math.cos(a) * Math.cos(tilt),
    dy = s * Math.sin(a);
  const p = f.back ? 1 - f.p : f.p;
  pan += ((f.follow ? 0.58 - p : 0) - pan) * (reduced ? 1 : 0.1);
  const x = cx + dx * (pan - 0.44),
    y = cy + dy * (pan - 0.44),
    X = x + dx,
    Y = y + dy;
  const R = s * 0.265,
    r = R * (f.to === "Moon" ? 0.35 : 0.61) * reveal;
  if (f.mode === "diagram") {
    const u = Math.min(W * 0.31, h * 0.29) * zoom,
      l = cx - u / 2,
      b = cy + u;
    line(cx - 1.2 * u, b, cx + 1.2 * u, b, dim);
    line(l, b, l, b - 2.25 * u, cyan);
    line(l + u, b, l + u, b - 2.23 * u, dim, [4, 5]);
    line(l, b, l - u, b - u, "#efa84e70");
    line(l, b, l + u, b - u, amber);
    line(l + u, b - u, l, b - u * f.ratio, amber, [5, 4]);
    text("TIME ↑", l, b - u * 2.32);
    text("SPACE →", cx, b + 42);
    text(f.from, l, b + 19, cyan);
    text(f.to, l + u, b + 19);
    text("Receive", l + u, b - u - 14, amber);
    text("Echo", l - 30, b - u * f.ratio);
    dot(l, b, 4, cyan);
    dot(l + u, b - u, 4, amber);
    dot(l, b - u * f.ratio, 4, amber);
    dot(l + p * u, b - u * (f.back ? 1 + (f.ratio - 1) * f.p : p), 6, white);
    text("Equal scales • dashed path = possible reply", cx, h - 97, dim, 10);
  } else if (f.mode === "solar") {
    system(f, cx, cy, Math.min(W, h) * 0.38 * zoom, p);
  } else {
    if (f.paths) {
      ctx.strokeStyle = "#b1cae34a";
      ctx.beginPath();
      ctx.ellipse(x, y, s, s * 0.74, a, 0, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, s * 1.7, s * 0.24, -0.32, 0, 7);
      ctx.stroke();
    }
    const ox = f.back ? X : x,
      oy = f.back ? Y : y;
    if (f.mode === "wave") {
      const radius = Math.max(0.001, f.p * s);
      bubble.visible = true;
      bubble.position.set(ox, -oy, 0);
      bubble.scale.setScalar(radius);
      dot(ox, oy, radius, amber, false);
    }
    line(x, y, X, Y, amber, [5, 6]);
    const dist = Math.hypot(dx, dy) || 1;
    const k = R / dist,
      K = r / dist;

    for (const [n, b, c, d, tag] of [
      [f.from, x, y, R, "ORIGIN"],
      [f.to, X, Y, r, "DESTINATION"],
    ] as const) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      dot(b, c, d, "black");
      ctx.restore();
      body(n, b, c, d, f.t, f.labels, tag);
    }
    if (f.labels && dist > R + r + 85)
      text(f.delay, x + dx * 0.61, y + dy * 0.61 - 17, amber, 12);
    const q = k + (1 - k - K) * p;
    if (dist > R + r) {
      dot(x + dx * k, y + dy * k, 4, cyan);
      dot(x + dx * (1 - K), y + dy * (1 - K), 4, amber);
      if (f.active) {
        ctx.shadowBlur = 16;
        ctx.shadowColor = amber;
        line(
          ox + (f.back ? -1 : 1) * dx * (f.back ? K : k),
          oy + (f.back ? -1 : 1) * dy * (f.back ? K : k),
          x + dx * q,
          y + dy * q,
          amber,
        );
        dot(x + dx * q, y + dy * q, 6, "white");
        ctx.shadowBlur = 0;
      }
    }
    text(
      !planets.includes(f.to) && !craft.includes(f.to)
        ? "STATIC DISTANCE   /   " + f.delay + " AT c"
        : "COMPRESSED SCALE   /   DRAG TO ROTATE",
      cx,
      h - (mobile ? 118 : 94),
      dim,
      10,
    );
  }
  renderer?.render(scene, cam);
}
let epoch = NaN,
  points: number[][] = [];
function system(f: Frame, x: number, y: number, r: number, p: number) {
  if (Object.hasOwn(stars, f.to)) {
    const sorted = Object.entries(stars).sort((a, b) => a[1] - b[1]);
    const scale = (ly: number) =>
      (r * 2 * Math.log1p(ly)) / Math.log1p(stars["Andromeda Galaxy"]);
    const start = x - r;
    line(start, y, x + r, y, dim);
    dot(start, y, 5, cyan);
    if (f.labels) text("Sun", start, y - 18, cyan);
    sorted.forEach(([n, ly], i) => {
      const u = start + scale(ly),
        v = y + (i % 2 ? 1 : -1) * r * (0.22 + 0.17 * Math.floor(i / 2));
      line(u, y, u, v, dim, [2, 4]);
      dot(u, y, n === f.to ? 6 : 3, n === f.to ? amber : white);
      if (f.labels) {
        text(n, u, v, white, 10);
        text(ly + " ly", u, v + 14, dim, 10);
      }
    });
    const q = start + scale(stars[f.to] * p);
    line(start, y, q, y, amber);
    dot(q, y, 5, amber);
    text("LOG DISTANCE   /   SOLAR NEIGHBOURHOOD", x, y + r + 20, dim, 10);
    return;
  }
  if (!Number.isFinite(epoch) || Math.abs(epoch - f.t) > 60000) {
    epoch = f.t;
    points = planets.map((n) => pos(n, epoch));
  }
  const coords = points.map(([a, b, c], i) => {
    a -= points[0][0];
    b -= points[0][1];
    c -= points[0][2];
    const theta = Math.atan2(b * 0.91748 + c * 0.39778, a) + angle,
      d = i ? (r * Math.log1p(Math.hypot(a, b, c) / 5e7)) / 5 : 0;
    if (f.paths && i) {
      ctx.strokeStyle = "#bdd8ff38";
      ctx.beginPath();
      ctx.ellipse(x, y, d, d * 0.7, 0, 0, 7);
      ctx.stroke();
    }
    const u = x + d * Math.cos(theta),
      v = y + 0.7 * d * Math.sin(theta);
    dot(u, v, i ? 4 : 9, i ? cyan : amber);
    if (f.labels) text(planets[i], u, v - 12);
    return [u, v];
  });
  const a = coords[planets.indexOf(f.from)],
    b = coords[planets.indexOf(f.to)] || [x + r, y - r * 0.67];
  if (!planets.includes(f.to))
    text(f.to + " ↗ off scale", b[0] - 45, b[1] - 13, amber);
  if (a && b) {
    line(a[0], a[1], b[0], b[1], amber);
    dot(a[0] + p * (b[0] - a[0]), a[1] + p * (b[1] - a[1]), 5, white);
  }
  text("SOLAR SYSTEM   /   LOG RADIUS · GUIDE RINGS", x, y + r + 24, dim, 10);
}
