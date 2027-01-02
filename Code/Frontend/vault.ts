// Perspektivische, tiefensortierte Dreiecks-/Polygonflächen auf demselben
// Canvas wie die Seitenwelt. Benötigt auch im Vollbild keinen WebGL-Kontext.
interface Point3 {
  x: number;
  y: number;
  z: number;
  applyMatrix4(m: Transform): Point3;
}
interface Transform {
  lookAt(eye: Point3, target: Point3, up: Point3): Transform;
  setPosition(v: Point3): Transform;
  invert(): Transform;
  makeRotationY(angle: number): Transform;
}
declare const THREE: {
  Vector3: new (x: number, y: number, z: number) => Point3;
  Matrix4: new () => Transform;
};
const stoneFaces = [
  [0, 1, 3, 2],
  [5, 4, 6, 7],
  [4, 0, 2, 6],
  [1, 5, 7, 3],
  [2, 3, 7, 6],
  [4, 5, 1, 0],
];
class VaultView {
  faces: { depth: number; coordinates: number[]; fill: string }[] = [];
  view: Transform;
  constructor(x: number, z: number) {
    const eye = new THREE.Vector3(x, 442, z + 320);
    this.view = new THREE.Matrix4()
      .lookAt(eye, new THREE.Vector3(200, 0, 120), new THREE.Vector3(0, 1, 0))
      .setPosition(eye)
      .invert();
  }
  project(v: Point3) {
    v.applyMatrix4(this.view);
    const s = -437 / v.z;
    return { x: 240 + s * v.x, y: 146 - s * v.y, d: -v.z };
  }
  block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    ink: string,
    angle = 0,
  ) {
    const local = new THREE.Matrix4()
      .makeRotationY(angle)
      .setPosition(new THREE.Vector3(x, y, z));
    const vertices: { x: number; y: number; d: number }[] = [];
    for (let i = 0; i < 8; i++)
      vertices.push(
        this.project(
          new THREE.Vector3(
            i & 1 ? w / 2 : -w / 2,
            i & 2 ? h : 0,
            i & 4 ? l / 2 : -l / 2,
          ).applyMatrix4(local),
        ),
      );
    const rgb = parseInt(ink.slice(1), 16);
    const fire =
      Math.max(0, 1 - Math.hypot(abs(x - 200) - 160, z - 24) / 114) *
      (0.85 + 0.15 * sin(time * 11 + x));
    for (let j = 0; j < 6; j++) {
      const points = stoneFaces[j].map((i) => vertices[i]);
      const [a, b, d, f] = points;
      if ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) <= 0) continue;
      const shade =
        [0.68, 0.74, 0.45, 0.95, 1.22, 0.28][j] + 0.1 * sin(angle + j);
      const fill = `rgb(${(rgb >> 16) * shade + fire * 94},${((rgb >> 8) & 255) * shade + fire * 37},${(rgb & 255) * shade + fire * 10})`;
      this.faces.push({
        depth: (a.d + b.d + d.d + f.d) / 4,
        coordinates: [a.x, a.y, b.x, b.y, d.x, d.y, f.x, f.y],
        fill,
      });
    }
  }
  flush() {
    this.faces.sort((a, b) => b.depth - a.depth);
    for (const face of this.faces) polygon(face.fill, ...face.coordinates);
    this.faces = [];
  }
  figure(p: Rider | Enemy) {
    const ally = p instanceof Rider;
    const yaw = ally ? p.yaw : p.facing * PI * 0.5;
    const accent = ally ? (p.id ? blue : red) : "#c04919";
    const steel = ally ? "#8a9eb3" : p.flash > 0 ? "#ffe9c2" : "#706365";
    const h = ally ? p.altitude : 0;
    const part = (
      x: number,
      y: number,
      z: number,
      w: number,
      height: number,
      l: number,
      color: string,
    ) =>
      this.block(
        p.x + x * cos(yaw) + z * sin(yaw),
        h + y,
        p.y + z * cos(yaw) - x * sin(yaw),
        w,
        height,
        l,
        color,
        yaw,
      );
    const step = ally ? sin(p.stride) * 2 : sin(time * 10) * 1.6;
    for (const d of [-1, 1]) {
      part(d * 3, 0, d * step, 4, 9, 5, "#394054");
      part(d * 6, 12, 0, 5, 6, 8, steel);
      if (!ally) part(d * 4, 24, 0, 2, 7, 3, "#e1cba5");
    }
    part(0, 6, -5, 13, 12, 2, accent);
    part(0, 8, 0, 10, 10, 7, steel);
    part(0, 10, 0, 11, 2, 8, "#422621");
    part(0, 18, 0, 9, 8, 9, steel);
    part(0, 22, 4.7, 9, 2, 1, "#0c0d12");
    part(0, 22, 5.3, 6, 0.9, 1, accent);
    part(0, 26, -2, 2, 3, 8, accent);
    part(-8, 7, 4, 8, 11, 3, "#a4834a");
    part(-8, 9, 6, 6, 8, 1, accent);
    const w = ally ? p.weapon : p.type === 3 ? 3 : p.type === 4 ? 8 : 1;
    const length = styles[w].reach[0] ?? 22;
    const swing = ally ? p.swing : p.cool < 0.28 ? 0.21 : 0;
    const attack = swing > 0 ? 1 : 0;
    const reach = length * (attack ? 0.67 : 0.35);
    part(8, 12, 6, 7, 2, 2, gold);
    part(8, 12, 6 + reach / 2, 2, 2, reach, "#dddfe3");
    if (w === 8 || w === 6) part(8, 9, 6 + reach, 9, 8, 6, steel);
    if (!styles[w].reach.length) part(8, 12, 10, 16, 2, 2, "#b67a46");
    if (w === 7 || w === 5) part(-8, 12, 12, 2, 2, reach, steel);
  }
}
function vault(g: Adventure, hall: Castle) {
  const view = new VaultView(
    200 + (g.focus - 200) * 0.32,
    120 + (g.players[0].y - 120) * 0.18,
  );
  const at = (x: number, z: number, h = 0) =>
    view.project(new THREE.Vector3(x, h, z));
  box(0, 0, 480, 270, wash(0, 270, "#02040b", "#1e2637", "#05080e"));
  const noise = rng(43 + hall.room);
  const hue = ["#39536a", "#654124", "#354874", "#5a242e", "#366359"][
    hall.room
  ];
  glow(240, 58, 210, hue + "b0");
  // Felsnadeln und Zinnen jenseits der Mauern, mit Parallaxe.
  for (let j = 0; j < 42; j++) {
    const x = j * 13 - 18 - (g.focus - 200) * 0.05,
      y = 20 + noise() * 100;
    polygon("#070912", x - 11, 200, x - 7, y, x, y - 21, x + 7, y, x + 12, 200);
    if (j % 3 === 0) line(x, y, x, y + 7, "#e1975488");
  }

  for (let x = 10; x < 400; x += 20)
    for (let z = 10; z < 240; z += 20) {
      view.block(
        x,
        -2,
        z,
        19.65,
        2,
        19.65,
        ["#313848", "#2a303f", "#29303b", "#323a44"][floor(noise() * 4)],
      );
    }
  view.flush();
  const center = at(200, 120);
  c.save();
  c.globalAlpha = 0.16;
  c.drawImage(granite, 0, 0, 480, 270);
  c.restore();
  glow(center.x, center.y, 128, hue + "bc");
  // Intarsien sind in der begehbaren Ebene verankert, nicht auf dem Bildschirm.
  for (const r of [73, 68, 24]) {
    let last = at(200 + r, 120);
    for (let j = 1; j <= 64; j++) {
      const angle = (PI * j) / 32,
        b = at(200 + r * cos(angle), 120 + r * sin(angle));
      line(
        last.x,
        last.y,
        b.x,
        b.y,
        j % 4 === 0 ? "#ead9b986" : "#b3936254",
        j % 4 === 0 ? 1.5 : 0.7,
      );
      last = b;
    }
  }
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4,
      tip = at(200 + 62 * cos(a), 120 + 62 * sin(a));
    for (const d of [-0.25, 0.25]) {
      const v = at(200 + 24 * cos(a + d), 120 + 24 * sin(a + d));
      line(tip.x, tip.y, v.x, v.y, "#bfa77378", 0.8);
    }
  }

  const open = (i: number) =>
    hall.room === 0 || i === 4 - hall.room || (hall.room === 4 && i === 3);
  for (let side = 0; side < 4; side++) {
    const [x, z] = doors[side],
      horizontal = x === 200;
    const height = side === 2 ? 1 : side === 1 ? 6 : 3;
    for (let row = 0; row < height; row++)
      for (let n = 0; n < (horizontal ? 20 : 12); n++) {
        const u = 10 + n * 20;
        if (open(side) && abs(u - (horizontal ? 200 : 120)) < 24) continue;
        view.block(
          horizontal ? u : x,
          row * 10,
          horizontal ? z : u,
          horizontal ? 19.9 : 10,
          9.7,
          horizontal ? 10 : 19.9,
          noise() > 0.5 ? "#414455" : "#333848",
        );
      }
    if (!open(side)) continue;
    const tint =
      !hall.room && side === 3 && hall.seals !== 7
        ? red
        : !hall.room && hall.seals & (1 << side)
          ? blue
          : gold;
    if (side === 3 && !hall.room && hall.seals !== 7)
      for (let j = -15; j <= 15; j += 6)
        view.block(x, 0, z + j, 3, 33, 3, "#9b4a32");
    for (const d of [-24, 24]) {
      const a = horizontal ? x + d : x,
        b = horizontal ? z : z + d;
      view.block(a, 0, b, 12, side === 2 ? 18 : 47, 12, "#515362");
      view.block(a, side === 2 ? 18 : 47, b, 14, 3, 14, tint);
    }
    if (side === 1) view.block(x, 48, z, 62, 7, 14, "#968365");
    for (const d of [5, 13, 21])
      view.block(
        x + ((200 - x) * d) / 200,
        0,
        z + ((120 - z) * d) / 120,
        horizontal ? 24 : 3,
        1,
        horizontal ? 3 : 24,
        tint,
      );
  }
  for (const x of [40, 360]) {
    view.block(x, 0, 24, 11, 52, 11, "#484550");
    view.block(x, 50, 24, 15, 4, 15, "#cb984f");
    view.block(x, 54, 24, 7, 9 + 3 * sin(time * 12), 7, "#ffb835", time);
  }
  if (hall.room === 1)
    hall.cheese.forEach(([x, z], i) => {
      if (hall.picked & (1 << i)) return;
      view.block(x, 3, z, 18, 10, 14, "#ffbd33", time);
      view.block(x, 13, z, 6, 1, 4, "#a5521e", time);
      for (const d of [-5, 5]) view.block(x + d, 0, z, 4, 4, 6, "#cf6632");
    });
  if (hall.room === 2 && !(hall.seals & 2)) {
    view.block(200, 0, 97, 36, 2, 36, blue, PI / 4);
    view.block(200, 39, 52, 20, 5, 20, gold, time);
    view.block(200, 44, 52, 11, 13, 11, gold, time);
    const { x, h } = hall.pendulum;
    const a = at(200, 135, 125),
      b = at(x, 135, h),
      shadow = at(x, 135);
    lens(shadow.x, shadow.y, 16, 10, "#00000088");
    line(a.x, a.y, b.x, b.y, gold, 2);
    view.block(x, h - 10, 135, 24, 22, 24, "#ae3020", time * 3);
  }
  const actors = [
    ...g.players.filter((p) => !p.dead),
    ...hall.guards.filter((e) => e.life > 0),
  ];
  for (const p of actors) {
    const f = at(p.x, p.y);
    glow(
      f.x,
      f.y,
      34,
      p instanceof Rider ? (p.id ? blue : red) + "42" : "#fc721b46",
    );
    lens(f.x, f.y, 13, 7, "#01020ad9");
    view.figure(p);
  }
  view.flush();
  for (const x of [40, 360]) {
    const a = at(x, 24, 60);
    glow(a.x, a.y, 56, "#ff903c99");
  }
  for (const p of actors) {
    const a = at(p.x, p.y, p instanceof Rider ? p.altitude : 0);
    if (g.debug.boxes) ring(a.x, a.y - 10, 12, blue);
    if (p instanceof Rider) {
      const ink = p.id ? blue : red;
      if (p.swing > 0 || p.spin > 0)
        ring(a.x, a.y - 5, p.spin > 0 ? 84 - p.spin * 123 : 22, ink);
      disc(a.x, a.y - 31, 1.8, ink);
    } else {
      box(a.x - 9, a.y - 29, 18, 1.5, charcoal);
      box(a.x - 9, a.y - 29, (18 * p.life) / p.max, 1.5, red);
    }
  }
  for (const s of g.shots) {
    const a = at(s.x, s.y + 10, 10);
    glow(a.x, a.y, 14, s.color + "aa");
    pearl(a.x, a.y, s.r, s.color);
  }
  for (const f of g.particles) {
    const a = at(f.x, f.y, 12);
    disc(a.x, a.y, Math.max(0.15, f.t * f.size), f.col);
  }
  if (!hall.room)
    doors.forEach(([x, z], i) => {
      const a = at(x, z, 12);
      label(
        halls[i + 1],
        clamp(a.x, 39, 441),
        a.y - 6,
        hall.seals & (1 << i) ? blue : gold,
      );
    });
  label(g.ttl > 0 ? g.notice : hall.hint, 240, 258);
}
