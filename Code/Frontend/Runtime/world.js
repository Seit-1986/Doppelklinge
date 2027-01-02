"use strict";
const duoKeys = [
    ["KeyA", "KeyD", "KeyW", "KeyS", "Tab", "KeyQ", "ShiftLeft"],
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyN", "Space", "KeyM"],
];
const soloKeys = [
    [...duoKeys[0].slice(0, 4), "KeyN", "Space", "KeyM"],
    Array(7).fill(""),
];
let controls = soloKeys;
const keys = new Set(), pressed = new Set();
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
class DebugOptions {
    constructor() {
        this.god = false;
        this.ghost = false;
        this.peace = false;
        this.boxes = false;
        this.stats = false;
        this.speed = 1;
    }
    get active() {
        return (this.god ||
            this.ghost ||
            this.peace ||
            this.boxes ||
            this.stats ||
            this.speed !== 1);
    }
}
class Rider {
    recharge(amount) {
        for (let i = 0; i < this.charges.length; i++)
            this.charges[i] = Math.min(3, this.charges[i] + amount);
    }
    loadBolt(held, dt) {
        this.chargeTime = this.weapon === 11 && held ? this.chargeTime + dt : 0;
        if (this.chargeTime >= 1.55) {
            this.charges[11] = 3;
            this.chargeTime = 0;
        }
    }
    constructor(id, weapon = 0) {
        this.id = id;
        this.weapon = weapon;
        this.yaw = 0;
        this.charges = Array(13).fill(0);
        this.altitude = 0;
        this.slide = 0;
        this.spin = 0;
        this.switchTime = 0;
        this.tilt = 1;
        this.airborne = "";
        this.aim = 0;
        this.chargeTime = 0;
        this.thrust = 0;
        this.exposure = 0;
        this.bubble = 0;
        this.slideHeld = false;
        this.stamina = 100;
        this.regen = 0;
        this.parry = 0;
        this.riposte = 0;
        this.windup = 0;
        this.combo = 0;
        this.chain = 0;
        this.double = false;
        this.lastTap = 0;
        this.tapWindow = 0;
        this.stain = 0;
        this.stride = 0;
        this.nearFire = -1;
        this.x = 0;
        this.y = 204;
        this.vx = 0;
        this.vy = 0;
        this.hp = 5;
        this.inv = 1;
        this.dead = 0;
        this.ground = true;
        this.dir = 1;
        this.jumps = 0;
        this.grace = 0.1;
        this.guard = false;
        this.blockCD = 0;
        this.dash = 0;
        this.dashCD = 0;
        this.cool = 0;
        this.swing = 0;
        this.queued = 0;
        this.facing = 1;
        this.contacts = new Set();
    }
}
class Enemy {
    get shielding() {
        return ((this.profile?.[1] === "Wache" || this.breed === 0) &&
            this.stagger <= 0 &&
            this.lunge <= 0 &&
            this.cool > 0.26 &&
            !this.severed);
    }
    constructor(b, home, base, kind, duo = false, type = -1) {
        this.b = b;
        this.home = home;
        this.base = base;
        this.kind = kind;
        this.type = type;
        this.breed = -1;
        this.mark = 0;
        this.ward = 0;
        this.target = 0;
        this.targetY = 0;
        this.shield = false;
        this.timer = 0;
        this.unlocked = 0;
        this.stage = 1;
        this.stagger = 0;
        this.deflect = 0;
        this.severed = false;
        this.facing = -1;
        this.lunge = 0;
        this.cool = 1.2;
        this.turn = 0;
        this.flash = 0;
        this.hidden = false;
        this.vx = 0;
        this.x = home;
        this.y = base;
        this.phase = home % 17;
        if (b >= 5 && b < 8)
            this.profile =
                kind === 3 ? generals[b - 5] : legions[b - 5][Math.max(0, type)];
        else if (type === 20)
            this.profile = sentinel;
        this.life = this.max =
            kind === 3
                ? Math.round(([57, 72, 81, 96, 132, 150, 180, 210][b] || 126) * (duo ? 1.45 : 1))
                : this.profile
                    ? (b < 5
                        ? 9
                        : 13 + b + (type % 4) + (this.profile[1] === "Wache" ? 5 : 0)) *
                        (duo ? 1.4 : 1)
                    : 5 + Math.min(b, 10);
        this.shield = kind === 3 && b === 9;
    }
}
function migrate(data) {
    const b = clamp(floor(data.level / 3), 0, 3);
    // Drei frühere Reiche entsprechen einem Biom. Innerhalb des Abschnitts
    // am letzten sicheren Feuer fortsetzen, nie vor einem unerreichbaren Siegel.
    const stage = clamp(data.level, 0, 12);
    const progress = stage === 12 ? 3 : (stage % 3) + clamp(data.n, 0, 16) / 17;
    const checkpoint = stage === 12
        ? entry(4)
        : progress >= 2.7
            ? fires[b * 5 + 4]
            : progress >= 2
                ? fires[b * 5 + 3]
                : progress >= 1
                    ? fires[b * 5 + 2]
                    : entry(b);
    const weapons = data.weapons.map((v) => clamp(v, 0, 2));
    const unlocked = Array.from(new Set([
        0,
        ...weapons,
        ...Array.from({ length: b + Number(progress >= 1) }, (_, i) => i + 1),
    ]));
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
    film(kind, id) {
        this.films.push({ kind, id, age: 0 });
    }
    get humans() {
        return this.count === 1 ? [this.players[0]] : this.players;
    }
    get layout() {
        return this.count === 1 ? soloKeys : duoKeys;
    }
    get companion() {
        return this.count === 1 ? this.players[1] : undefined;
    }
    swap(p) {
        if (p.windup > 0 || p.spin > 0)
            return;
        p.switchTime = 0.34;
        p.chargeTime = p.queued = p.swing = p.chain = 0;
        p.weapon =
            this.unlocked[(this.unlocked.indexOf(p.weapon) + 1) % this.unlocked.length];
        this.dirty = true;
    }
    get dashUnlocked() {
        return this.wins[4];
    }
    chapter(b) {
        return this.direct || available(b, this.wins);
    }
    constructor(count, data, travel, direct = data?.direct ?? false) {
        this.count = count;
        this.films = [];
        this.debug = new DebugOptions();
        this.assisted = false;
        this.dew = [];
        this.foes = [];
        this.traps = [];
        this.barriers = [];
        this.stains = [];
        this.limbs = [];
        this.seals = puzzles();
        this.boss = null;
        this.shots = [];
        this.particles = [];
        this.sounds = [];
        this.checkpoint = entry(0);
        this.lit = new Set();
        this.wins = biomes.map(() => false);
        this.unlocked = [0];
        this.secrets = new Set();
        this.replay = -1;
        this.direct = false;
        this.elapsed = 0;
        this.ttl = 0;
        this.notice = "";
        this.shake = 0;
        this.camera = 0;
        this.zoom = 1;
        this.dirty = false;
        this.heart = false;
        this.ended = false;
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
            if (travel !== undefined)
                this.replay = -1;
            this.unlocked = data.unlocked.slice();
            this.seals.forEach((s, i) => (s.open = !!data.opened[i]));
        }
        for (let w = 7; w < 13; w++)
            if (!this.unlocked.includes(w))
                this.unlocked.push(w);
        this.players = Array.from({ length: 2 }, (_, id) => new Rider(id, data?.weapons[id] ?? 0));
        for (let k = 0; k < 56; k++) {
            const b = region(k * sector), i = k % 14;
            if ([5, 8, 10].includes(i) || paths[k].length === 1)
                continue;
            const peak = paths[k].find((f) => f.ledge && f.y === 89);
            if (peak) {
                const x = k * sector + peak.x + peak.w / 2;
                this.dew.push({ x, y: peak.y });
                this.foes.push(new Enemy(b, x - 90, 107, 0));
            }
            const floorTiles = paths[k].filter((f) => !f.ledge);
            for (const j of [1, 2, 3]) {
                const f = floorTiles[j], x = k * sector + f.x + f.w / 2;
                if (j === ((i + b) % 3) + 1)
                    this.traps.push({ x, y: f.y });
                else
                    this.foes.push(new Enemy(b, x, f.y, (j + i + 2 * b) % 3));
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
                const guards = [];
                for (const j of [1, 3]) {
                    const tile = tiles[tiles.length === 1 ? 0 : j];
                    const x = start + (tiles.length === 1 ? j * 114 + 55 : tile.x + tile.w / 2);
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
            const start = realmStart(b), k = biomeKind(b);
            const climb = start + (b === 4 ? 0 : 8 * sector);
            const secret = paths[climb / sector].find((f) => f.x === 38);
            this.dew.push({ x: climb + 62, y: secret.y });
            if (b < 8)
                continue;
            for (const i of [0, 1, 2, 3, 4, 6, 7, 8, 9, 11]) {
                const x = start + i * sector, floorTiles = paths[x / sector].filter((f) => !f.ledge);
                const guards = [];
                for (const j of [1, 3]) {
                    const tile = floorTiles[j] ?? floorTiles[0];
                    const home = x + (floorTiles.length === 1 ? j * 102 + 51 : tile.x + tile.w / 2);
                    const e = new Enemy(b, home, tile.y, j % 3, count === 2);
                    const pool = [0, 1, 2, 3, 6, 7, 8, 9];
                    e.breed =
                        i === 8
                            ? 9
                            : j === 1 && i % 2 === 0
                                ? [5, 1, 4, 3, 7, 9, 8, 6][k - 8]
                                : pool[(i * 3 + j + b) % 8];
                    if (k === 10)
                        e.breed = j === 1 ? 4 : i % 2 ? 3 : 2;
                    if (k === 11 && j === 1)
                        e.breed = 3;
                    this.foes.push(e);
                    guards.push(e);
                }
                if (i === 4 || i === 11)
                    this.barriers.push({ x: x + 452, guards });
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
        if (this.count === 1)
            return this.players[0].x;
        return this.players.reduce((sum, p) => sum + p.x, 0) / this.players.length;
    }
    get area() {
        return this.castle?.area ?? region(this.focus);
    }
    snapshot() {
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
    announce(msg) {
        this.notice = msg;
        this.ttl = 2.45;
    }
    burst(x, y, col, big = false) {
        this.shake = big ? 4 : 1.3;
        for (let i = 0; i < (big ? 65 : 12); i++) {
            const a = Math.random() * 2 * PI, v = Math.random() * (big ? 175 : 75);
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
    restoreFire() {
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
            if (p === this.companion)
                p.cool = 0.25;
            p.hp = this.health;
        }
        this.camera = clamp(this.focus, 240 / this.zoom, edge - 240 / this.zoom);
        this.light(this.checkpoint);
    }
    light(x) {
        this.checkpoint = x;
        this.lit.add(x);
        this.dirty = true;
        this.sounds.push("torch");
        this.burst(x, 192, gold);
        for (const p of this.players)
            if (!p.dead)
                p.hp = this.health;
        this.announce("✦  Leuchtfeuer  ·  " + realms[biomes[region(x)]][5]);
    }
    hurt(p, fall = false, source) {
        if (p.dead || this.debug.ghost)
            return;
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
            if ((p.guard && p.blockCD > 0) || p.inv > 0 || p.dash > 0)
                return;
        }
        this.burst(p.x, p.y - 10, p.id ? blue : red);
        this.sounds.push("hurt");
        p.inv = 1.4;
        if (fall || --p.hp <= 0) {
            p.hp = 0;
            p.dead = 2;
            p.guard = false;
        }
        else
            p.vy = -90;
    }
    hit(e, dmg, weapon = 0, height = e.y - 10, critical = false) {
        if (e.hidden || e.life <= 0)
            return;
        if ((e.b === 8 && e.kind === 3 && e.mark <= 0) ||
            e.shield ||
            (e.b === 23 &&
                e.kind === 3 &&
                (e.unlocked < e.stage || (e.stage === 3 && e.unlocked < 4))))
            return;
        if (e.mark > 0)
            dmg *= 1.35;
        if (e.ward > 0 && weapon !== 8)
            dmg *= 0.45;
        if (e.shielding && weapon !== 6 && weapon !== 8 && !critical) {
            e.deflect = 0.34;
            this.sounds.push("block");
            this.burst(e.x, e.y - 12, gold);
            return;
        }
        const spec = e.profile;
        if (spec) {
            if (weapon === spec[4])
                dmg *= 1.6;
            if (weapon === spec[5])
                dmg *= 0.36;
            if (e.shielding && weapon === 6) {
                e.stagger = 0.72;
                dmg *= 0.7;
            }
        }
        else if (weapon === e.b + 1 || (e.b === 4 && weapon === 4))
            dmg += 2;
        e.life -= Math.max(1, Math.round(dmg * (critical ? 1.6 : 1)));
        if (e.kind === 3 && spec && e.stage < 3)
            e.life = Math.max((e.max * (3 - e.stage)) / 3, e.life);
        if (e.kind === 3 && e.b < 5 && e.stage === 1)
            e.life = Math.max(e.max / 2 - 0.01, e.life);
        if (e.kind === 3 && e.b >= 8 && e.stage < (e.b === 23 ? 3 : 2))
            e.life = Math.max(e.max * (1 - e.stage / (e.b === 23 ? 3 : 2)), e.life);
        if (!this.castle)
            this.splatter(e, height);
        if (spec &&
            e.kind !== 3 &&
            !e.severed &&
            (critical || weapon === 6) &&
            abs(height - e.y + 12) <= 5) {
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
        if (e.life > 0)
            this.sounds.push("impact");
        else {
            this.dirty = true;
            for (const rider of this.players)
                rider.recharge(1);
            this.sounds.push("defeat");
            this.burst(e.x, e.y - 15, realms[biomes[e.b]][4], true);
        }
    }
    splatter(e, y) {
        for (let j = 0; j < 38; j++) {
            const v = Math.random() * 135, a = Math.random() * PI * 2;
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
            ?.filter((f) => e.x >= k * sector + f.x &&
            e.x <= k * sector + f.x + f.w &&
            f.y >= e.y - 4)
            .sort((a, b) => a.y - b.y)[0];
        if (tile)
            this.stains.push({ x: e.x, y: tile.y, pool: true, t: 7 });
    }
    footprints(p, distance) {
        if (!p.ground)
            return;
        if (this.stains.some((s) => s.pool && abs(s.y - p.y) < 4 && abs(s.x - p.x) < 11))
            p.stain = 112;
        if (p.stain <= 0)
            return;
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
    shoot(x, y, vx, vy, color, r = 3, kind = "normal", weapon = 0, owner, damage = 0) {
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
    attack(p, tapped = true) {
        const w = p.weapon, style = styles[w];
        if (p.stamina < style.cost ||
            p.windup > 0 ||
            p.guard ||
            p.dash > 0 ||
            p.cool > 0)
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
    release(p) {
        const w = p.weapon, style = styles[w];
        p.swing = swingDuration;
        if (w >= 7) {
            this.sounds.push(["blade", "hammer", "chain", "spear", "shot", "gust"][w - 7]);
            return;
        }
        this.sounds.push(w === 1 ? "spear" : style.reach.length ? "blade" : "shot");
        if (style.reach.length)
            return;
        const aim = this.targets()
            .filter((e) => e.life > 0 &&
            !e.hidden &&
            (e.x - p.x) * p.facing >= 0 &&
            abs(e.x - p.x) < 300)
            .sort((a, b) => abs(a.x - p.x) - abs(b.x - p.x))[0];
        const angle = aim
            ? Math.atan2(aim.y - (aim.kind === 3 ? 21 : 8) - p.y + 10, aim.x - p.x)
            : p.facing === 1
                ? 0
                : PI;
        for (const d of w === 3 ? [-0.22, 0, 0.22] : [0])
            this.shoot(p.x, p.y - 10, cos(angle + d) * 280, sin(angle + d) * 280, realms[biomes[w - 1]][4], w === 4 ? 5 : 3, "ally", w, undefined, style.damage[p.combo]);
    }
}
