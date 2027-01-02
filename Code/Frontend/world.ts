const duoKeys = [
  ["KeyA", "KeyD", "KeyW", "KeyS", "Tab", "KeyQ", "ShiftLeft"],
  ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyN", "Space", "KeyM"],
];
const soloKeys = [
  [...duoKeys[0].slice(0, 4), "KeyN", "Space", "KeyM"],
  Array<string>(7).fill(""),
];
let controls = soloKeys;
const keys = new Set<string>(),
  pressed = new Set<string>();
const specials = [
  "Sonnenkreis",
  "Dornenwall",
  "Hagel",
  "Feuerregen",
  "Mondflut",
  "Blutpakt",
  "Grabstoß",
  ...arts,
];
type Film = { kind: "intro" | "boss" | "gift"; id: number; age: number };
class DebugOptions {
  god = false;
  ghost = false;
  peace = false;
  boxes = false;
  stats = false;
  speed = 1;
  get active() {
    return (
      this.god ||
      this.ghost ||
      this.peace ||
      this.boxes ||
      this.stats ||
      this.speed !== 1
    );
  }
}
class Rider implements Swordsman {
  yaw = 0;
  charges = Array(13).fill(0) as number[];
  altitude = 0;
  recharge(amount: number) {
    for (let i = 0; i < this.charges.length; i++)
      this.charges[i] = Math.min(3, this.charges[i] + amount);
  }
  loadBolt(held: boolean, dt: number) {
    this.chargeTime = this.weapon === 11 && held ? this.chargeTime + dt : 0;
    if (this.chargeTime >= 1.55) {
      this.charges[11] = 3;
      this.chargeTime = 0;
    }
  }
  slide = 0;
  spin = 0;
  switchTime = 0;
  tilt = 1;
  airborne = "";
  aim = 0;
  chargeTime = 0;
  thrust = 0;
  exposure = 0;
  bubble = 0;
  slideHeld = false;
  stamina = 100;
  regen = 0;
  parry = 0;
  riposte = 0;
  windup = 0;
  combo = 0;
  chain = 0;
  double = false;
  lastTap = 0;
  tapWindow = 0;
  stain = 0;
  stride = 0;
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
  breed = -1;
  mark = 0;
  ward = 0;
  target = 0;
  targetY = 0;
  shield = false;
  timer = 0;
  unlocked = 0;
  profile?: Blueprint;
  stage = 1;
  stagger = 0;
  deflect = 0;
  severed = false;
  facing = -1;
  lunge = 0;
  get shielding() {
    return (
      (this.profile?.[1] === "Wache" || this.breed === 0) &&
      this.stagger <= 0 &&
      this.lunge <= 0 &&
      this.cool > 0.26 &&
      !this.severed
    );
  }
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
    public type = -1,
  ) {
    this.x = home;
    this.y = base;
    this.phase = home % 17;
    if (b >= 5 && b < 8)
      this.profile =
        kind === 3 ? generals[b - 5] : legions[b - 5][Math.max(0, type)];
    else if (type === 20) this.profile = sentinel;
    this.life = this.max =
      kind === 3
        ? Math.round(
            ([57, 72, 81, 96, 132, 150, 180, 210][b] || 126) * (duo ? 1.45 : 1),
          )
        : this.profile
          ? (b < 5
              ? 9
              : 13 + b + (type % 4) + (this.profile[1] === "Wache" ? 5 : 0)) *
            (duo ? 1.4 : 1)
          : 5 + Math.min(b, 10);
    this.shield = kind === 3 && b === 9;
  }
}
interface Remnant {
  x: number;
  y: number;
  vx: number;
  vy: number;
  arm: Arm;
  t: number;
  dir: number;
}
interface Stain {
  x: number;
  y: number;
  pool: boolean;
  t: number;
}
interface Barrier {
  x: number;
  guards: Enemy[];
}
interface Projectile {
  altitude?: number;
  owner?: Enemy;
  shooter?: Rider;
  special?: boolean;
  damage: number;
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
  castle?: number;
  secrets?: number[];
  replay?: number;
  direct?: boolean;
  fallen?: number[];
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
    opened: puzzles()
      .slice(0, 8)
      .map((s) => s.x < checkpoint),
  };
}
class Journey {
  films: Film[] = [];
  film(kind: Film["kind"], id: number) {
    this.films.push({ kind, id, age: 0 });
  }
  debug = new DebugOptions();
  assisted = false;
  castle?: Castle;
  get humans() {
    return this.count === 1 ? [this.players[0]] : this.players;
  }
  get layout() {
    return this.count === 1 ? soloKeys : duoKeys;
  }
  get companion() {
    return this.count === 1 ? this.players[1] : undefined;
  }
  swap(p: Rider) {
    if (p.windup > 0 || p.spin > 0) return;
    p.switchTime = 0.34;
    p.chargeTime = p.queued = p.swing = p.chain = 0;
    p.weapon =
      this.unlocked[
        (this.unlocked.indexOf(p.weapon) + 1) % this.unlocked.length
      ];
    this.dirty = true;
  }
  players: Rider[];
  dew: { x: number; y: number }[] = [];
  foes: Enemy[] = [];
  traps: { x: number; y: number }[] = [];
  barriers: Barrier[] = [];
  stains: Stain[] = [];
  limbs: Remnant[] = [];
  seals = puzzles();
  boss: Enemy | null = null;
  shots: Projectile[] = [];
  particles: Particle[] = [];
  sounds: Effect[] = [];
  checkpoint = entry(0);
  lit = new Set<number>();
  wins: boolean[] = biomes.map(() => false);
  get dashUnlocked() {
    return this.wins[4];
  }
  unlocked = [0];
  secrets = new Set<number>();
  replay = -1;
  direct = false;
  chapter(b: number) {
    return this.direct || available(b, this.wins);
  }
  elapsed = 0;
  ttl = 0;
  notice = "";
  shake = 0;
  camera = 0;
  zoom = 1;
  dirty = false;
  heart = false;
  ended = false;
  constructor(
    public count: number,
    data?: Progress,
    travel?: number,
    direct = data?.direct ?? false,
  ) {
    this.direct = direct;
    if (data) {
      this.secrets = new Set(data.secrets);
      this.replay = data.replay ?? -1;
      this.checkpoint = data.checkpoint;
      this.lit = new Set(data.lit);
      this.elapsed = data.elapsed;
      this.heart = data.heart;
      this.wins = biomes.map((_, b) => !!data.wins[b]);
      if (this.replay >= 0 && travel === undefined)
        this.wins[this.replay] = false;
      if (travel !== undefined) this.replay = -1;
      this.unlocked = data.unlocked.slice();
      this.seals.forEach((s, i) => (s.open = !!data.opened[i]));
    }
    for (let w = 7; w < 13; w++)
      if (!this.unlocked.includes(w)) this.unlocked.push(w);
    this.players = Array.from(
      { length: 2 },
      (_, id) => new Rider(id, data?.weapons[id] ?? 0),
    );
    for (let k = 0; k < 56; k++) {
      const b = region(k * sector),
        i = k % 14;
      if ([5, 8, 10].includes(i) || paths[k].length === 1) continue;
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
    for (let b = 0; b < 4; b++) {
      const x = realmStart(b) + 12 * sector;
      const guard = new Enemy(b, x + 190, 204, 0, count === 2, 20);
      this.foes.push(guard);
      this.barriers.push({ x: x + 315, guards: [guard] });
    }
    for (let b = 5; b <= 7; b++) {
      let type = 0;
      for (const i of [0, 1, 2, 3, 4, 6, 7, 8, 9, 11]) {
        const start = realmStart(b) + i * sector;
        const tiles = paths[start / sector].filter((f) => !f.ledge);
        const guards: Enemy[] = [];
        for (const j of [1, 3]) {
          const tile = tiles[tiles.length === 1 ? 0 : j];
          const x =
            start + (tiles.length === 1 ? j * 114 + 55 : tile.x + tile.w / 2);
          const e = new Enemy(b, x, tile.y, type % 3, count === 2, type++);
          this.foes.push(e);
          guards.push(e);
        }
        this.barriers.push({ x: start + 453, guards });
        if (i % 2 === 0)
          this.dew.push({ x: start + tiles[0].w / 2, y: tiles[0].y });
      }
    }
    for (let b = 0; b < biomes.length; b++) {
      const start = realmStart(b),
        k = biomeKind(b);
      const climb = start + (b === 4 ? 0 : 8 * sector);
      const secret = paths[climb / sector].find((f) => f.x === 38)!;
      this.dew.push({ x: climb + 62, y: secret.y });
      if (b < 8) continue;
      for (const i of [0, 1, 2, 3, 4, 6, 7, 8, 9, 11]) {
        const x = start + i * sector,
          floorTiles = paths[x / sector].filter((f) => !f.ledge);
        const guards: Enemy[] = [];
        for (const j of [1, 3]) {
          const tile = floorTiles[j] ?? floorTiles[0];
          const home =
            x + (floorTiles.length === 1 ? j * 102 + 51 : tile.x + tile.w / 2);
          const e = new Enemy(b, home, tile.y, j % 3, count === 2);
          const pool = [0, 1, 2, 3, 6, 7, 8, 9];
          e.breed =
            i === 8
              ? 9
              : j === 1 && i % 2 === 0
                ? [5, 1, 4, 3, 7, 9, 8, 6][k - 8]
                : pool[(i * 3 + j + b) % 8];
          if (k === 10) e.breed = j === 1 ? 4 : i % 2 ? 3 : 2;
          if (k === 11 && j === 1) e.breed = 3;
          this.foes.push(e);
          guards.push(e);
        }
        if (i === 4 || i === 11) this.barriers.push({ x: x + 452, guards });
        if (i === 2 || i === 7 || i === 11)
          this.dew.push({ x: x + 270, y: k === 10 ? 100 : 105 });
      }
    }
    for (const e of this.foes)
      if (data?.fallen?.includes(e.home) || (this.wins[e.b] && e.profile))
        e.life = 0;
    if (travel !== undefined && this.chapter(travel))
      this.checkpoint = entry(travel);
    this.restoreFire();
  }
  get health() {
    return this.heart ? 6 : 5;
  }
  get focus() {
    if (this.count === 1) return this.players[0].x;
    return this.players.reduce((sum, p) => sum + p.x, 0) / this.players.length;
  }
  get area() {
    return this.castle?.area ?? region(this.focus);
  }
  snapshot(): Progress {
    return {
      castle: this.castle?.seals,
      secrets: [...this.secrets],
      replay: this.replay,
      direct: this.direct,
      fallen: this.foes.filter((e) => e.life <= 0).map((e) => e.home),
      checkpoint: this.checkpoint,
      weapons: this.players.map((p) => p.weapon),
      unlocked: this.unlocked.slice(),
      wins: this.wins.map((won, b) => won || b === this.replay),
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
  protected restoreFire() {
    this.boss = null;
    this.shots = [];
    this.particles = [];
    this.limbs = [];
    this.stains = [];
    for (const s of this.seals)
      if (!s.open) {
        s.timer = 0;
        s.block = 150;
        s.turn = [0, 0];
        s.step = 0;
      }
    this.zoom = 0.78;
    for (const p of this.players) {
      Object.assign(p, new Rider(p.id, p.weapon));
      p.x = this.checkpoint + p.id * 20;
      p.nearFire = this.checkpoint;
      if (p === this.companion) p.cool = 0.25;
      p.hp = this.health;
    }
    this.camera = clamp(this.focus, 240 / this.zoom, edge - 240 / this.zoom);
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
  hurt(p: Rider, fall = false, source?: Enemy) {
    if (p.dead || this.debug.ghost) return;
    if (this.debug.god) {
      if (fall) {
        p.x = this.boss ? arenaX(this.boss.b) + 40 : this.checkpoint;
        p.y = 120;
        p.vy = 0;
      }
      return;
    }
    if (!fall) {
      if (p.guard && p.blockCD <= 0 && p.stamina >= 12) {
        p.blockCD = 0.29;
        p.regen = 0.52;
        p.stamina -= 12;
        this.sounds.push("block");
        this.burst(p.x + 8 * p.dir, p.y - 10, gold);
        if (p.parry > 0 && source) {
          source.stagger = 1.45;
          source.cool = 1.7;
          source.lunge = source.vx = 0;
          p.riposte = 1.35;
          p.stamina = Math.min(100, p.stamina + 6);
          this.announce("Parade · Jetzt kontern!");
        }
        return;
      }
      if ((p.guard && p.blockCD > 0) || p.inv > 0 || p.dash > 0) return;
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
  hit(e: Enemy, dmg: number, weapon = 0, height = e.y - 10, critical = false) {
    if (e.hidden || e.life <= 0) return;
    if (
      (e.b === 8 && e.kind === 3 && e.mark <= 0) ||
      e.shield ||
      (e.b === 23 &&
        e.kind === 3 &&
        (e.unlocked < e.stage || (e.stage === 3 && e.unlocked < 4)))
    )
      return;
    if (e.mark > 0) dmg *= 1.35;
    if (e.ward > 0 && weapon !== 8) dmg *= 0.45;
    if (e.shielding && weapon !== 6 && weapon !== 8 && !critical) {
      e.deflect = 0.34;
      this.sounds.push("block");
      this.burst(e.x, e.y - 12, gold);
      return;
    }
    const spec = e.profile;
    if (spec) {
      if (weapon === spec[4]) dmg *= 1.6;
      if (weapon === spec[5]) dmg *= 0.36;
      if (e.shielding && weapon === 6) {
        e.stagger = 0.72;
        dmg *= 0.7;
      }
    } else if (weapon === e.b + 1 || (e.b === 4 && weapon === 4)) dmg += 2;
    e.life -= Math.max(1, Math.round(dmg * (critical ? 1.6 : 1)));
    if (e.kind === 3 && spec && e.stage < 3)
      e.life = Math.max((e.max * (3 - e.stage)) / 3, e.life);
    if (e.kind === 3 && e.b < 5 && e.stage === 1)
      e.life = Math.max(e.max / 2 - 0.01, e.life);
    if (e.kind === 3 && e.b >= 8 && e.stage < (e.b === 23 ? 3 : 2))
      e.life = Math.max(e.max * (1 - e.stage / (e.b === 23 ? 3 : 2)), e.life);
    if (!this.castle) this.splatter(e, height);
    if (
      spec &&
      e.kind !== 3 &&
      !e.severed &&
      (critical || weapon === 6) &&
      abs(height - e.y + 12) <= 5
    ) {
      e.severed = true;
      e.stagger = 0.55;
      e.lunge = 0;
      e.vx = 0;
      this.limbs.push({
        x: e.x,
        y: height,
        vx: 72 * e.facing,
        vy: -104,
        t: 1.55,
        arm: spec[2],
        dir: e.facing,
      });
      this.announce(spec[0] + " · entwaffnet");
    }
    e.flash = 0.1;
    if (e.life > 0) this.sounds.push("impact");
    else {
      this.dirty = true;
      for (const rider of this.players) rider.recharge(1);
      this.sounds.push("defeat");
      this.burst(e.x, e.y - 15, realms[biomes[e.b]][4], true);
    }
  }
  splatter(e: Enemy, y: number) {
    for (let j = 0; j < 38; j++) {
      const v = Math.random() * 135,
        a = Math.random() * PI * 2;
      this.particles.push({
        x: e.x,
        y,
        vx: cos(a) * v,
        vy: sin(a) * v - 44,
        t: 0.2 + Math.random() * 0.42,
        col: j % 4 ? "#b30823" : "#fa3245",
        size: j % 6 ? 1 + Math.random() * 1.7 : 4,
      });
    }
    const k = floor(e.x / sector);
    const tile = paths[k]
      ?.filter(
        (f) =>
          e.x >= k * sector + f.x &&
          e.x <= k * sector + f.x + f.w &&
          f.y >= e.y - 4,
      )
      .sort((a, b) => a.y - b.y)[0];
    if (tile) this.stains.push({ x: e.x, y: tile.y, pool: true, t: 7 });
  }
  footprints(p: Rider, distance: number) {
    if (!p.ground) return;
    if (
      this.stains.some(
        (s) => s.pool && abs(s.y - p.y) < 4 && abs(s.x - p.x) < 11,
      )
    )
      p.stain = 112;
    if (p.stain <= 0) return;
    p.stain -= distance;
    p.stride += distance;
    if (p.stride >= 10) {
      p.stride = 0;
      this.stains.push({
        x: p.x + p.dir * (p.slide > 0 ? 9 : 3),
        y: p.y,
        pool: false,
        t: 1.9,
      });
    }
  }
  targets() {
    return this.castle?.guards ?? (this.boss ? [this.boss] : this.foes);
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
    owner?: Enemy,
    damage = 0,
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
      owner,
      damage,
    });
  }
  attack(p: Rider, tapped = true) {
    const w = p.weapon,
      style = styles[w];
    if (
      p.stamina < style.cost ||
      p.windup > 0 ||
      p.guard ||
      p.dash > 0 ||
      p.cool > 0
    )
      return;
    p.stamina -= style.cost;
    p.regen = 0.42;
    p.combo =
      p.chain > 0 && (tapped || w < 5)
        ? (p.combo + 1) % style.damage.length
        : 0;
    p.chain = style.rest + 0.42;
    p.cool = style.rest;
    p.windup = style.wind;
    beginSwing(p);
    p.swing = style.wind + swingDuration;
  }
  release(p: Rider) {
    const w = p.weapon,
      style = styles[w];
    p.swing = swingDuration;
    if (w >= 7) {
      this.sounds.push(
        (["blade", "hammer", "chain", "spear", "shot", "gust"] as Effect[])[
          w - 7
        ],
      );
      return;
    }
    this.sounds.push(w === 1 ? "spear" : style.reach.length ? "blade" : "shot");
    if (style.reach.length) return;
    const aim = this.targets()
      .filter(
        (e) =>
          e.life > 0 &&
          !e.hidden &&
          (e.x - p.x) * p.facing >= 0 &&
          abs(e.x - p.x) < 300,
      )
      .sort((a, b) => abs(a.x - p.x) - abs(b.x - p.x))[0];
    const angle = aim
      ? Math.atan2(aim.y - (aim.kind === 3 ? 21 : 8) - p.y + 10, aim.x - p.x)
      : p.facing === 1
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
        undefined,
        style.damage[p.combo],
      );
  }
}
