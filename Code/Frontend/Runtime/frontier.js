"use strict";
// Die zweite Achse ist Höhe in der Seitenansicht, Bodentiefe im Arenaraum.
class Frontier extends Journey {
    constructor() {
        super(...arguments);
        this.story = "";
        this.storyTime = 0;
        this.mode = "Seite";
        this.nextMode = "Seite";
        this.curtain = 0;
        this.lift = 0;
        this.ambience = 0;
        this.thunder = 0;
        this.seen = new Set();
        this.broken = new Map();
    }
    get air() {
        return climate(this.area, this.elapsed);
    }
    get chamber() {
        if (this.castle)
            return undefined;
        const focus = this.focus;
        return this.seals.find((s) => !s.open && focus >= s.x && focus < s.x + sector);
    }
    get lava() {
        return this.boss?.b === 14
            ? Math.max(-121, 243 - this.boss.timer * 9)
            : 218 + 13 * sin(this.elapsed * 1.6);
    }
    prepare(dt) {
        const e = this.boss, task = this.chamber?.task;
        const desired = e?.b === 12 || task === "core"
            ? "Vogelblick"
            : e?.b === 23 && e.stage === 3
                ? "Schwebeduell"
                : task === "prism" ||
                    (e?.b === 8 && e.stage === 2) ||
                    (e?.b === 23 && e.stage === 2)
                    ? "Schrägsicht"
                    : "Seite";
        if (desired !== this.nextMode) {
            this.nextMode = desired;
            this.curtain = 0.38;
            this.sounds.push("view");
        }
        if (this.curtain > 0) {
            this.curtain -= dt;
            if (this.curtain <= 0) {
                this.mode = desired;
                this.shots = [];
                for (const p of this.players) {
                    p.vy = p.vx = p.dash = p.slide = p.thrust = 0;
                    p.inv = 1;
                    p.y = desired === "Seite" ? 120 : 155;
                    p.jumps = 0;
                }
                this.announce(desired +
                    (desired === "Seite"
                        ? " · Springen wieder aktiv"
                        : " · Alle Richtungen frei bewegen"));
            }
            return true;
        }
        const air = this.air;
        if ((this.ambience -= dt) <= 0) {
            this.ambience = 1.1;
            if (air.rain || air.water || abs(air.wind) > 20)
                this.sounds.push(air.water ? "tide" : air.rain ? "rain" : "gust");
        }
        if ((this.thunder -= dt) < 0 && air.storm) {
            this.thunder = 3.5;
            const high = this.players
                .filter((p) => !p.dead)
                .sort((a, b) => a.y - b.y)[0];
            if (high)
                this.shoot(high.x, 0, 0, 0, gold, 9, "bolt");
        }
        for (const s of this.seals)
            if (!s.open && s.timer > 0 && (s.timer -= dt) <= 0)
                s.step = 0;
        for (const e of this.targets()) {
            e.mark -= dt;
            e.ward -= dt;
        }
        return false;
    }
    complete(s) {
        s.open = this.dirty = true;
        this.sounds.push("seal");
        this.burst(s.x + 438, 182, gold, true);
        this.announce("Durchgang geöffnet");
    }
    interact(p, s, tap, dt) {
        const x = p.x - s.x, t = s.task, points = fixtures(s);
        const i = points.findIndex(([a, b]) => abs(a - x) < 23 && abs(b - p.y) < 23);
        let done = false;
        if (t === "push" && p.ground && abs(x - s.block) < 25) {
            if (p.vx > 0 && x <= s.block)
                s.block = clamp(x + 17, 150, 320);
            done = s.block >= 319;
        }
        if (i >= 0) {
            switch (t) {
                case "key":
                case "climb":
                    done = true;
                    break;
                case "scale":
                    done = p.ground && [6, 8].includes(p.weapon);
                    break;
                case "rain":
                    if (this.air.rain && p.ground)
                        s.step += dt;
                    done = s.step > 1.3;
                    break;
                case "flight":
                    if (i === s.step && (i !== 1 || p.vy <= 0)) {
                        this.sounds.push("pickup");
                        done = ++s.step === 3;
                    }
                    break;
                case "bubble":
                    if (!i) {
                        s.step = 1;
                        p.bubble = 1.55;
                    }
                    else
                        done = p.bubble > 0;
                    break;
                case "prism":
                    if (tap) {
                        s.turn[i] = (s.turn[i] + 1) % 4;
                        done = s.turn[0] === 1 && s.turn[1] === 3;
                        this.sounds.push("bell");
                    }
                    break;
                case "wind":
                    done = tap && this.air.wind > 0;
                    break;
                case "core":
                case "timed":
                    if (tap) {
                        if (!s.step)
                            s.timer = 5;
                        s.step |= 1 << i;
                        done = s.step === 3;
                        this.sounds.push("block");
                    }
                    break;
                case "bell":
                    if (tap && cos(this.elapsed * 4) > 0.3 && s.timer <= 0) {
                        this.sounds.push("bell");
                        s.timer = 0.9;
                        s.turn[0]++;
                        done = s.turn[0] >= 2;
                    }
                    break;
            }
        }
        if (done)
            this.complete(s);
    }
    switchInReach(p, s) {
        if (s.task !== "crack" && s.task !== "hook")
            return false;
        const dx = s.x + fixtures(s)[0][0] - p.x;
        return (p.dir * dx >= -8 &&
            ((s.task === "crack" && p.weapon === 8 && abs(dx) < 61 && p.y > 162) ||
                (s.task === "hook" && p.weapon === 9 && abs(dx) < 175 && abs(dx) > 45)));
    }
    gain(p, w = p.weapon) {
        p.charges[w] = Math.min(3, p.charges[w] + 1);
    }
    strike(p, e, dmg, w = p.weapon, special = false, crit = false) {
        if (e.hidden || e.life <= 0)
            return;
        if (e.b === 23 && e.kind === 3) {
            if (e.stage === 2 && w === 11)
                e.unlocked = 2;
            if (e.stage === 3 && special)
                e.unlocked = Math.max(3, e.unlocked);
        }
        const behind = (p.x - e.x) * e.facing < 0;
        if (w === 8 || (behind && e.breed === 0)) {
            e.stagger = 0.68;
            e.lunge = 0;
        }
        if (w === 9 && e.kind !== 3) {
            e.x = p.x + Math.sign(e.x - p.x) * 24;
            e.y = p.y;
            e.stagger = special ? 1.7 : 0.34;
        }
        if (w === 10 && special && e.kind !== 3) {
            e.x = p.x + p.dir * 96;
            e.y = p.y;
            e.stagger = 1;
        }
        if (w === 7 && special && (e.kind !== 3 || e.b !== 8))
            e.mark = 2;
        if (w === 1 && !special && abs(p.x - e.x) > 39)
            e.stagger = 0.58;
        const hp = e.life;
        this.hit(e, dmg, w, p.y - 11, crit);
        if (!special && hp !== e.life) {
            this.gain(p, w);
            if (w === 5 && crit)
                p.hp = Math.min(this.health, p.hp + 1);
            // Die letzte Doppelklinge reißt eine Lücke, aber nur nach der vollen Folge.
            if (w === 7 && crit)
                e.mark = 1.3;
            if (w === 0 && p.riposte > 0)
                p.stamina = Math.min(100, p.stamina + 22);
        }
    }
    bolt(p, special = false) {
        const w = p.weapon, s = this.chamber;
        const aim = this.targets()
            .filter((e) => e.life > 0 &&
            !e.hidden &&
            (e.x - p.x) * p.dir >= -3 &&
            abs(e.x - p.x) < 410)
            .sort((a, b) => abs(a.x - p.x) - abs(b.x - p.x))[0];
        let x = aim?.x ?? p.x + p.dir * 220, y = aim ? aim.y - (aim.kind === 3 ? 19 : 10) : p.y - 10;
        if (s?.task === "shot" && w === 11) {
            const target = fixtures(s)[s.step];
            x = s.x + target[0];
            y = target[1] - 10;
        }
        const a = Math.atan2(y - p.y + 10, x - p.x);
        this.shoot(p.x, p.y - 10, 340 * cos(a), 340 * sin(a), w === 11 ? gold : blue, special ? 8 : 4, w === 12 ? "gust" : "ally", w, undefined, special ? 18 : w === 12 ? 4 : 8);
        const shot = this.shots[this.shots.length - 1];
        shot.shooter = p;
        shot.special = special;
        if (w === 12)
            shot.life = 0.33;
    }
    release(p) {
        super.release(p);
        const s = this.chamber;
        if (s && this.switchInReach(p, s)) {
            this.gain(p);
            this.burst(p.x, p.y - 8, gold);
        }
        if (p.weapon === 12)
            this.reflect(p, 49);
        if (p.weapon >= 11)
            this.bolt(p);
    }
    special(p) {
        const w = p.weapon;
        if (p.charges[w] < 3 || p.spin > 0 || p.windup > 0 || p.dash > 0)
            return;
        p.charges[w] = 0;
        p.chargeTime = 0;
        p.spin = 0.48;
        p.inv = Math.max(p.inv, 0.43);
        p.cool = 0.52;
        p.swing = 0;
        p.facing = p.dir;
        this.sounds.push("art");
        this.burst(p.x, p.y - 10, blue, true);
        const s = this.chamber;
        if (this.castle) {
            const target = this.targets()
                .filter((e) => e.life > 0)
                .sort((a, b) => distanceTo(a, p) - distanceTo(b, p))[0];
            if (target) {
                p.facing = p.dir = Math.sign(target.x - p.x) || 1;
                p.yaw = Math.atan2(target.x - p.x, target.y - p.y);
            }
        }
        if (s && this.switchInReach(p, s))
            this.complete(s);
        if (w === 11) {
            this.bolt(p, true);
            return;
        }
        if (w < 7) {
            const radius = [82, 116, 245, 200, 170, 54, 102][w];
            if (w === 1)
                p.inv = 1.6;
            if (w === 5)
                p.hp = Math.min(this.health, p.hp + 2);
            for (const e of this.targets())
                if (Math.hypot(p.x - e.x, p.y - e.y) < radius) {
                    if (w === 6)
                        e.stagger = 1.5;
                    this.strike(p, e, [14, 10, 9, 13, 16, 24, 32][w], w, true, true);
                }
            return;
        }
        const reach = [118, 145, 185, 245, 0, 128][w - 7];
        if (w === 7 || w === 10)
            p.thrust = reach / 0.29;
        if (w === 12)
            this.reflect(p, reach);
        for (const e of this.targets())
            if (this.castle
                ? distanceTo(e, p) <= reach &&
                    (!p.thrust ||
                        (e.x - p.x) * sin(p.yaw) + (e.y - p.y) * cos(p.yaw) >= -15)
                : abs(e.x - p.x) <= reach &&
                    abs(e.y - p.y) < (w === 9 ? 130 : 63) &&
                    (!p.thrust || (e.x - p.x) * p.dir >= -15))
                this.strike(p, e, w === 8 ? 32 : 21, w, true);
    }
    reflect(p, range) {
        for (const s of this.shots)
            if (!s.weapon &&
                s.kind !== "bolt" &&
                abs(p.altitude - (s.altitude ?? 0)) < 22 &&
                Math.hypot(s.x - p.x, s.y - p.y + 10) < range) {
                const e = s.owner ?? this.boss;
                const a = e
                    ? Math.atan2(e.y - 18 - s.y, e.x - s.x)
                    : Math.atan2(-s.vy, -s.vx);
                s.vx = 310 * cos(a);
                s.vy = 310 * sin(a);
                s.weapon = 12;
                s.damage = 16;
                s.shooter = p;
                s.life = 1.7;
                s.color = blue;
                if (e?.b === 23 && e.unlocked >= 3 && s.kind === "light")
                    e.unlocked = 4;
                s.altitude = 0;
                if (e?.b === 14) {
                    s.vx = 300 * Math.sign(arenaX(14) + 405 - s.x);
                    s.vy = 0;
                    s.kind = "anvil";
                }
                else
                    s.kind = "mirror";
            }
    }
    environment(p, dt) {
        const b = region(p.x), k = biomeKind(b), x = p.x % sector, i = roomAt(p.x), air = climate(b, this.elapsed);
        if (air.sand && !this.boss && i !== 8) {
            p.exposure = abs((x % 160) - 55) < 34 ? 0 : p.exposure + dt;
            if (p.exposure > 2.65) {
                this.hurt(p);
                p.exposure = 0;
            }
        }
        else
            p.exposure = 0;
        if (k === 14) {
            if (p.y > this.lava)
                this.hurt(p);
            if (i === 6 && x > 172 && x < 304 && p.ground && !this.broken.has(b))
                this.broken.set(b, this.elapsed + 0.65);
            if (this.elapsed > (this.broken.get(b) ?? Infinity) + 3)
                this.broken.delete(b);
        }
        if (k === 13 &&
            i === 8 &&
            abs(x - 225 - 126 * sin(this.elapsed * 1.65)) < 18 &&
            abs(p.y - 82) < 27)
            this.hurt(p);
        if ((i === 8 || (b === 4 && i === 0)) &&
            x < 97 &&
            x > 27 &&
            !this.secrets.has(b)) {
            const alcove = paths[floor(p.x / sector)].find((f) => f.x === 38);
            if (alcove && abs(p.y - alcove.y) < 25) {
                this.secrets.add(b);
                this.dirty = true;
                p.charges.fill(3);
                p.hp = this.health;
                this.announce("Geheimkammer · alle Spezialattacken aufgeladen");
                this.sounds.push("seal");
                this.burst(p.x, p.y - 12, gold, true);
            }
        }
        const e = this.boss;
        if (!e)
            return;
        if (e.b === 9 &&
            e.shield &&
            p.slide > 0 &&
            [110, 365].some((n) => abs(x - n) < 13)) {
            e.shield = false;
            p.dir *= -1;
            p.vy = -144;
            p.slide = p.dash = 0.18;
            this.burst(p.x, p.y - 12, blue, true);
        }
        if (e.b === 10 &&
            abs(x - 136) < 19 &&
            abs(p.y - (205 - ((this.elapsed * 38) % 135))) < 22 &&
            p.bubble <= 0) {
            p.hp = Math.min(this.health, p.hp + 1);
            p.bubble = 2;
        }
        if (e.b === 23 && e.stage === 1 && p.slide > 0)
            e.unlocked = 1;
        if (e.b === 13 &&
            e.cool > 0.65 &&
            pressed.has(this.layout[p.id][4]) &&
            abs(p.y - e.base) < 24 &&
            abs(x - 225) < 55) {
            this.hit(e, 26, 8);
            e.base = Math.max(-316, e.base - 104);
            this.burst(e.x, e.y - 15, gold, true);
        }
    }
    wildlife(e, q, dt) {
        if ((e.stagger -= dt) > 0)
            return;
        const t = this.elapsed * 3 + e.phase, dx = q.x - e.x, dir = Math.sign(dx) || 1;
        if (e.cool > 0.55 && e.breed !== 0)
            e.facing = dir;
        switch (e.breed) {
            case 0:
                if (e.cool < 0.3)
                    e.facing = dir;
                e.x += dir * 28 * dt;
                break;
            case 1:
                if (e.cool > 0.65) {
                    e.target = q.x;
                    e.targetY = q.y;
                    e.y = e.base - 68 + sin(t) * 8;
                }
                else {
                    e.x += (e.target - e.x) * dt * 6;
                    e.y += (e.targetY - e.y) * dt * 4;
                }
                break;
            case 2:
                break;
            case 3:
                e.y = 123 + 53 * sin(t);
                e.x = e.home + 58 * cos(t * 0.76);
                break;
            case 4:
                e.y = clamp(e.y + dt * (q.y - e.y + 66 * sin(t)), 61, 211);
                e.x += (dir * 62 + this.air.wind) * dt;
                break;
            case 5:
                e.hidden = e.cool > 0.9;
                if (e.hidden) {
                    e.x = q.x + sin(t) * 25;
                    e.y = q.y;
                }
                break;
            case 6:
                if (e.life < e.max / 2) {
                    e.x += dir * 105 * dt;
                    e.y = e.base - abs(sin(t)) * 53;
                }
                break;
            case 7:
                for (const ally of this.foes)
                    if (ally !== e && abs(ally.x - e.x) < 238)
                        ally.ward = 0.15;
                break;
            case 8:
                e.x += dir * 79 * dt;
                if (abs(dx) > 74)
                    e.cool = 1;
                break;
            case 9:
                e.y =
                    e.base -
                        (roomAt(e.home) === 8 ? 315 : 126) * (0.5 + 0.5 * sin(t * 0.43));
                break;
        }
        e.x = clamp(e.x, e.home - 115, e.home + 115);
        if (e.hidden)
            return;
        if (e.cool <= 0) {
            e.cool = e.breed === 6 && e.life < e.max / 2 ? 0.75 : 2.3;
            if (e.breed === 8) {
                for (const ally of this.foes)
                    if (abs(ally.x - e.x) < 119)
                        this.hit(ally, 36, 8);
                for (const p of this.players)
                    if (abs(p.x - e.x) < 85 && abs(p.y - e.y) < 55)
                        this.hurt(p, false, e);
            }
            else if (![0, 1, 5, 7].includes(e.breed)) {
                const a = Math.atan2(q.y - e.y, q.x - e.x);
                this.shoot(e.x, e.y - 10, 121 * cos(a), 121 * sin(a), "#b2ff69", 4, e.breed === 4 ? "wave" : "normal", 0, e);
            }
            else if (abs(dx) < 46 && abs(q.y - e.y) < 36)
                this.hurt(q, false, e);
        }
        for (const p of this.players)
            if (abs(p.x - e.x) < 13 && abs(p.y - e.y) < 22)
                this.hurt(p, false, e);
    }
    guardian(e, q, dt) {
        const b = e.b, start = arenaX(b), t = (e.timer += dt), center = start + 240;
        if (e.stage < (b === 23 ? 3 : 2) &&
            e.life <= e.max * (1 - e.stage / (b === 23 ? 3 : 2)) + 0.01) {
            e.stage++;
            e.cool = 1.65;
            e.turn = 0;
            e.shield = b === 9;
            this.sounds.push("gate");
            this.burst(e.x, e.y - 25, gold, true);
            this.announce("Phase " + e.stage + " · " + realms[biomes[b]][6]);
        }
        const rage = e.stage > 1;
        if (e.cool > 0.68) {
            e.target = q.x;
            e.targetY = q.y;
            e.facing = Math.sign(q.x - e.x) || 1;
        }
        if ((b === 8 && rage) || b === 12 || (b === 23 && rage))
            e.y = 143 + 56 * cos(t * 1.52);
        if (b === 10 || b === 18) {
            e.x = center + 156 * sin(t * 0.83);
            e.y = 137 + 65 * cos(t * 1.7);
        }
        if ((b === 11 && e.cool >= 0.45) || b === 19 || b === 22 || b === 15) {
            e.x = center + 147 * cos(t);
            e.y = 125 + 55 * sin(t * 2);
        }
        if (b === 11 && e.cool < 0.45) {
            e.x += (e.target - e.x) * dt * 9;
            e.y += (e.targetY - e.y) * dt * 9;
        }
        if (b === 13 || b === 14) {
            const ceiling = b === 13 ? -316 : -160;
            if (b === 13)
                e.base = Math.max(ceiling, Math.min(e.base, 204 - 52 * floor(t / 4)));
            e.y =
                b === 13 ? e.base : Math.max(ceiling, Math.min(204, this.lava - 13));
            e.x = center + 98 * cos(t * 0.87);
        }
        if (b === 17 && rage)
            e.y = 204 - 84 * Math.max(0, sin((PI * e.cool) / 1.63));
        if (b === 16 && rage)
            e.y = 204 - 38 * Math.abs(sin(t * 4));
        if (b === 17 || b === 16 || b === 21)
            e.x = clamp(e.x + e.vx * dt, start + 33, start + 447);
        if (b === 9 &&
            rage &&
            abs(q.x - (start + 480 - (e.x - start))) < 17 &&
            q.y > 170)
            this.hurt(q, false, e);
        if (Math.hypot(q.x - e.x, q.y - e.y) < 24)
            this.hurt(q, false, e);
        if (e.cool > 0)
            return;
        e.turn++;
        e.cool = rage ? 1.63 : 2.16;
        const hue = realms[biomes[b]][4], a = Math.atan2(e.targetY - e.y + 10, e.target - e.x);
        const fire = (angle, kind = "normal", v = 126) => this.shoot(e.x, e.y - 20, cos(angle) * v, sin(angle) * v, hue, 5, kind, 0, e);
        const fan = (n, step, kind = "normal") => {
            for (let j = -n; j <= n; j++)
                fire(a + j * step, kind);
        };
        // In der zweiten Phase wechseln schwere Salven mit einem eigenen Gegenmuster.
        if (rage && e.turn % 2 === 0) {
            switch (b) {
                case 12:
                    for (const d of [-1, 1])
                        for (let j = 0; j < 4; j++)
                            this.shoot(center + d * 222, 73 + j * 45, -d * 114, 0, hue, 6, "normal", 0, e);
                    return;
                case 13:
                    for (let j = 0; j < 5; j++)
                        this.shoot(start + 68 + j * 82, e.base - 178, 0, 124, gold, 9, "gear", 0, e);
                    return;
                case 14:
                    for (const d of [-1, 1])
                        this.shoot(e.x, e.y - 8, d * 183, 0, red, 9, "hammer", 0, e);
                    this.burst(e.x, e.y, gold, true);
                    return;
                case 15:
                    for (let j = 0; j < 6; j++)
                        fire(a + (PI * j) / 3, "wave", 144);
                    return;
                case 18:
                    for (const d of [-1, 1])
                        for (let j = 1; j <= 4; j++)
                            this.shoot(start + 90 * j, 138 + d * 96, 0, -d * 76, hue, 8, "return", 0, e);
                    return;
                case 19:
                    fan(2, 0.48, "return");
                    return;
                case 20:
                    for (const d of [-1, 1])
                        this.shoot(e.x, 190, d * 110, 0, hue, 13, "wave", 0, e);
                    return;
                case 21:
                    e.vx = 0;
                    for (let j = 0; j < 12; j++)
                        fire((j * PI) / 6, "normal", 88);
                    return;
            }
        }
        switch (b) {
            case 8:
                e.mark = 1.5;
                this.burst(e.target, e.targetY, gold, true);
                for (const d of [-1, 1])
                    this.shoot(e.target, e.targetY - 8, d * 92, 0, gold, 12, "dune", 0, e);
                break;
            case 9:
                fire(a, "return");
                this.shoot(start + 480 - (e.x - start), 180, -cos(a) * 117, sin(a) * 117, blue, 5, "normal", 0, e);
                break;
            case 10:
                for (let j = 0; j < (rage ? 12 : 7); j++)
                    fire(a + (j * 2 * PI) / (rage ? 12 : 7), "normal", 90);
                break;
            case 11:
                fan(rage ? 3 : 1, 0.25, "wave");
                break;
            case 12:
                for (let j = 0; j < (rage ? 9 : 5); j++)
                    this.shoot(start + 28 + j * 53, 43, 16 * cos(j), 78, hue, 6, "normal", 0, e);
                break;
            case 13:
                fan(rage ? 2 : 1, PI / 5, "return");
                break;
            case 14:
                fire(a, "hammer");
                if (rage)
                    fire(a + 0.22, "hammer");
                break;
            case 15:
                for (let j = 0; j < 3; j++)
                    fire(a + j * 2.094, "return", rage ? 200 : 136);
                break;
            case 16:
                e.vx = e.facing * (rage ? 248 : 174);
                for (const d of [-1, 1])
                    this.shoot(e.x, 194, d * 135, 0, gold, 9, "wave", 0, e);
                break;
            case 17:
                e.vx = e.facing * 205;
                fan(rage ? 2 : 1, 0.22, "arc");
                break;
            case 18:
                fan(rage ? 4 : 2, 0.36, "wave");
                break;
            case 19:
                for (const d of rage ? [-1, 0, 1] : [0])
                    this.shoot(e.target + d * 75, 0, 0, 0, gold, 13, "bolt", 0, e);
                break;
            case 20:
                for (let j = -3; j <= 3; j++)
                    this.shoot(e.x, 167, j * 58, -147, hue, 7, "arc", 0, e);
                if (rage)
                    fire(a);
                break;
            case 21:
                e.x = start + 480 - (e.x - start);
                e.vx = e.facing * 55;
                fan(rage ? 2 : 1, 0.48, "return");
                break;
            case 22:
                for (let j = 0; j < 8; j++)
                    fire(a + (j * PI) / 4, rage ? "wave" : "arc");
                break;
            case 23: {
                const first = this.shots.length;
                fan(e.stage - 1, 0.38, e.stage === 3 ? "light" : "normal");
                if (e.stage === 3)
                    for (let i = first; i < this.shots.length; i++)
                        this.shots[i].altitude = e.turn % 2 ? 0 : 38;
                break;
            }
        }
    }
}
