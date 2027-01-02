"use strict";
class Adventure extends Frontier {
    enterCastle(seals = 0) {
        this.reset();
        this.castle = new Castle(region(this.checkpoint), seals);
        this.castle.enter(this);
        this.dirty = true;
    }
    move(p, dt) {
        const q = this.count === 2 ? this.players[1 - p.id] : undefined;
        if (p.dead) {
            if (q && !q.dead) {
                p.x = q.x;
                if ((p.dead -= dt) <= 0) {
                    Object.assign(p, new Rider(p.id, p.weapon));
                    p.x = q.x;
                    p.y = Math.min(210, q.y);
                    p.hp = this.health;
                    p.vy = -152;
                    p.ground = false;
                    p.inv = 2;
                    this.sounds.push("return");
                    this.burst(p.x, p.y, p.id ? blue : red);
                }
            }
            return;
        }
        const [left, right, up, down, fireKey, swap, art] = this.layout[p.id];
        for (const k of [
            "cool",
            "inv",
            "swing",
            "dash",
            "dashCD",
            "grace",
            "blockCD",
            "parry",
            "riposte",
            "regen",
            "tapWindow",
            "chain",
            "slide",
            "spin",
            "switchTime",
            "bubble",
        ])
            p[k] -= dt;
        const axis = Number(keys.has(right)) - Number(keys.has(left)), b = region(p.x), k = biomeKind(b), air = climate(b, this.elapsed), i = roomAt(p.x), local = p.x % sector, flight = air.sky && (this.boss ? this.boss.stage >= 2 : i !== 12), free = air.water || flight || this.mode !== "Seite", low = keys.has(down) && !free, slick = air.ice || air.rain;
        p.airborne = air.water
            ? "Schwimmen"
            : flight || this.mode === "Schwebeduell"
                ? "Fliegen"
                : this.mode !== "Seite"
                    ? "Tiefe"
                    : "";
        if (p.airborne && !this.seen.has(p.airborne)) {
            this.seen.add(p.airborne);
            this.announce(p.airborne + " · mit allen Richtungstasten steuern");
        }
        if (p.spin <= 0.19)
            p.thrust = 0;
        if (p.spin > 0 && p.weapon === 12)
            this.reflect(p, 128);
        if (p.spin > 0 && p.thrust)
            p.dir = p.facing;
        else if (axis && p.dash <= 0)
            p.dir = axis;
        if (!low && p.regen <= 0)
            p.stamina = Math.min(100, p.stamina + 41 * dt);
        if (p.dash <= 0)
            p.double = false;
        const step = pressed.has(right) ? 1 : pressed.has(left) ? -1 : 0;
        p.tilt += clamp(p.dir - p.tilt, -dt * 12, dt * 12);
        if (!low || !axis || axis !== p.dir)
            p.slideHeld = false;
        if (low && axis && p.ground && !p.slideHeld && p.dashCD <= 0 && !p.windup) {
            p.slideHeld = true;
            p.slide = p.dash = 0.32 + (slick ? 0.15 : 0) + air.wind * axis * 0.0027;
            p.dashCD = 0.66;
            p.dir = axis;
            p.swing = 0;
            this.sounds.push("gust");
        }
        if (step && this.dashUnlocked && !low && !free) {
            if (step === p.lastTap &&
                p.tapWindow > 0 &&
                p.dashCD <= 0 &&
                p.stamina >= 25 &&
                p.windup <= 0) {
                p.double = true;
                p.dash = 0.29;
                p.dir = step;
                p.dashCD = 0.86;
                p.stamina -= 25;
                p.regen = 0.52;
                p.tapWindow = 0;
                p.swing = 0;
                this.burst(p.x, p.y - 12, blue);
            }
            else {
                p.lastTap = step;
                p.tapWindow = 0.29;
            }
        }
        if (pressed.has(swap))
            this.swap(p);
        const tap = pressed.has(fireKey);
        p.loadBolt(keys.has(fireKey), dt);
        if (pressed.has(art))
            this.special(p);
        const seal = this.seals.find((s) => !s.open && p.x >= s.x && p.x < s.x + sector);
        if (seal)
            this.interact(p, seal, tap, dt);
        if (low &&
            tap &&
            !(p.weapon === 10 && !p.ground) &&
            p.dashCD <= 0 &&
            p.stamina >= 18 &&
            p.windup <= 0) {
            p.dash = 0.14;
            p.dashCD = 0.9;
            p.stamina -= 18;
            p.regen = 0.45;
            p.swing = 0;
        }
        p.guard =
            low && p.ground && p.dash <= 0 && p.windup <= 0 && p.stamina >= 12;
        if (p.guard && pressed.has(down))
            p.parry = 0.17;
        const sand = k === 8 &&
            [1, 4, 7, 11].includes(i) &&
            local > 150 &&
            local < 320 &&
            p.ground;
        const speed = p.guard ? 30 : p.windup > 0 ? 60 : sand ? 54 : 129;
        const drift = this.mode !== "Seite"
            ? 0
            : air.water
                ? air.wind * channel(p.y)
                : free || axis
                    ? air.wind
                    : 0;
        p.altitude =
            this.mode === "Schwebeduell"
                ? clamp(p.altitude + (keys.has(art) ? 105 : -85) * dt, 0, 45)
                : 0;
        p.vx +=
            (axis * speed + drift - p.vx) *
                Math.min(1, dt * (p.ground && slick ? 5 : free ? 10 : 28));
        if (!free && pressed.has(up) && (p.grace > 0 || p.jumps < 2)) {
            p.vy = k === 12 && p.ground && p.y < 174 ? -288 : -238;
            p.ground = false;
            p.grace = 0;
            p.jumps++;
            this.sounds.push("jump");
        }
        if (p.windup > 0) {
            p.windup = Math.max(0, p.windup - dt);
            if (!p.windup)
                this.release(p);
        }
        else if (readyAttack(p, tap, keys.has(fireKey), dt)) {
            p.aim =
                p.weapon === 10 && !p.ground
                    ? Number(keys.has(down)) - Number(keys.has(up))
                    : 0;
            this.attack(p, p.queued > 0);
        }
        if (!p.windup && p.swing > 0 && styles[p.weapon].reach.length) {
            for (const e of this.targets())
                if (!e.hidden &&
                    (p.aim
                        ? p.swing > swingDuration - contactDuration &&
                            !p.contacts.has(e) &&
                            abs(e.x - p.x) < 23 &&
                            (e.y - p.y) * p.aim > 0 &&
                            (e.y - p.y) * p.aim < 86
                        : bladeContact(p, e, e.kind === 3, p.combo))) {
                    p.contacts.add(e);
                    const chain = styles[p.weapon].damage;
                    const crit = p.riposte > 0 || (!e.shielding && p.combo === chain.length - 1);
                    this.strike(p, e, chain[p.combo], p.weapon, false, crit);
                    p.riposte = 0;
                }
        }
        let x = clamp(p.x +
            dt *
                (p.dash > 0
                    ? p.dir *
                        (p.double ? (p.dash > 0.17 || p.dash < 0.12 ? 480 : 100) : 310)
                    : p.thrust
                        ? p.facing * p.thrust
                        : p.vx), 9, edge - 9);
        if (q && !q.dead)
            x = clamp(x, q.x - 600, q.x + 600);
        if (!this.debug.ghost && !this.debug.peace)
            for (const gate of this.barriers)
                if (p.x < gate.x &&
                    x >= gate.x - 9 &&
                    gate.guards.some((e) => e.life > 0))
                    x = gate.x - 9;
        if (!this.debug.ghost)
            for (const s of this.seals)
                if (!s.open && p.x < s.x + 438)
                    x = Math.min(x, s.x + 424);
        for (let j = 0; j < biomes.length; j++) {
            const border = arenaX(j) + sector;
            if (!this.wins[j] && this.boss?.b !== j) {
                if (p.x < border)
                    x = Math.min(x, arenaX(j) - 10);
                else
                    x = Math.max(x, border + 8);
            }
        }
        if (!this.chapter(4) && p.x < 4 * span)
            x = Math.min(x, 4 * span - 18);
        if (this.boss)
            x = clamp(x, arenaX(this.boss.b) + 8, arenaX(this.boss.b) + 472);
        if (this.mode !== "Seite" && !this.boss && this.chamber)
            x = clamp(x, this.chamber.x + 9, this.chamber.x + 424);
        if (this.boss?.b === 12)
            for (const [a, y, w, h] of roots)
                if (x > arenaX(12) + a - 6 &&
                    x < arenaX(12) + a + w + 6 &&
                    p.y > y - 4 &&
                    p.y < y + h + 4)
                    x = p.x;
        if (this.debug.ghost) {
            p.x = clamp(p.x + axis * dt * 240, 9, edge - 9);
            p.y = clamp(p.y + (Number(keys.has(down)) - Number(keys.has(up))) * dt * 240, -418, 220);
            p.vy = 0;
            return;
        }
        const distance = abs(p.x - x);
        p.x = x;
        const old = p.y;
        if (free) {
            const axisY = Number(keys.has(down)) - Number(keys.has(up));
            const lift = flight && abs(local - 209) < 48
                ? -83
                : air.water && p.bubble > 0 && seal?.task === "bubble"
                    ? -103
                    : air.water
                        ? -14
                        : flight
                            ? 27
                            : 0;
            p.vy += (axisY * 137 + lift - p.vy) * Math.min(1, dt * 10);
            let y = clamp(p.y + p.vy * dt, seal?.task === "climb" ? fixtures(seal)[0][1] - 22 : 55, 204);
            if (this.boss?.b === 12)
                for (const [a, v, w, h] of roots)
                    if (x > arenaX(12) + a - 6 &&
                        x < arenaX(12) + a + w + 6 &&
                        y > v - 4 &&
                        y < v + h + 4)
                        y = old;
            p.y = y;
            p.ground = false;
            p.jumps = 0;
        }
        else {
            const g = b === 3 ? 265 : b === 2 && !p.ground && p.vy > 0 ? 260 : 420;
            p.vy += dt * g;
            if (k === 14 && abs(local - 210) < 36 && keys.has(up))
                p.vy = -159;
            if (low && !p.ground && !p.aim)
                p.vy = Math.max(200, p.vy);
            const index = floor(x / sector), tiles = paths[index];
            const cap = i === 8 || b === 4 || (this.boss && [13, 14].includes(b)) ? -418 : 36;
            p.y = Math.max(cap, p.y + p.vy * dt);
            p.ground = false;
            for (const tile of tiles) {
                if (k === 14 &&
                    i === 6 &&
                    local > 172 &&
                    local < 304 &&
                    this.elapsed > (this.broken.get(b) ?? Infinity))
                    continue;
                const dx = x - index * sector - tile.x;
                const h = tile.y + platformLift(b, i, tile, this.elapsed);
                if (dx >= -3 &&
                    dx <= tile.w + 3 &&
                    old <= h + 0.5 &&
                    p.y >= h - 0.5 &&
                    p.vy >= 0) {
                    if (p.vy > 108)
                        this.sounds.push("land");
                    p.y = h;
                    p.vy = 0;
                    p.ground = true;
                    p.jumps = 0;
                    p.grace = 0.09;
                    break;
                }
            }
        }
        this.environment(p, dt);
        if (p.ground && p.slide > 0)
            for (const e of this.targets())
                if (e.breed === 0 && abs(e.x - x) < 23 && abs(e.y - p.y) < 32)
                    e.stagger = 0.9;
        if (!p.ground)
            p.guard = false;
        this.footprints(p, distance);
        if (p.y > 260) {
            this.hurt(p, true);
            return;
        }
        for (const t of this.traps)
            if (abs(t.x - x) < 13 && abs(t.y - p.y) < 11)
                this.hurt(p);
        if (p.dead)
            return;
        const fire = fires.find((v) => abs(x - v) < 13) ?? -1;
        if (fire !== -1 && fire !== this.checkpoint && fire !== p.nearFire)
            this.light(fire);
        p.nearFire = fire;
        if (p.hp < this.health) {
            const drop = this.dew.findIndex((v) => abs(x - v.x) < 14 && abs(v.y - p.y) < 17);
            if (drop >= 0) {
                this.dew.splice(drop, 1);
                p.hp++;
                this.sounds.push("pickup");
                this.burst(x, p.y - 10, red);
            }
        }
        if (b < 4 && abs(x - shrine(b)) < 18 && !this.unlocked.includes(b + 1)) {
            this.unlocked.splice(this.unlocked.indexOf(7), 0, b + 1);
            this.sounds.push("pickup");
            this.burst(x, 184, gold, true);
            this.dirty = true;
            this.film("gift", b + 1);
            this.announce("✦  " + weapons[b + 1]);
        }
        if (b >= 5 && !this.unlocked.includes(5)) {
            this.unlocked.push(5, 6);
            this.film("gift", 5);
            this.film("gift", 6);
            this.dirty = true;
            this.sounds.push("pickup");
            this.announce("✦ Schattendolche & Grabklinge · Waffe wechseln");
        }
        if (!this.heart && x < 27) {
            this.heart = this.dirty = true;
            this.sounds.push("pickup");
            this.film("gift", 14);
            this.announce("♥ +1");
            for (const r of this.players)
                if (!r.dead)
                    r.hp = this.health;
        }
    }
    enemyTurn(e, dt) {
        if (e.life <= 0)
            return;
        e.flash -= dt;
        let q;
        for (const p of this.humans)
            if (!p.dead && (!q || abs(p.x - e.x) < abs(q.x - e.x)))
                q = p;
        if (!q || abs(q.x - e.x) > (e.kind === 3 ? 480 : e.profile ? 222 : 410))
            return;
        e.cool -= dt;
        if (e.kind === 3 &&
            e.stage > 1 &&
            e.turn % 3 === 2 &&
            e.cool <= 0 &&
            e.cool > -dt &&
            !e.hidden) {
            for (const d of [-1, 1])
                this.shoot(q.x + 48 * d, 0, 0, 0, red, 9, "bolt", 0, e);
        }
        if (e.b >= 8) {
            if (e.kind === 3)
                this.guardian(e, q, dt);
            else
                this.wildlife(e, q, dt);
            return;
        }
        if (e.profile) {
            this.duel(e, q, dt);
            return;
        }
        if (e.stagger > 0) {
            e.stagger -= dt;
            return;
        }
        if (e.kind === 3)
            this.bossTurn(e, q, dt);
        else {
            const t = this.elapsed * (2.6 + e.b * 0.25) + e.phase;
            e.hidden = e.kind === 2 && sin(t) < -0.12;
            if (e.hidden)
                return;
            e.x = e.home + sin(t) * 24;
            if (e.kind === 0)
                e.y = e.base - Math.max(0, sin(t * 1.6)) * 38;
            if (e.kind === 1)
                e.y = e.base - 24 - 18 * cos(t);
            if (e.kind === 2)
                e.x = e.home + clamp(q.x - e.home, -30, 30) * Math.max(0, sin(t));
            if (e.cool <= 0 && abs(q.x - e.x) < 170) {
                e.cool = 2.15 - 0.18 * e.b;
                const a = Math.atan2(q.y - e.y, q.x - e.x);
                for (const slope of e.kind === 1 ? [-0.16, 0.16] : [0])
                    this.shoot(e.x, e.y - 9, cos(a + slope) * 103, sin(a + slope) * 103, realms[biomes[e.b]][4], 3, e.kind === 0 ? "wave" : e.kind === 2 ? "return" : "normal", 0, e);
            }
        }
        const r = e.kind === 3 ? (e.b === 4 ? 37 : 22) : 11;
        for (const p of this.players)
            if (abs(p.x - e.x) < r && p.y >= e.y - r * 1.8 && p.y <= e.y + 16)
                this.hurt(p, false, e);
    }
    duel(e, q, dt) {
        const [, stance, , combo] = e.profile, big = e.kind === 3;
        const hue = realms[biomes[e.b]][4];
        const t = this.elapsed * 3 + e.phase;
        const dx = q.x - e.x, dir = Math.sign(dx) || 1;
        e.deflect -= dt;
        e.lunge -= dt;
        e.stagger -= dt;
        if (big && e.stage < 3 && e.life <= (e.max * (3 - e.stage)) / 3) {
            e.stage++;
            e.cool = 1;
            e.turn = 0;
            e.stagger = 0;
            e.lunge = 0;
            this.burst(e.x, e.y - 25, hue, true);
            this.sounds.push("gate");
            this.announce("Phase " +
                e.stage +
                " · " +
                ["Flut", "Belagerung", "Seelenernte"][e.b - 5]);
        }
        if (e.stagger > 0)
            return;
        if (e.lunge <= 0 && e.cool > 0.29)
            e.facing = dir;
        const pattern = e.severed
            ? "H"
            : e.stage === 1
                ? combo
                : escalation[e.b - 5][e.stage - 2];
        const action = pattern[e.turn % pattern.length];
        // Im Ausholen wird die Richtung festgelegt. Fernkämpfer halten Abstand.
        const close = "DHS".includes(action);
        const gap = close
            ? 12
            : stance === "Distanz"
                ? 122
                : stance === "Flug"
                    ? 76
                    : 34;
        const pace = (e.severed ? 18 : stance === "Jagd" ? 64 : stance === "Wache" ? 29 : 44) +
            8 * e.stage;
        const speed = e.lunge > 0
            ? e.vx
            : e.cool < 0.29
                ? 0
                : clamp((abs(dx) - gap) / 16, -1, 1) * pace * dir;
        const radius = big ? 192 : stance === "Flug" ? 54 : 21;
        const center = big ? arenaX(e.b) + 240 : e.home;
        e.x = clamp(e.x + speed * dt, center - radius, center + radius);
        e.y =
            e.base -
                (stance === "Flug"
                    ? 17 + 16 * sin(t)
                    : stance === "Sprung"
                        ? 34 * Math.max(0, cos(t))
                        : 0);
        if (e.lunge > 0) {
            const reach = e.severed ? 14 : (e.vx ? 22 : 34) + (big ? 20 : 0);
            for (const p of this.players)
                if (abs(p.x - e.x) < reach &&
                    (p.x - e.x) * e.facing >= -12 &&
                    abs(p.y - e.y) < (big ? 48 : 26))
                    this.hurt(p, false, e);
        }
        if (e.cool > 0)
            return;
        e.turn++;
        e.cool = e.severed
            ? 1.95
            : action === "T"
                ? 0.39
                : big
                    ? 1.62 - e.stage * 0.23
                    : 1.55 + (e.type % 3) * 0.14;
        const y = e.y - (big ? 26 : 12), angle = Math.atan2(q.y - 10 - y, dx);
        const velocity = 118 + e.stage * 12;
        const fire = (a, kind = "normal") => this.shoot(e.x, y, cos(a) * velocity, sin(a) * velocity, hue, big ? 4 : 3, kind, 0, e);
        switch (action) {
            case "S":
            case "D":
            case "H":
                e.lunge = action === "D" ? 0.35 : 0.23;
                e.vx =
                    action === "D" ? e.facing * 252 : action === "S" ? e.facing * 92 : 0;
                if (big || (abs(dx) > 53 && !e.severed))
                    this.shoot(e.x, e.y - 7, dir * 131, 0, hue, 4, "normal", 0, e);
                break;
            case "F":
                for (const da of [-0.32, 0, 0.32])
                    fire(angle + da);
                break;
            case "Z":
                fire(angle - q.vy * 0.001);
                break;
            case "R":
                fire(angle, "return");
                break;
            case "W":
                fire(angle, "wave");
                break;
            case "B":
                this.shoot(q.x, 0, 0, 0, hue, 10, "bolt", 0, e);
                break;
            case "A":
                for (const v of [56, 107, 158])
                    this.shoot(e.x, y, dir * v, -116, hue, 4, "arc", 0, e);
                break;
            case "K":
                for (let j = 0; j < 10; j++)
                    fire(angle + (j * PI) / 5);
                break;
            case "T":
                e.x = clamp(e.x - dir * 19, center - radius, center + radius);
                break;
        }
        if (big && e.stage > 1) {
            if (e.b === 5)
                for (const d of [-1, 1])
                    this.shoot(e.x, 197, d * 95, 0, hue, 5, "wave", 0, e);
            if (e.b === 6 && e.stage === 3)
                this.shoot(q.x + q.vx * 0.28, 0, 0, 0, red, 13, "bolt", 0, e);
            if (e.b === 7) {
                e.x = center + sin(e.turn * 2.35) * 168;
                if (e.stage === 3)
                    fire(angle, "return");
            }
        }
    }
    bossTurn(e, q, dt) {
        const start = arenaX(e.b), rage = e.life < e.max / 2;
        if (rage && e.stage === 1) {
            e.stage = 2;
            this.announce("Phase 2 · " + realms[biomes[e.b]][6]);
            this.sounds.push("gate");
            e.cool = 1.1;
        }
        e.x = clamp(e.x + e.vx * dt, start + 45, start + 435);
        e.vx *= 1 - dt * 2.7;
        e.y = 204 - ([1, 3].includes(e.b) ? 16 + sin(this.elapsed * 3) * 16 : 0);
        if (e.cool > 0)
            return;
        e.turn++;
        if (rage)
            this.shoot(q.x + q.vx * 0.25, 0, 0, 0, gold, 8, "bolt", 0, e);
        e.cool = rage ? 1.12 : 1.75;
        const dir = Math.sign(q.x - e.x) || 1, hue = realms[biomes[e.b]][4], a = Math.atan2(q.y - e.y + 10, q.x - e.x);
        switch (e.b) {
            case 0:
                e.vx = dir * 235;
                this.shoot(e.x, 198, dir * 99, 0, hue, 5);
                break;
            case 1:
                for (const d of [-0.26, 0, 0.26])
                    this.shoot(e.x, e.y - 22, 114 * cos(a + d), 114 * sin(a + d), hue, 4, "return");
                break;
            case 2:
                for (let i = 0; i < 6; i++)
                    this.shoot(e.x, e.y - 30, dir * (37 + i * 29), -155, hue, 5, "arc");
                break;
            case 3:
                for (let i = 0; i < 12; i++)
                    this.shoot(e.x, e.y - 20, 87 * cos((i * PI) / 6 + this.elapsed), 87 * sin((i * PI) / 6 + this.elapsed), hue);
                break;
            case 4:
                e.vx = dir * 185;
                for (let i = -2; i <= 2; i++)
                    this.shoot(e.x, e.y - 30, 115 * cos(a + i * 0.3), 115 * sin(a + i * 0.3), hue, 4, e.turn % 2 ? "wave" : "normal");
                if (rage || e.turn % 2 === 0)
                    for (const p of this.players)
                        this.shoot(p.x, 0, 0, 0, gold, 11, "bolt");
        }
    }
    project(s, dt) {
        s.life -= dt;
        if (s.kind === "arc")
            s.vy += 176 * dt;
        if (s.kind === "return" && s.life < 3) {
            s.vx *= -1;
            s.vy *= -1;
            s.kind = "normal";
        }
        if (s.kind === "wave")
            s.vy = cos(s.life * 7) * 70;
        if (!this.castle && s.kind !== "bolt" && this.mode === "Seite")
            s.vx += this.air.wind * dt * 0.51;
        if (s.kind === "hammer" && (s.x < arenaX(14) + 8 || s.x > arenaX(14) + 472))
            s.vx *= -1;
        if (s.kind === "anvil" && abs(s.x - arenaX(14) - 405) < 10 && this.boss) {
            this.hit(this.boss, 42, 8);
            this.burst(s.x, s.y, gold, true);
            return false;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.weapon) {
            if (s.weapon === 11 && s.shooter) {
                const gate = this.chamber;
                if (gate?.task === "shot") {
                    const [x, y] = fixtures(gate)[gate.step];
                    if (abs(s.x - gate.x - x) < 15 &&
                        abs(s.y - y + 10) < 18 &&
                        abs(s.shooter.x - s.x) > 65) {
                        if (++gate.step === 2)
                            this.complete(gate);
                        this.gain(s.shooter, 11);
                        this.sounds.push("bell");
                        return false;
                    }
                }
            }
            for (const e of this.targets()) {
                const big = e.kind === 3;
                if (e.life <= 0 ||
                    e.hidden ||
                    s.hits.has(e) ||
                    s.kind === "anvil" ||
                    abs(s.x - e.x) > (e.b === 4 ? 38 : big ? 22 : 12) ||
                    abs(s.y - e.y + (big ? 20 : 9)) > (e.b === 4 ? 45 : big ? 26 : 14))
                    continue;
                if (s.shooter) {
                    this.strike(s.shooter, e, s.damage, s.weapon, s.special);
                    if (s.special) {
                        this.burst(e.x, e.y - 15, gold, true);
                        for (const other of this.targets())
                            if (other !== e && Math.hypot(e.x - other.x, e.y - other.y) < 90)
                                this.strike(s.shooter, other, 14, 11, true);
                    }
                }
                else
                    this.hit(e, s.damage || 4, s.weapon, s.y);
                s.hits.add(e);
                if (s.weapon !== 4)
                    return false;
            }
        }
        else
            for (const p of this.players)
                if (!p.dead &&
                    abs(p.altitude - (s.altitude ?? 0)) < 18 &&
                    abs(s.x - p.x) < s.r + 5 &&
                    (s.kind === "bolt" ? s.life < 0.24 : abs(s.y - p.y + 10) < s.r + 10)) {
                    this.hurt(p, false, s.owner ?? this.boss ?? undefined);
                    if (s.kind !== "bolt")
                        return false;
                }
        return s.life > 0 && s.y < 280 && s.y > -530;
    }
    encounters() {
        if (this.boss) {
            if (this.boss.life <= 0) {
                const b = this.boss.b;
                this.film("boss", b);
                if (b === 4 && !this.dashUnlocked)
                    this.film("gift", 13);
                this.boss = null;
                this.shots = [];
                this.dirty = true;
                this.wins[b] = true;
                if (this.replay === b)
                    this.replay = -1;
                this.sounds.push("gate");
                this.ended = this.wins.every(Boolean);
                this.story = tales[b][1];
                this.storyTime = 4;
                this.announce(tales[b][1]);
                this.ttl = 4;
                for (const p of this.players) {
                    p.y = 150;
                    p.vy = 0;
                    p.inv = 2;
                }
            }
            return;
        }
        const b = this.area, x = arenaX(b);
        if (this.wins[b] ||
            !this.chapter(b) ||
            (b === 4 && this.seals.some((s) => s.b === 4 && !s.open)))
            return;
        if (this.humans.every((p) => !p.dead && p.x >= x - 62 && p.x < x + sector)) {
            this.story = tales[b][0];
            this.storyTime = 3.6;
            this.announce(tales[b][0]);
            this.ttl = 4;
            this.shots = [];
            this.boss = new Enemy(b, x + 340, 204, 3, this.count === 2);
            for (const p of this.players) {
                p.x = x + 25 + 26 * p.id;
                p.inv = 1;
            }
            this.sounds.push("gate");
        }
    }
    track(dt) {
        const spread = abs(this.players[0].x - (this.players[1] ?? this.players[0]).x);
        const ys = this.players.map((p) => p.y);
        const high = Math.min(...ys), low = Math.max(...ys);
        this.lift +=
            (Math.min(0, (high + low) / 2 - 146) - this.lift) * Math.min(1, dt * 9);
        const target = Math.min(0.78, 178 / (low - high + 22), this.boss ? 0.98 : Math.min(1, 480 / (spread + 160)));
        this.zoom = Math.min(480 / (spread + 100), this.zoom + (target - this.zoom) * (1 - Math.exp(-7 * dt)));
        const half = 240 / this.zoom, margin = half - spread / 2 - 24;
        const aim = this.boss ? arenaX(this.boss.b) + 240 : this.focus;
        const follow = this.camera + (aim - this.camera) * (1 - Math.exp(-6 * dt));
        this.camera = clamp(clamp(follow, this.focus - margin, this.focus + margin), half, edge - half);
    }
    reset() {
        super.restoreFire();
        this.lift = this.storyTime = this.curtain = 0;
        this.mode = this.nextMode = "Seite";
        this.broken.clear();
        this.castle?.enter(this);
    }
    update(dt) {
        if (this.castle) {
            this.castle.update(this, dt);
            return;
        }
        this.storyTime -= dt;
        if (this.prepare(dt))
            return;
        this.elapsed += dt;
        this.ttl -= dt;
        this.shake = Math.max(0, this.shake - 18 * dt);
        this.particles = this.particles.filter((f) => {
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            f.vy += 190 * dt;
            return (f.t -= dt) > 0;
        });
        this.stains = this.stains.filter((s) => (s.t -= dt) > 0);
        this.limbs = this.limbs.filter((s) => {
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.vy += 235 * dt;
            return (s.t -= dt) > 0;
        });
        for (const p of this.players)
            p.recharge(dt * 0.32);
        for (const p of this.humans)
            this.move(p, dt);
        if (this.companion)
            escort(this, this.companion, dt);
        if (!this.debug.peace)
            for (const e of this.targets())
                this.enemyTurn(e, dt);
        this.shots = this.shots.filter((s) => this.project(s, dt));
        this.encounters();
        if (this.humans.every((p) => p.dead)) {
            this.reset();
            return;
        }
        this.track(dt);
    }
}
