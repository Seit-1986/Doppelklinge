"use strict";
class Adventure extends Journey {
    move(p, dt) {
        const q = this.players[1 - p.id];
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
        const [left, right, up, down, fireKey, swap] = controls[p.id];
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
        ])
            p[k] -= dt;
        const axis = Number(keys.has(right)) - Number(keys.has(left)), low = keys.has(down), b = region(p.x);
        if (axis && p.dash <= 0)
            p.dir = axis;
        if (!low && p.regen <= 0)
            p.stamina = Math.min(100, p.stamina + 41 * dt);
        if (p.dash <= 0)
            p.double = false;
        const step = pressed.has(right) ? 1 : pressed.has(left) ? -1 : 0;
        if (step && this.dashUnlocked) {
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
        if (pressed.has(swap) && p.windup <= 0) {
            p.queued = p.swing = p.chain = 0;
            p.weapon =
                this.unlocked[(this.unlocked.indexOf(p.weapon) + 1) % this.unlocked.length];
            this.dirty = true;
        }
        const tap = pressed.has(fireKey);
        if (low && tap && p.dashCD <= 0 && p.stamina >= 18 && p.windup <= 0) {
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
        const speed = p.guard ? 30 : p.windup > 0 ? 50 : 129;
        p.vx +=
            (axis * speed - p.vx) * Math.min(1, dt * (p.ground && b === 1 ? 5 : 28));
        if (pressed.has(up) && (p.grace > 0 || p.jumps < 2)) {
            p.vy = -225;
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
        else if (!low && tap && this.strikeRune(p)) {
            p.cool = 0.3;
            p.queued = 0;
        }
        else if (readyAttack(p, tap, keys.has(fireKey), dt)) {
            this.attack(p, p.queued > 0);
        }
        if (!p.windup && p.swing > 0 && styles[p.weapon].reach.length) {
            for (const e of this.targets())
                if (bladeContact(p, e, e.kind === 3, p.combo)) {
                    const chain = styles[p.weapon].damage;
                    const crit = p.riposte > 0 || (!e.shielding && p.combo === chain.length - 1);
                    this.hit(e, chain[p.combo], p.weapon, p.y - 11, crit);
                    p.riposte = 0;
                }
        }
        const drift = b === 0 && !p.ground ? 22 * sin(this.elapsed * 1.6) : 0;
        let x = clamp(p.x +
            dt *
                (p.dash > 0
                    ? p.dir *
                        (p.double ? (p.dash > 0.17 || p.dash < 0.12 ? 480 : 100) : 310)
                    : p.vx + drift), 9, edge - 9);
        if (q && !q.dead)
            x = clamp(x, q.x - 600, q.x + 600);
        for (const gate of this.barriers)
            if (p.x < gate.x &&
                x >= gate.x - 9 &&
                gate.guards.some((e) => e.life > 0))
                x = gate.x - 9;
        for (const s of this.seals) {
            if (s.open || p.x >= s.x + 438)
                continue;
            if (s.charge > 0 &&
                p.double &&
                p.dash > 0 &&
                p.dir === 1 &&
                x >= s.x + 424 &&
                abs(p.y - 204) < 12) {
                s.open = this.dirty = true;
                this.sounds.push("seal");
                this.burst(x, 178, blue, true);
                this.announce("◆ Schleuse durchbrochen");
            }
            else
                x = Math.min(x, s.x + 424);
        }
        for (let j = 0; j < biomes.length; j++) {
            const border = arenaX(j) + sector;
            if (!this.wins[j] && this.boss?.b !== j) {
                if (p.x < border)
                    x = Math.min(x, arenaX(j) - 10);
                else
                    x = Math.max(x, border + 8);
            }
        }
        if (!available(4, this.wins) && p.x < 4 * span)
            x = Math.min(x, 4 * span - 18);
        if (this.boss)
            x = clamp(x, arenaX(this.boss.b) + 8, arenaX(this.boss.b) + 472);
        const distance = abs(p.x - x);
        p.x = x;
        const g = b === 3 ? 265 : b === 2 && !p.ground && p.vy > 0 ? 260 : 420;
        p.vy += dt * g;
        if (low && !p.ground)
            p.vy = Math.max(200, p.vy);
        const old = p.y;
        p.y = Math.max(36, p.y + p.vy * dt);
        p.ground = false;
        const k = floor(x / sector);
        for (const tile of paths[k]) {
            const dx = x - k * sector - tile.x;
            if (dx >= -3 && dx <= tile.w + 3 && old <= tile.y && p.y >= tile.y) {
                if (p.vy > 108)
                    this.sounds.push("land");
                p.y = tile.y;
                p.vy = 0;
                p.ground = true;
                p.jumps = 0;
                p.grace = 0.09;
                break;
            }
        }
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
            this.unlocked.push(b + 1);
            this.sounds.push("pickup");
            this.burst(x, 184, gold, true);
            this.dirty = true;
            this.announce("✦  " + weapons[b + 1]);
        }
        if (b >= 5 && !this.unlocked.includes(5)) {
            this.unlocked.push(5, 6);
            this.dirty = true;
            this.sounds.push("pickup");
            this.announce("✦ Schattendolche & Grabklinge · Waffe wechseln");
        }
        if (!this.heart && x < 27) {
            this.heart = this.dirty = true;
            this.sounds.push("pickup");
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
        for (const p of this.players)
            if (!p.dead && (!q || abs(p.x - e.x) < abs(q.x - e.x)))
                q = p;
        if (!q || abs(q.x - e.x) > (e.kind === 3 ? 480 : e.profile ? 222 : 410))
            return;
        e.cool -= dt;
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
            if (e.cool <= 0 && abs(q.x - e.x) < 170 && e.kind !== 0) {
                e.cool = 2.15 - 0.18 * e.b;
                const a = Math.atan2(q.y - e.y, q.x - e.x);
                for (const slope of e.kind === 1 ? [-0.16, 0.16] : [0])
                    this.shoot(e.x, e.y - 9, cos(a + slope) * 103, sin(a + slope) * 103, realms[biomes[e.b]][4], 3, ["normal", "return", "normal", "wave"][e.b], 0, e);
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
        e.x = clamp(e.x + e.vx * dt, start + 45, start + 435);
        e.vx *= 1 - dt * 2.7;
        e.y = 204 - ([1, 3].includes(e.b) ? 16 + sin(this.elapsed * 3) * 16 : 0);
        if (e.cool > 0)
            return;
        e.turn++;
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
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.weapon) {
            for (const e of this.targets()) {
                const big = e.kind === 3;
                if (e.life <= 0 ||
                    e.hidden ||
                    s.hits.has(e) ||
                    abs(s.x - e.x) > (e.b === 4 ? 38 : big ? 22 : 12) ||
                    abs(s.y - e.y + (big ? 20 : 9)) > (e.b === 4 ? 45 : big ? 26 : 14))
                    continue;
                this.hit(e, s.damage || 4, s.weapon, s.y);
                s.hits.add(e);
                if (s.weapon !== 4)
                    return false;
            }
        }
        else
            for (const p of this.players)
                if (!p.dead &&
                    abs(s.x - p.x) < s.r + 5 &&
                    (s.kind === "bolt" ? s.life < 0.24 : abs(s.y - p.y + 10) < s.r + 10)) {
                    this.hurt(p, false, s.owner ?? this.boss ?? undefined);
                    if (s.kind !== "bolt")
                        return false;
                }
        return s.life > 0 && s.y < 280 && s.y > -100;
    }
    encounters() {
        if (this.boss) {
            if (this.boss.life <= 0) {
                const b = this.boss.b;
                this.boss = null;
                this.shots = [];
                this.dirty = true;
                this.wins[b] = true;
                this.sounds.push("gate");
                this.ended = this.wins.every(Boolean);
                this.announce(b === 4
                    ? "Doppelspurt · zweimal vorwärts"
                    : b < 4 && available(4, this.wins)
                        ? "◆ Nachtchor geöffnet"
                        : realms[biomes[b]][6] + " besiegt");
            }
            return;
        }
        const b = this.area, x = arenaX(b);
        if (this.wins[b] || !available(b, this.wins))
            return;
        if (this.players.every((p) => !p.dead && p.x >= x - 62 && p.x < x + sector)) {
            this.shots = [];
            this.boss = new Enemy(b, x + 340, 204, 3, this.players.length === 2);
            for (const p of this.players) {
                p.x = x + 25 + 26 * p.id;
                p.inv = 1;
            }
            this.sounds.push("gate");
        }
    }
    track(dt) {
        const spread = abs(this.players[0].x - (this.players[1] ?? this.players[0]).x);
        const target = this.boss ? 0.98 : Math.min(1, 480 / (spread + 160));
        this.zoom = Math.min(480 / (spread + 100), this.zoom + (target - this.zoom) * (1 - Math.exp(-7 * dt)));
        const half = 240 / this.zoom, margin = half - spread / 2 - 24;
        const aim = this.boss ? arenaX(this.boss.b) + 240 : this.focus;
        const follow = this.camera + (aim - this.camera) * (1 - Math.exp(-6 * dt));
        this.camera = clamp(clamp(follow, this.focus - margin, this.focus + margin), half, edge - half);
    }
    update(dt) {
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
        for (const s of this.seals)
            if (!s.open && s.charge > 0 && (s.charge -= dt) <= 0)
                s.step = 0;
        for (const s of this.seals)
            if (s.wait > 0 && (s.wait -= dt) <= 0)
                s.first = s.second = -1;
        for (const p of this.players)
            this.move(p, dt);
        for (const e of this.targets())
            this.enemyTurn(e, dt);
        this.shots = this.shots.filter((s) => this.project(s, dt));
        this.encounters();
        if (this.players.every((p) => p.dead)) {
            this.reset();
            return;
        }
        this.track(dt);
    }
}
