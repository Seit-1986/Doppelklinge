const $ = (id) => document.getElementById(id);
let level = 0,
  n = 0,
  room,
  players,
  boss,
  checkpoint = 0,
  mode = "menu",
  muted = false,
  track,
  fx;
let elapsed = 0,
  age = 0,
  shots = [],
  particles = [],
  shake = 0,
  notice = "",
  ttl = 0,
  previous = "";
const keys = new Set(),
  pressed = new Set();
const controls = [
  ["KeyA", "KeyD", "KeyW", "KeyS", "KeyF", "KeyQ"],
  ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyL", "KeyK"],
];
function save(data) {
  try {
    localStorage.setItem("dk1", JSON.stringify(data));
  } catch {}
}
function read() {
  try {
    return JSON.parse(localStorage.getItem("dk1"));
  } catch {
    return null;
  }
}
function sound(freq, duration = 0.09, end = 60) {
  if (!fx || muted) return;
  const o = fx.createOscillator(),
    v = fx.createGain(),
    t = fx.currentTime;
  o.type = "triangle";
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(end, t + duration);
  v.gain.value = 0.08;
  v.gain.exponentialRampToValueAtTime(0.001, t + duration);
  o.connect(v).connect(fx.destination);
  o.start();
  o.stop(t + duration);
}
function music() {
  track?.pause();
  track = null;
  const src = realms[level][10];
  if (!src) return;
  track = new Audio(src);
  track.volume = 0.35;
  track.loop = true;
  track.muted = muted;
  track.play().catch(() => {});
}
function toggle() {
  muted = !muted;
  if (track) track.muted = muted;
  $("waves").setAttribute(
    "d",
    muted ? "M16 9l6 6m0-6-6 6" : "M15 8q4 4 0 8M18 5q7 7 0 14",
  );
  if (!muted) sound(420);
}
$("audio").onclick = toggle;
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
function panel(state, title, body, label, action, more = "") {
  mode = state;
  keys.clear();
  pressed.clear();
  $("panel").hidden = false;
  $("panel").innerHTML =
    "<h2>" +
    title +
    "</h2>" +
    body +
    '<button id="resume">' +
    label +
    "</button>" +
    more;
  $("resume").onclick = action;
}
function resume() {
  mode = "play";
  $("panel").hidden = true;
  track?.play().catch(() => {});
}
function duration() {
  return Math.floor(elapsed / 60) + " min " + Math.floor(elapsed % 60) + " s";
}
function pause() {
  let menu = mode === "menu";
  track?.pause();
  panel(
    menu ? "help" : "pause",
    menu ? "Steuerung" : "Pause · " + duration(),
    "<p><b>Glut · A / D laufen · W springen · S Schild · F Angriff · Q Waffe</b><br><i>Frost · ← / → laufen · ↑ Doppelsprung · ↓ schnell fallen · L Angriff · K Waffe</i></p><p>Beide zum Tor rechts. Auf gleichfarbigen Runen gleichzeitig unten halten. Leuchtfeuer speichern automatisch. Ab dem zweiten Sieg löst unten + Angriff einen Spurt aus.</p><p>Esc Pause · M Ton · Angriffe können gehalten werden</p>",
    menu ? "Zurück" : "Weiter",
    menu
      ? () => {
          mode = "menu";
          $("panel").hidden = true;
        }
      : resume,
    menu
      ? ""
      : '<button id="retry">Zum Leuchtfeuer</button><button id="quit">Hauptmenü</button>',
  );
  if (!menu) {
    $("retry").onclick = () => {
      reset();
      resume();
    };
    $("quit").onclick = () => location.reload();
  }
}
$("help").onclick = pause;
function start(data) {
  fx ??= new AudioContext();
  fx.resume();
  elapsed = data?.elapsed ?? 0;
  level = data?.level ?? 0;
  checkpoint = data?.n ?? 0;
  players = [0, 1].map((id) => ({
    id,
    hp: 5,
    weapon: data?.weapons[id] ?? -1,
  }));
  $("menu").hidden = true;
  $("hud").hidden = false;
  landscape(level);
  music();
  loadRoom(checkpoint);
  resume();
}
$("play").onclick = () => {
  const data = read();
  if (!data) return start();
  panel(
    "save",
    "Leuchtfeuer",
    "<p>" + realms[data.level][0] + " · Raum " + (data.n + 1) + "</p>",
    "Fortsetzen",
    () => start(data),
    '<button id="fresh">Neues Spiel</button>',
  );
  $("fresh").onclick = () => {
    save(null);
    start();
  };
};
addEventListener("keydown", (e) => {
  const k = e.code;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (
    k === "Enter" &&
    !e.repeat &&
    mode !== "play" &&
    document.activeElement.tagName !== "BUTTON"
  ) {
    (mode === "menu" ? $("play") : $("resume"))?.click();
    return;
  }
  if (k === "Escape" && !e.repeat) {
    if (mode === "play") pause();
    else if (["help", "pause"].includes(mode)) $("resume").click();
  }
  if (k === "KeyM" && !e.repeat) toggle();
  if (!controls.flat().includes(k)) return;
  e.preventDefault();
  if (mode === "play" && !e.repeat) {
    keys.add(k);
    pressed.add(k);
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  keys.clear();
  pressed.clear();
  if (mode === "play") pause();
});
function announce(msg) {
  notice = msg;
  ttl = 3;
}
function spawn(p, x, y) {
  Object.assign(p, {
    x,
    y,
    vx: 0,
    vy: 0,
    ground: true,
    dir: 1,
    dead: 0,
    inv: 1,
    cool: 0,
    swing: 0,
    dash: 0,
    dashCD: 0,
    guard: false,
    jumps: 0,
    grace: 0.09,
    safe: [x, y],
  });
}
function loadRoom(num) {
  n = num;
  room = buildRoom(level, n);
  age = 0;
  shots = [];
  particles = [];
  ttl = 0;
  boss = null;
  for (let p of players) {
    spawn(p, 20 + p.id * 30, room.platforms[0].y);
    if (level >= 6) p.hp = Math.min(5, p.hp + 1);
  }
  if (!n || room.rest || n === 8) {
    checkpoint = n;
    players.forEach((p) => (p.hp = 5));
    save({ level, n, elapsed, weapons: players.map((p) => p.weapon) });
    announce(
      room.rest
        ? "Leuchtfeuer · " + realms[level][7] + " erwartet euch"
        : n
          ? "Leuchtfeuer entzündet"
          : realms[level][5],
    );
  }
  if (room.fight) {
    let life = 72 + level * 13;
    boss = {
      x: 365,
      y: 216,
      life,
      max: life,
      cool: 1.6,
      turn: 0,
      phase: 0,
      vx: 0,
    };
  }
}
function reset() {
  loadRoom(checkpoint);
  announce("Am Leuchtfeuer erwacht");
}
function burst(x, y, col, big = false) {
  shake = big ? 6 : 2;
  sound(big ? 180 : 110, big ? 0.35 : 0.12, 24);
  for (let i = 0; i < (big ? 75 : 12); i++) {
    let a = Math.random() * 6.28,
      v = Math.random() * (big ? 175 : 75);
    particles.push({
      x,
      y,
      vx: cos(a) * v,
      vy: sin(a) * v - 27,
      t: 0.22 + Math.random() * 0.42,
      col: i % 3 ? col : "#fff4bb",
      size: 1 + Math.random() * (big ? 4 : 2),
    });
  }
}
function hurt(p, fall = false) {
  if (p.dead || (!fall && (p.inv > 0 || p.guard || p.dash > 0))) return;
  burst(p.x, p.y - 10, p.id ? blue : red);
  p.inv = 1.35;
  if (fall || --p.hp <= 0) {
    p.hp = 0;
    p.dead = 3;
    p.guard = false;
  } else p.vy = -90;
}
function hit(e, dmg, dir = 0, melee = false) {
  if (e.life <= 0) return;
  e.life -= dmg;
  e.flash = 0.1;
  if (level >= 5 && dir) e.burn = 1;
  if (level >= 8 && e !== boss) e.vx += dir * 45;
  if (e.life <= 0) {
    burst(e.x, e.y - 15, realms[level][4], true);
    if (level >= 11 && melee)
      players.forEach((p) => (p.hp = Math.min(5, p.hp + 1)));
  } else sound(120);
}
const targets = () => (boss ? [boss] : room.foes);
function shot(x, y, vx, vy, color, r = 3, kind = "normal", life = 5) {
  shots.push({ x, y, vx, vy, color, r, kind, life, hits: new Set() });
}
function attack(p) {
  const w = p.weapon;
  p.cool = [0.32, 0.48, 0.41][w];
  p.swing = 0.19;
  sound(w === 2 ? 260 : 450);
  if (w === 2) {
    const aim = targets()
      .filter((e) => e.life > 0 && (e.x - p.x) * p.dir > 0)
      .sort((a, b) => abs(a.x - p.x) - abs(b.x - p.x))[0];
    let a = aim
      ? Math.atan2(aim.y - (boss ? 21 : 8) - p.y + 10, aim.x - p.x)
      : p.dir === 1
        ? 0
        : PI;
    for (let d of level >= 7 ? [-0.16, 0, 0.16] : [0])
      shot(
        p.x,
        p.y - 10,
        cos(a + d) * 285,
        sin(a + d) * 285,
        p.id ? blue : red,
        2,
        "ally",
        1.25,
      );
  } else {
    for (let e of targets()) {
      let dx = (e.x - p.x) * p.dir,
        extra = boss ? 18 : 0;
      if (
        dx >= -9 - extra &&
        dx < (w ? 54 : 33) + extra &&
        abs(e.y - p.y) < 29 + extra
      )
        hit(e, w ? 5 : 3, p.dir, true);
    }
  }
}
function move(p, dt) {
  if (p.dead) {
    p.dead -= dt;
    if (p.dead <= 0) {
      let q = players[1 - p.id];
      spawn(p, q.x, q.y);
      p.hp = 5;
      p.vy = -152;
      p.ground = false;
      p.inv = 2;
      p.safe = q.safe;
      if (
        q.y > 221 ||
        (!q.ground &&
          !room.platforms.some(
            (f) => q.x >= f.x && q.x <= f.x + f.w && q.y <= f.y,
          )) ||
        room.traps.some((t) => abs(q.x - t.x) < 15 && q.y >= t.y - 8)
      )
        [p.x, p.y] = q.safe;
      burst(p.x, p.y, p.id ? blue : red);
    }
    return;
  }
  const [left, right, up, down, fireKey, swap] = controls[p.id];
  for (let k of ["cool", "inv", "swing", "dash", "dashCD", "grace"]) p[k] -= dt;
  const axis = Number(keys.has(right)) - Number(keys.has(left)),
    low = keys.has(down);
  if (axis) p.dir = axis;
  if (pressed.has(swap) && p.weapon >= 0)
    p.weapon = (p.weapon + 1) % (level >= 3 ? 3 : level ? 2 : 1);
  if (level >= 2 && low && pressed.has(fireKey) && p.dashCD <= 0) {
    p.dash = 0.14;
    p.dashCD = 1;
  }
  p.guard = !p.id && (level > 0 || n >= 2) && low && p.ground && p.dash <= 0;
  let speed = level === 4 ? 79 : 100;
  let target = axis * (p.guard ? 25 : speed);
  p.vx +=
    (target - p.vx) *
    Math.min(
      1,
      dt * (p.ground && level === 6 ? 4 : p.ground && level === 1 ? 8 : 28),
    );
  if (pressed.has(up) && (p.grace > 0 || (p.id && p.jumps < 2))) {
    p.vy = level === 9 ? -252 : -225;
    p.ground = false;
    p.grace = 0;
    p.jumps++;
    sound(220, 0.13, 560);
  }
  if (
    keys.has(fireKey) &&
    !p.guard &&
    p.cool <= 0 &&
    p.weapon >= 0 &&
    p.dash <= 0
  )
    attack(p);
  let drift =
    level === 7
      ? sin(age * 2) * 22
      : level === 2 && p.ground && !room.fight
        ? floor(p.x / 98) % 2
          ? 20
          : -20
        : 0;
  p.x = Math.max(
    7,
    Math.min(473, p.x + dt * (p.dash > 0 ? p.dir * 260 : p.vx + drift)),
  );
  let g =
    level === 3
      ? 285
      : level === 5
        ? 350
        : level === 11
          ? 430 + sin(age * 3) * 65
          : 420;
  if (level === 8 && p.x % 98 > 78) g = -80;
  p.vy += dt * g;
  if (level >= 4 && keys.has(up) && p.vy > 55) p.vy = 55;
  if (p.id && low && !p.ground) p.vy = Math.max(180, p.vy);
  if (room.end && keys.has(up)) p.vy = -112;
  let old = p.y;
  p.y = Math.max(30, p.y + p.vy * dt);
  p.ground = false;
  for (let f of room.platforms) {
    if (p.x >= f.x - 3 && p.x <= f.x + f.w + 3 && old <= f.y && p.y >= f.y) {
      if (level >= 9 && p.vy > 148)
        for (let e of targets()) if (abs(e.x - p.x) < 60) hit(e, 2);
      p.y = f.y;
      p.vy = 0;
      p.ground = true;
      p.jumps = 0;
      p.grace = 0.09;
      if (!room.traps.some((t) => abs(t.x - p.x) < 16)) p.safe = [p.x, p.y];
      break;
    }
  }
  if (!p.ground) p.guard = false;
  if (p.y > 260) hurt(p, true);
  for (let t of room.traps)
    if (abs(t.x - p.x) < 13 && p.y > t.y - 10 && p.y < t.y + 12) hurt(p);
  if (!level && n === 2 && p.weapon === -1 && p.x >= 52) {
    players.forEach((q) => (q.weapon = 0));
    burst(57, room.platforms[0].y - 10, gold);
    announce("Schwert gefunden · F und L angreifen");
  }
}
function enemyTurn(e, dt) {
  e.flash -= dt;
  if (e.burn > 0) {
    e.burn -= dt;
    if (e.burn <= 0) hit(e, 1);
  }
  if (e.life <= 0) return;
  let q = players
    .filter((p) => !p.dead)
    .sort((a, b) => abs(a.x - e.x) - abs(b.x - e.x))[0];
  if (!q) return;
  if (e === boss) bossTurn(e, q, dt);
  else {
    e.vx *= 1 - dt * 3;
    e.x = Math.max(
      e.home - 34,
      Math.min(
        e.home + 31,
        e.home + sin(age * (1.9 + level * 0.1) + e.phase) * 27 + e.vx,
      ),
    );
    if ([1, 3, 5, 7, 9, 10].includes(level))
      e.y = e.base - 14 - 12 * sin(age * 3 + e.phase);
    if (level === 0 && abs(q.x - e.x) < 38)
      e.x += Math.sign(q.x - e.x) * Math.max(0, sin(age * 5)) * 8;
    if (level === 1) e.y += Math.max(0, sin(age * 4)) * 12;
    if (level >= 2 && (e.cool = (e.cool ?? 1 + e.phase) - dt) <= 0) {
      e.cool = 3.4 - level * 0.09;
      const a = Math.atan2(q.y - e.y, q.x - e.x);
      const hue = realms[level][4];
      const emit = (angle, v, kind = "normal") =>
        shot(e.x, e.y - 9, cos(angle) * v, sin(angle) * v, hue, 3, kind);
      switch (level) {
        case 2:
          emit(a, 79);
          break;
        case 3:
          emit(a + 0.15, 60);
          emit(a - 0.15, 60);
          break;
        case 4:
          emit(a, 84, "return");
          break;
        case 5:
          shot(q.x, 258, 0, -66, hue, 5, "wave");
          break;
        case 6:
          emit(a, 92, "bounce");
          break;
        case 7:
          shot(q.x, 0, 0, 0, hue, 6, "bolt", 1);
          break;
        case 8:
          shot(e.x, e.y - 12, Math.sign(q.x - e.x) * 95, -109, hue, 4, "arc");
          break;
        case 9:
          for (let j = 0; j < 6; j++) emit(age + (j * PI) / 3, 52);
          break;
        case 10:
          emit(a, 61, "wave");
          break;
        case 11:
          for (let j = -1; j <= 1; j++) emit(a + j * 0.32, 83);
          break;
      }
    }
  }
  for (let p of players)
    if (
      abs(p.x - e.x) < (boss ? 23 : 12) &&
      p.y >= e.y - (boss ? 38 : 14) &&
      p.y <= e.y + 20
    )
      hurt(p);
}
// Each guardian controls its own movement and projectile pattern.
function bossTurn(e, q, dt) {
  const rage = e.life < e.max / 2;
  e.cool -= dt;
  e.x = Math.max(42, Math.min(438, e.x + e.vx * dt));
  e.vx *= 1 - dt * 2.7;
  e.y = 216 - ([3, 5, 7, 9, 11].includes(level) ? 25 + sin(age * 3) * 20 : 0);
  if (level === 2 || level === 6) e.y -= Math.max(0, sin(age * 3)) * 51;
  if (e.cool > 0) return;
  e.turn++;
  e.cool = rage ? 1.13 : 1.75;
  let d = Math.sign(q.x - e.x) || 1,
    h = realms[level][4],
    a = Math.atan2(q.y - e.y + 10, q.x - e.x);
  function fan(count, step, speed, kind = "normal") {
    for (let j = 0; j < count; j++) {
      let b = a + (j - (count - 1) / 2) * step;
      shot(e.x, e.y - 22, speed * cos(b), speed * sin(b), h, 4, kind);
    }
  }
  switch (level) {
    case 0:
      e.vx = d * 174;
      shot(e.x, 210, d * 95, 0, h, 5);
      break;
    case 1:
      fan(3, 0.22, 115, "return");
      break;
    case 2:
      for (let i = 0; i < 6; i++) shot((q.x + i * 80) % 480, 35, 0, 131, h, 9);
      break;
    case 3:
      for (let i = 0; i < 12; i++)
        shot(
          e.x,
          e.y - 20,
          87 * cos((i * PI) / 6 + age),
          87 * sin((i * PI) / 6 + age),
          h,
        );
      break;
    case 4:
      e.vx = d * 270;
      fan(2, 0.4, 125, "wave");
      break;
    case 5:
      for (let i = 0; i < 8; i++)
        shot(i * 60 + 30, 260, 0, -68 - i * 6, h, 7, "wave");
      break;
    case 6:
      e.vx = d * 390;
      fan(4, 0.3, 102, "bounce");
      break;
    case 7:
      for (let p of players) shot(p.x, 0, 0, 0, h, 10, "bolt", 1);
      break;
    case 8:
      for (let i = 0; i < 6; i++)
        shot(e.x, e.y - 30, d * (37 + i * 29), -155, h, 5, "arc");
      break;
    case 9:
      fan(5, 0.54, 105, "bounce");
      e.x = 480 - e.x;
      break;
    case 10:
      for (let i = 0; i < 5; i++)
        shot(i % 2 ? 480 : 0, 210 - i * 32, i % 2 ? -85 : 85, 0, h, 6, "wave");
      break;
    case 11:
      fan(7, 0.25, 139, e.turn % 2 ? "return" : "normal");
      shot(q.x, 0, 0, 0, gold, 13, "bolt", 1);
      e.vx = d * 200;
  }
}
function project(s, dt) {
  s.life -= dt;
  if (s.kind === "arc") s.vy += 176 * dt;
  if (s.kind === "return" && s.life < 4) {
    s.vx *= -1;
    s.vy *= -1;
    s.kind = "normal";
  }
  if (
    s.kind === "bounce" &&
    ((s.y >= 211 && s.vy > 0) || (s.y < 30 && s.vy < 0))
  )
    s.vy *= -1;
  if (s.kind === "wave") {
    if (s.vx) s.vy = cos(s.life * 7) * 70;
    else ((s.vx = 0), (s.x += sin(s.life * 6) * dt * 70));
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.kind === "ally") {
    for (let e of targets())
      if (
        !s.hits.has(e) &&
        abs(s.x - e.x) < (boss ? 22 : 12) &&
        abs(s.y - e.y + (boss ? 20 : 9)) < (boss ? 26 : 14)
      ) {
        hit(e, level >= 7 ? 1.5 : 3, Math.sign(s.vx));
        s.hits.add(e);
        if (level < 10) {
          s.life = 0;
          break;
        }
      }
  } else
    for (let p of players) {
      if (
        !p.dead &&
        abs(s.x - p.x) < s.r + 5 &&
        (s.kind === "bolt" ? s.life < 0.24 : abs(s.y - p.y + 10) < s.r + 10)
      ) {
        hurt(p);
        if (s.kind !== "bolt") {
          s.life = 0;
          break;
        }
      }
    }
  return s.life > 0 && s.x > -10 && s.x < 490 && s.y < 280 && s.y > -100;
}
function victory() {
  const r = realms[level];
  players.forEach((p) => {
    if (level === 0) p.weapon = 1;
    if (level === 2) p.weapon = 2;
  });
  panel(
    "victory",
    r[7] + " besiegt",
    "<p>◆ Gemeinsam erhalten · " + r[8] + "</p><p>" + r[9] + "</p>",
    "Weiter · " + realms[level + 1][0],
    () => {
      level++;
      landscape(level);
      music();
      loadRoom(0);
      resume();
    },
  );
}
function update(dt) {
  elapsed += dt;
  age += dt;
  ttl -= dt;
  shake = Math.max(0, shake - 25 * dt);
  particles = particles.filter((f) => {
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vy += 190 * dt;
    return (f.t -= dt) > 0;
  });
  if (n >= 4)
    for (let t of room.traps)
      t.x = t.base + 20 * sin(age * (1.3 + level * 0.09));
  if (!boss?.defeated) for (let p of players) move(p, dt);
  for (let e of targets()) enemyTurn(e, dt);
  room.foes = room.foes.filter((e) => e.life > 0);
  shots = shots.filter((s) => project(s, dt));
  if (players.every((p) => p.dead)) {
    reset();
    return;
  }
  if (boss) {
    if (boss.life <= 0) {
      if (!boss.defeated) {
        boss.defeated = true;
        shots = [];
        boss.finish = age + 0.72;
      }
      if (age >= boss.finish) victory();
    }
    return;
  }
  if (room.lock && !room.open && players.every(onRune)) {
    room.open = true;
    if (room.high) {
      const f = room.platforms[3];
      room.platforms.push({ x: f.x, y: f.y + 78, w: 78 });
    }
    burst(448, room.platforms[4].y - 15, gold);
    announce("Siegel gebrochen");
  }
  if (
    players.every((p) => !p.dead && p.x >= 411 && (p.ground || room.end)) &&
    !room.foes.length &&
    (!room.lock || room.open)
  ) {
    if (room.end) {
      save(null);
      panel(
        "end",
        "Doppelklinge",
        "<p>Zwölf Reiche befreit. Zwei Klingen im Morgenlicht.<br>Spielzeit · " +
          duration() +
          "</p>",
        "Hauptmenü",
        () => location.reload(),
      );
    } else loadRoom(n + 1);
  }
}
function onRune(p) {
  const f = room.platforms[p.id ? 3 : 1];
  return (
    !p.dead &&
    p.ground &&
    p.y === f.y &&
    abs(p.x - f.x - 18) < 16 &&
    keys.has(controls[p.id][3])
  );
}
landscape(0, true);
let last = 0;
function frame(now) {
  let dt = Math.min(0.066, (now - last) / 1000);
  last = now;
  time += dt;
  while (mode === "play" && dt > 0) {
    let step = Math.min(1 / 120, dt);
    update(step);
    pressed.clear();
    dt -= step;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
