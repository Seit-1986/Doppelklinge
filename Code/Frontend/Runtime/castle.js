"use strict";
// Im Schloss ist Rider.y die Tiefe auf dem Boden, altitude die Höhe darüber.
const halls = ["Kreuzhalle", "Käsekeller", "Pendelchor", "Wachgruft", "Osttor"];
const doors = [
    [0, 120],
    [200, 0],
    [200, 240],
    [400, 120],
];
const distanceTo = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Der Eidritter überquert Abgründe schwebend. Die Bindung gilt auch bei
// Portalen und schnellen Spurten, unabhängig von Ziel und Kameraposition.
function escort(g, p, dt) {
    const lead = g.players[0];
    if (p.dead) {
        p.x = lead.x;
        p.y = lead.y;
        if ((p.dead -= dt) > 0)
            return;
        p.dead = 0;
        p.hp = g.health;
        p.inv = 1.5;
    }
    let target, range = 104;
    if (!g.debug.peace)
        for (const e of g.targets()) {
            if (e.life <= 0 || e.hidden || abs(lead.x - e.x) > range)
                continue;
            const gap = distanceTo(lead, e);
            if (gap < range) {
                range = gap;
                target = e;
            }
        }
    const dir = target ? Math.sign(target.x - lead.x) || 1 : lead.dir;
    const dx = (target
        ? target.x - dir * 18
        : lead.x - 26 * dir + 8 * sin(g.elapsed * 2)) - p.x;
    const dy = (target?.y ?? lead.y) - p.y - (g.castle ? 8 : 3 + sin(g.elapsed * 4) * 2);
    p.vx = clamp(dx * 9, -212, 212);
    p.vy = clamp(dy * 10, -235, 235);
    p.x += dt * p.vx;
    p.y += dt * p.vy;
    if (distanceTo(p, lead) > 118) {
        p.x = lead.x - 14 * dir;
        p.y = lead.y;
    }
    p.altitude = lead.altitude;
    p.ground = lead.ground;
    if (g.castle) {
        p.x = clamp(p.x, 9, 391);
        p.y = clamp(p.y, 9, 231);
    }
    p.dir = dir;
    p.tilt += clamp(dir - p.tilt, -dt * 12, dt * 12);
    p.yaw +=
        Math.atan2(sin((dir * PI) / 2 - p.yaw), cos((dir * PI) / 2 - p.yaw)) *
            Math.min(1, dt * 15);
    p.inv -= dt;
    p.cool -= dt;
    p.swing -= dt;
    if (target && distanceTo(p, target) < 34 && p.cool <= 0) {
        beginSwing(p);
        p.cool = 0.78;
        g.strike(p, target, target.kind === 3 ? 3 : 2, p.weapon, false, target.shielding && target.facing === dir);
        g.sounds.push("spear");
    }
}
class Castle {
    constructor(area = 0, seals = 0) {
        this.area = area;
        this.seals = seals;
        this.room = 0;
        this.clock = 0;
        this.wave = 0;
        this.picked = 0;
        this.guards = [];
    }
    get cheese() {
        return [
            [63, 48],
            [333, 188],
            [200 + 95 * cos(this.clock * 2), 90 + 49 * sin(this.clock * 3)],
        ];
    }
    get pendulum() {
        const a = 1.16 * sin(this.clock * 3);
        return { x: 200 + 118 * sin(a), h: 125 - 118 * cos(a) };
    }
    get hint() {
        if (this.room === 0)
            return ("← Käsekeller   ·   ↑ Pendelchor   ·   ↓ Wachgruft   ·   Osttor → " +
                [1, 2, 4].filter((i) => this.seals & i).length +
                "/3");
        if (this.room === 4)
            return "Durch das östliche Tor ins Splitterreich →";
        if (this.seals & (1 << (this.room - 1)))
            return ("Siegel gebrochen · zurück zur Kreuzhalle " +
                ["", "→", "↓", "↑"][this.room]);
        return [
            "",
            "Der Käse flieht! Fang alle drei Laibe.",
            "Weiche dem Pendel aus · blaue Sprungplatte → schwebende Glocke",
            "Besiege die Totenwache · Welle " + this.wave + "/2",
        ][this.room];
    }
    enter(g, room = 0, from = -1) {
        this.room = room;
        this.clock = this.wave = this.picked = 0;
        this.guards = [];
        g.shots = [];
        g.particles = [];
        g.limbs = [];
        g.stains = [];
        g.ttl = 0;
        const [x, z] = doors[from] ?? [200, 120];
        for (const p of g.players) {
            p.x = clamp(x, 30, 370) + p.id * 15;
            p.y = clamp(z, 28, 212);
            p.altitude = p.vy = p.windup = p.swing = p.spin = p.thrust = 0;
            p.inv = 1;
            p.ground = true;
        }
        if (room === 3 && !(this.seals & 4))
            this.spawn(g);
        g.sounds.push("gate");
    }
    spawn(g) {
        this.wave++;
        for (const i of [0, 1]) {
            const e = new Enemy(5, 70 + i * 260, 176, 1, g.count === 2, [2, 3, 4, 7][i + 2 * (this.wave - 1)]);
            e.life = e.max = 10 * this.wave * g.count;
            e.cool = 0.7 + i * 0.42;
            this.guards.push(e);
        }
    }
    traverse(g, p) {
        const door = doors.findIndex(([x, z]) => Math.hypot(x - p.x, z - p.y) < 25 &&
            (x === 200 ? abs(z - p.y) : abs(x - p.x)) <= 8);
        if (door < 0)
            return false;
        if (this.room === 4 && door === 3) {
            g.castle = undefined;
            g.dirty = true;
            g.reset();
            g.announce("Osttor · " + realms[biomes[g.area]][0]);
            return true;
        }
        if (!this.room) {
            if (door === 3 && this.seals !== 7 && !g.debug.ghost) {
                g.announce("Drei Siegel versperren das Osttor");
                return false;
            }
            this.enter(g, door + 1, 3 - door);
            return true;
        }
        if (door !== 4 - this.room)
            return false;
        this.enter(g, 0, 3 - door);
        return true;
    }
    move(g, p, dt) {
        if (p.dead) {
            if ((p.dead -= dt) > 0)
                return;
            p.dead = 0;
            p.inv = 2;
            p.hp = g.health;
        }
        for (const key of [
            "inv",
            "cool",
            "swing",
            "regen",
            "spin",
            "switchTime",
        ])
            p[key] -= dt;
        const [left, right, up, down, fire, swap, art] = g.layout[p.id];
        const x = +keys.has(right) - +keys.has(left), z = +keys.has(down) - +keys.has(up);
        const speed = (p.windup ? 71 : 155) / Math.max(1, Math.hypot(x, z));
        p.vx = x * speed;
        p.x = clamp(p.x + p.vx * dt, 8, 392);
        p.y = clamp(p.y + z * speed * dt, 8, 232);
        if (x)
            p.dir = x;
        if (x || z) {
            const delta = Math.atan2(x, z) - p.yaw;
            p.yaw += Math.atan2(sin(delta), cos(delta)) * Math.min(1, dt * 19);
            p.stride += dt * 16;
        }
        if (this.room === 2 && p.ground && Math.hypot(p.x - 200, p.y - 97) < 21) {
            p.vy = 210;
            g.sounds.push("jump");
        }
        p.vy -= 475 * dt;
        p.altitude = Math.max(0, p.altitude + p.vy * dt);
        p.ground = !p.altitude;
        if (p.ground)
            p.vy = 0;
        if (p.regen <= 0)
            p.stamina = Math.min(100, p.stamina + dt * 42);
        if (pressed.has(swap))
            g.swap(p);
        p.loadBolt(keys.has(fire), dt);
        if (pressed.has(art))
            g.special(p);
        if (p.spin > 0 && p.weapon === 12)
            g.reflect(p, 128);
        if (p.spin <= 0.19)
            p.thrust = 0;
        if (p.thrust) {
            p.x = clamp(p.x + sin(p.yaw) * p.thrust * dt, 8, 392);
            p.y = clamp(p.y + cos(p.yaw) * p.thrust * dt, 8, 232);
        }
        if (p.windup > 0) {
            p.windup = Math.max(0, p.windup - dt);
            if (!p.windup) {
                const style = styles[p.weapon], reach = style.reach[p.combo];
                const nearby = this.guards
                    .filter((e) => e.life > 0)
                    .sort((a, b) => distanceTo(a, p) - distanceTo(b, p));
                if (nearby.length) {
                    const e = nearby[0];
                    p.facing = p.dir = Math.sign(e.x - p.x) || 1;
                    p.yaw = Math.atan2(e.x - p.x, e.y - p.y);
                }
                g.release(p);
                for (const e of nearby)
                    if (distanceTo(p, e) < reach + 6)
                        g.strike(p, e, style.damage[p.combo], p.weapon, false, p.combo === style.damage.length - 1);
            }
        }
        else if (readyAttack(p, pressed.has(fire), keys.has(fire), dt))
            g.attack(p);
    }
    update(g, dt) {
        this.clock += dt;
        g.elapsed += dt;
        g.ttl -= dt;
        for (const p of g.players)
            p.recharge(dt * 0.32);
        for (const p of g.humans) {
            this.move(g, p, dt);
            if (!p.dead && this.traverse(g, p))
                return;
        }
        if (g.companion)
            escort(g, g.companion, dt);
        for (const e of this.guards) {
            if (e.life <= 0 || g.debug.peace)
                continue;
            e.flash -= dt;
            e.mark -= dt;
            if ((e.stagger -= dt) > 0)
                continue;
            const q = g.humans.find((p) => !p.dead) ?? g.players[0];
            const gap = distanceTo(e, q), a = Math.atan2(q.y - e.y, q.x - e.x);
            e.facing = Math.sign(q.x - e.x) || 1;
            if (gap > (e.type === 3 ? 115 : 21)) {
                e.x += cos(a) * dt * 55;
                e.y += sin(a) * dt * 55;
            }
            if ((e.cool -= dt) <= 0) {
                e.cool = 1.48;
                if (gap < 34)
                    g.hurt(q, false, e);
                else
                    for (const offset of e.type === 3 ? [-0.23, 0, 0.23] : [0])
                        g.shoot(e.x, e.y - 10, 134 * cos(a + offset), 134 * sin(a + offset), red, 4, "normal", 0, e);
            }
        }
        g.shots = g.shots.filter((s) => g.project(s, dt) && s.x > 0 && s.x < 400 && s.y < 240);
        const bit = 1 << (this.room - 1);
        if (this.room > 0 && this.room < 4 && !(this.seals & bit)) {
            let done = false;
            if (this.room === 1) {
                this.cheese.forEach(([x, z], i) => {
                    if (!(this.picked & (1 << i)) &&
                        g.humans.some((p) => !p.dead && Math.hypot(p.x - x, p.y - z) < 22)) {
                        this.picked |= 1 << i;
                        g.sounds.push("pickup");
                    }
                });
                done = this.picked === 7;
            }
            else if (this.room === 2) {
                const { x, h } = this.pendulum;
                for (const p of g.humans) {
                    if (!g.debug.peace &&
                        Math.hypot(p.x - x, p.y - 135, p.altitude + 10 - h) < 26)
                        g.hurt(p);
                    if (!p.dead && Math.hypot(p.x - 200, p.y - 52, p.altitude - 43) < 24)
                        done = true;
                }
            }
            else if (this.guards.every((e) => e.life <= 0) || g.debug.peace) {
                if (this.wave === 1 && !g.debug.peace)
                    this.spawn(g);
                else
                    done = true;
            }
            if (done) {
                this.seals |= bit;
                g.dirty = true;
                g.sounds.push("seal");
                g.shots = [];
                g.announce("Siegel gebrochen!");
            }
        }
        if (g.humans.every((p) => p.dead))
            g.reset();
        g.particles = g.particles.filter((f) => {
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            return (f.t -= dt) > 0;
        });
        g.limbs = g.limbs.filter((l) => (l.t -= dt) > 0);
    }
}
