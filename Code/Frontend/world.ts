const defaults = [
  ["KeyA", "KeyD", "KeyW", "KeyS", "ShiftLeft", "KeyQ"],
  ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "KeyK"],
];
let controls = defaults.map((row) => row.slice());
const keys = new Set<string>(),
  pressed = new Set<string>();
function bind(id: number, action: number, code: string) {
  const old = controls[id][action];
  for (const row of controls) {
    const slot = row.indexOf(code);
    if (slot >= 0) row[slot] = old;
  }
  controls[id][action] = code;
}
class Rider implements Swordsman {
  nearFire = -1;
  x = 0;
  y = 204;
  vx = 0;
  vy = 0;
  hp = 5;
  inv = 1;
  dead = 0;
  ground = true;
  dir = 1;
  jumps = 0;
  grace = 0.1;
  guard = false;
  blockCD = 0;
  dash = 0;
  dashCD = 0;
  cool = 0;
  swing = 0;
  queued = 0;
  facing = 1;
  contacts = new Set<object>();
  constructor(
    public id: number,
    public weapon = 0,
  ) {}
}
class Enemy {
  x: number;
  y: number;
  life: number;
  max: number;
  phase: number;
  cool = 1.2;
  turn = 0;
  flash = 0;
  hidden = false;
  vx = 0;
  constructor(
    public b: number,
    public home: number,
    public base: number,
    public kind: number,
    duo = false,
  ) {
    this.x = home;
    this.y = base;
    this.phase = home % 17;
    this.life = this.max =
      kind === 3
        ? Math.round([57, 72, 81, 96, 132][b] * (duo ? 1.45 : 1))
        : 4 + b;
  }
}
interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: string;
  color: string;
  r: number;
  weapon: number;
  hits: Set<Enemy>;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  col: string;
  size: number;
}
interface Progress {
  checkpoint: number;
  weapons: number[];
  unlocked: number[];
  wins: boolean[];
  opened: boolean[];
  lit: number[];
  elapsed: number;
  heart: boolean;
}
interface Legacy {
  level: number;
  n: number;
  weapons: number[];
  elapsed: number;
}
function migrate(data: Legacy): Progress {
  const b = clamp(floor(data.level / 3), 0, 3);
  // Drei frühere Reiche entsprechen einem Biom. Innerhalb des Abschnitts
  // am letzten sicheren Feuer fortsetzen, nie vor einem unerreichbaren Siegel.
  const stage = clamp(data.level, 0, 12);
  const progress = stage === 12 ? 3 : (stage % 3) + clamp(data.n, 0, 16) / 17;
  const checkpoint =
    stage === 12
      ? entry(4)
      : progress >= 2.7
        ? fires[b * 5 + 4]
        : progress >= 2
          ? fires[b * 5 + 3]
          : progress >= 1
            ? fires[b * 5 + 2]
            : entry(b);
  const weapons = data.weapons.map((v) => clamp(v, 0, 2));
  const unlocked = Array.from(
    new Set([
      0,
      ...weapons,
      ...Array.from({ length: b + Number(progress >= 1) }, (_, i) => i + 1),
    ]),
  );
  return {
    checkpoint,
    weapons,
    unlocked,
    elapsed: data.elapsed,
    lit: [checkpoint],
    heart: false,
    wins: [0, 1, 2, 3].map((i) => i < b || stage === 12),
    opened: puzzles().map((s) => s.x < checkpoint),
  };
}
class Journey {
  players: Rider[];
  dew: { x: number; y: number }[] = [];
  foes: Enemy[] = [];
  traps: { x: number; y: number }[] = [];
  seals = puzzles();
  boss: Enemy | null = null;
  shots: Projectile[] = [];
  particles: Particle[] = [];
  sounds: Effect[] = [];
  checkpoint = entry(0);
  lit = new Set<number>();
  wins = [false, false, false, false];
  unlocked = [0];
  elapsed = 0;
  ttl = 0;
  notice = "";
  shake = 0;
  camera = 0;
  zoom = 1;
  dirty = false;
  heart = false;
  ended = false;
  constructor(count: number, data?: Progress, travel?: number) {
    if (data) {
      this.checkpoint = data.checkpoint;
      this.lit = new Set(data.lit);
      this.elapsed = data.elapsed;
      this.heart = data.heart;
      this.wins = data.wins.slice();
      this.unlocked = data.unlocked.slice();
      this.seals.forEach((s, i) => (s.open = !!data.opened[i]));
    }
    this.players = Array.from(
      { length: count },
      (_, id) => new Rider(id, data?.weapons[id] ?? 0),
    );
    for (let k = 0; k < 56; k++) {
      const b = region(k * sector),
        i = k % 14;
      if (paths[k].length === 1) continue;
      const peak = paths[k].find((f) => f.ledge && f.y === 89);
      if (peak) {
        const x = k * sector + peak.x + peak.w / 2;
        this.dew.push({ x, y: peak.y });
        this.foes.push(new Enemy(b, x - 90, 107, 0));
      }
      const floorTiles = paths[k].filter((f) => !f.ledge);
      for (const j of [1, 2, 3]) {
        const f = floorTiles[j],
          x = k * sector + f.x + f.w / 2;
        if (j === ((i + b) % 3) + 1) this.traps.push({ x, y: f.y });
        else this.foes.push(new Enemy(b, x, f.y, (j + i + 2 * b) % 3));
      }
    }
    if (travel !== undefined && (travel < 4 || this.wins.every(Boolean)))
      this.checkpoint = entry(travel);
    this.reset();
  }
  get health() {
    return this.heart ? 6 : 5;
  }
  get focus() {
    return this.players.reduce((sum, p) => sum + p.x, 0) / this.players.length;
  }
  get area() {
    return region(this.focus);
  }
  snapshot(): Progress {
    return {
      checkpoint: this.checkpoint,
      weapons: this.players.map((p) => p.weapon),
      unlocked: this.unlocked.slice(),
      wins: this.wins.slice(),
      opened: this.seals.map((s) => s.open),
      lit: [...this.lit],
      elapsed: this.elapsed,
      heart: this.heart,
    };
  }
  announce(msg: string) {
    this.notice = msg;
    this.ttl = 2.45;
  }
  burst(x: number, y: number, col: string, big = false) {
    this.shake = big ? 4 : 1.3;
    for (let i = 0; i < (big ? 65 : 12); i++) {
      const a = Math.random() * 2 * PI,
        v = Math.random() * (big ? 175 : 75);
      this.particles.push({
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
  reset() {
    this.boss = null;
    this.shots = [];
    this.particles = [];
    this.zoom = 1;
    for (const p of this.players) {
      Object.assign(p, new Rider(p.id, p.weapon));
      p.x = this.checkpoint + p.id * 20;
      p.nearFire = this.checkpoint;
      p.hp = this.health;
    }
    this.camera = clamp(this.focus, 240, edge - 240);
    this.light(this.checkpoint);
  }
  light(x: number) {
    this.checkpoint = x;
    this.lit.add(x);
    this.dirty = true;
    this.sounds.push("torch");
    this.burst(x, 192, gold);
    for (const p of this.players) if (!p.dead) p.hp = this.health;
    this.announce("✦  Leuchtfeuer  ·  " + realms[biomes[region(x)]][5]);
  }
  hurt(p: Rider, fall = false) {
    if (p.dead) return;
    if (!fall) {
      if (p.guard && p.blockCD <= 0) {
        p.blockCD = 0.32;
        this.sounds.push("block");
      }
      if (p.guard || p.inv > 0 || p.dash > 0) return;
    }
    this.burst(p.x, p.y - 10, p.id ? blue : red);
    this.sounds.push("hurt");
    p.inv = 1.4;
    if (fall || --p.hp <= 0) {
      p.hp = 0;
      p.dead = 2;
      p.guard = false;
    } else p.vy = -90;
  }
  hit(e: Enemy, dmg: number, weapon = 0) {
    if (e.hidden || e.life <= 0) return;
    e.life -= dmg + (weapon === e.b + 1 ? 2 : 0);
    e.flash = 0.1;
    if (e.life > 0) this.sounds.push("impact");
    else {
      this.sounds.push("defeat");
      this.burst(e.x, e.y - 15, realms[biomes[e.b]][4], true);
    }
  }
  targets() {
    return this.boss ? [this.boss] : this.foes;
  }
  shoot(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    r = 3,
    kind = "normal",
    weapon = 0,
  ) {
    this.shots.push({
      x,
      y,
      vx,
      vy,
      color,
      r,
      kind,
      weapon,
      life: weapon ? 1.35 : kind === "bolt" ? 1 : 4,
      hits: new Set(),
    });
  }
  strikeRune(p: Rider) {
    for (const s of this.seals) {
      if (s.open || abs(p.y - 204) > 31) continue;
      const i = s.cells.findIndex((_, j) => abs(p.x - runeX(s, j)) <= 26);
      if (i < 0) continue;
      if (p.weapon !== s.b + 1) {
        this.announce(weapons[s.b + 1] + " benötigt");
        return true;
      }
      activate(s, i);
      this.burst(runeX(s, i), 182, realms[biomes[s.b]][4]);
      this.sounds.push("impact");
      if (s.open) {
        this.sounds.push("seal");
        this.burst(s.x + 438, 180, gold, true);
        this.dirty = true;
        this.announce("◆  Siegel gebrochen");
      }
      return true;
    }
    return false;
  }
  attack(p: Rider) {
    const w = p.weapon;
    p.cool = [0.32, 0.44, 0.36, 0.58, 0.47][w];
    p.swing = 0.19;
    this.sounds.push(w < 2 ? (w ? "spear" : "blade") : "shot");
    if (w === 0) {
      beginSwing(p);
      return;
    }
    if (w === 1) {
      for (const e of this.targets()) {
        const dx = (e.x - p.x) * p.dir,
          r = e.kind === 3 ? 22 : 0;
        if (dx >= -9 - r && dx < 54 + r && abs(e.y - p.y) < 29 + r)
          this.hit(e, 5, w);
      }
      return;
    }
    const aim = this.targets()
      .filter(
        (e) =>
          e.life > 0 &&
          !e.hidden &&
          (e.x - p.x) * p.dir >= 0 &&
          abs(e.x - p.x) < 300,
      )
      .sort((a, b) => abs(a.x - p.x) - abs(b.x - p.x))[0];
    const angle = aim
      ? Math.atan2(aim.y - (aim.kind === 3 ? 21 : 8) - p.y + 10, aim.x - p.x)
      : p.dir === 1
        ? 0
        : PI;
    for (const d of w === 3 ? [-0.22, 0, 0.22] : [0])
      this.shoot(
        p.x,
        p.y - 10,
        cos(angle + d) * 280,
        sin(angle + d) * 280,
        realms[biomes[w - 1]][4],
        w === 4 ? 5 : 3,
        "ally",
        w,
      );
  }
}
