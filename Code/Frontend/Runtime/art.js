"use strict";
function label(msg, x, y, color = gold) {
    c.font = "600 7.5px system-ui, sans-serif";
    c.textAlign = "center";
    const w = c.measureText(msg).width / 2 + 8;
    c.save();
    c.lineCap = "round";
    line(x - w, y - 3, x + w, y - 3, "#060d29ef", 15);
    c.restore();
    c.fillStyle = color;
    c.fillText(msg, x, y);
}
function sky(l, title = false, offset = 0) {
    if (view !== (title ? "title" : String(l)))
        landscape(l, title);
    if (title)
        c.drawImage(backdrop.canvas, 0, 0, 480, 270);
    else {
        c.save();
        c.filter = "brightness(73%) saturate(76%) contrast(115%)";
        c.drawImage(backdrop.canvas, -29 + 28 * cos(offset / 600), -9, 538, 302);
        c.restore();
        const [, night, air, stone, light] = realms[l];
        // Mehrere unabhängig wandernde Kulissen: Hallen, Hängegärten und Fernlichter.
        if (l === 0 || l === 1)
            cascade(440 - ((offset * 0.125) % 400), 81, 27, time);
        if (l >= 14)
            vista(l, offset);
        else if (l >= 11)
            ruins(l, offset);
        else
            for (const z of [0.19, 0.43]) {
                const spacing = z < 0.3 ? 87 : 163;
                const base = floor((offset * z) / spacing);
                for (let j = base - 1; j <= base + 1 + 480 / spacing; j++) {
                    const x = j * spacing - offset * z, y = 70 + cos(j * 17.53) * 40;
                    c.save();
                    c.translate(x, y);
                    c.globalAlpha = z < 0.3 ? 0.36 : 0.66;
                    const ink = z < 0.3 ? stone : night;
                    if (l === 8) {
                        polygon(ink, -45, 225, -32, 116, -7, 4, 0, -13, 15, 34, 41, 230);
                        polygon(air + "76", -32, 116, -7, 4, 0, -13, -4, 45);
                        line(6, 27, 19, 116, light, 0.7);
                        glow(0, 0, 24, air + "b2");
                    }
                    else if (l === 3) {
                        c.rotate(0.35 * sin(j));
                        polygon(ink, -15, 0, 0, -24, 14, 0, 0, 65);
                        polygon(air, 0, -24, 14, 0, 0, 19);
                        ring(0, 0, 20, light, 0.65);
                        ring(0, 0, 23, light, 0.23);
                    }
                    else {
                        c.fillStyle = ink;
                        c.beginPath();
                        c.moveTo(-14, 230);
                        c.bezierCurveTo(8, 52, -7, 4, -spacing / 2, 0);
                        c.lineTo(-spacing / 2, -8);
                        c.lineTo(spacing / 2, -8);
                        c.lineTo(spacing / 2, 0);
                        c.bezierCurveTo(5, 4, 1, 66, 14, 230);
                        c.fill();
                        if (l === 0) {
                            for (let i = 0; i < 13; i++) {
                                const a = i * 6 - 39 + sin(j) * 14, b = 10 + sin(i * 24 + j) * 13;
                                disc(a, -b, 8 + 5 * cos(i), ink);
                                line(a, -b, a - 3, 32 - b, stone, 0.7);
                                if (i % 3 === 0) {
                                    glow(a - 3, 32 - b, 7, light + "c4");
                                    disc(a - 3, 32 - b, 0.86, light);
                                }
                            }
                        }
                        else {
                            for (let i = -1; i <= 1; i++) {
                                const h = 21 + 14 * cos(i + 3 * j);
                                polygon(ink, i * 16 - 7, -7, i * 16, -h - 24, i * 16 + 7, -7);
                                line(i * 16, -16, i * 16, -23, gold, 1.3);
                            }
                        }
                        glow(0, 19, 20, light + "8a");
                        ring(0, 19, 3, light);
                        disc(0, 19, 1, light);
                    }
                    c.restore();
                }
            }
        box(0, 110, 480, 160, wash(110, 270, air + "00", air + "54", night));
    }
    flock(l, time);
    if (title)
        for (let x = 0; x < 480; x += 9)
            if (x < 154 || x > 326)
                tuft(x, 197, 1.25 + sin(x) * 0.45, realms[l][4], time);
    weather(l, time);
}
function titleScene() {
    sky(0, true);
    for (const r of [45, 48, 53])
        ring(240, 155, r, "#ffd99144", r === 48 ? 0.75 : 0.32);
    for (let j = 0; j < 20; j++) {
        const a = (PI * j) / 10 + time * 0.08;
        disc(240 + 48 * cos(a), 155 + 48 * sin(a), 0.94, gold);
    }
    fire(240, 197, 1.65);
    for (const id of [0, 1]) {
        const p = new Rider(id);
        p.x = 170 + 140 * id;
        p.y = 197;
        p.dir = id ? -1 : 1;
        p.inv = 0;
        glow(p.x, 161, 53, (id ? blue : red) + "60");
        hero(p, 3.55, true);
    }
    box(0, 198, 480, 72, wash(198, 270, "#02041600", "#040717ad", "#030711f4"));
}
function monster(e, g) {
    monsterBody(e, g);
    if (e.kind === 3 && !e.hidden)
        dread(e);
    else if (e.b < 4 && !e.hidden && !e.profile) {
        c.save();
        c.translate(e.x, e.y - 10);
        c.scale(g.focus < e.x ? -1 : 1, 1);
        c.rotate(e.cool < 0.36 ? -0.7 : 0.2);
        gauntlet(["Axt", "Bogen", "Stab"][e.kind], realms[biomes[e.b]][4]);
        c.restore();
    }
}
function monsterBody(e, g) {
    if (e.b >= 8)
        return apparition(e);
    if (e.profile)
        return warrior(e);
    const big = e.kind === 3, l = biomes[e.b], rim = realms[l][4];
    if (e.hidden) {
        glow(e.x, e.y - 2, 10, rim + "72");
        for (const d of [-1, 1])
            disc(e.x + d * 2, e.y - 3, 1, gold);
        return;
    }
    c.save();
    c.translate(e.x, e.y);
    if (e.b === 4) {
        glow(0, -54, 108, "#fa308475");
        for (const r of [48, 52, 61])
            ring(0, -54, r, rim, 0.6);
        for (let i = 0; i < 12; i++) {
            const a = (i * PI) / 6 + time * 0.4;
            line(cos(a) * 48, -54 + sin(a) * 48, cos(a) * 68, -54 + sin(a) * 68, gold, 1.3);
        }
        c.scale(2.25, 2.25);
    }
    if (big && e.b === 1) {
        // Glockengreif: bewegliche Pendel und stählerne Schwingen.
        for (const d of [-1, 1]) {
            const x = d * (43 + 6 * sin(time * 4)), y = -22 + 5 * cos(time * 4);
            line(d * 19, -34, x, y - 9, gold, 1.4);
            ring(x, y - 8, 3, gold);
            polygon(gold, x - 7, y + 6, x - 3, y - 6, x + 3, y - 6, x + 7, y + 6);
            disc(x, y + 7, 2, gold);
            glow(x, y, 16, blue + "82");
        }
    }
    if (big && e.b === 2) {
        for (let i = 0; i < 11; i++) {
            const x = -i * 5, y = -13 + i + sin(time * 4 + i / 2) * 6;
            disc(x, y, 8 - i * 0.49, charcoal);
            polygon(rim, x - 4, y - 3, x - 8, y - 15, x + 2, y - 4);
        }
        glow(-52, -6, 25, "#ff5a30dd");
    }
    if (!big && e.kind === 0)
        c.scale(1.13, 0.82);
    creature({ ...e, x: 0, y: 0 }, big
        ? l
        : [
            [0, 7, 4],
            [6, 1, 2],
            [4, 8, 2],
            [9, 5, 10],
        ][e.b][e.kind], big, g.focus < e.x ? -1 : 1);
    if (!big && e.kind === 0) {
        // Schief sitzender Zylinder und hüpfende Monokel.
        c.rotate(sin(time * 6) * 0.14);
        box(-7, -22, 14, 1.5, charcoal);
        box(-4, -30, 8, 9, charcoal);
        box(-4, -24, 8, 1.5, gold);
        ring(3, -12, 3, gold, 0.7);
    }
    if (e.flash > 0)
        ring(0, -10, 4 + (0.1 - e.flash) * 123, "#fffce7", 0.9);
    c.restore();
    if (big && e.cool < 0.43)
        label("!", e.x, e.y - (e.b === 4 ? 120 : 60), red);
}
function terrain(g, left, right) {
    for (let k = Math.max(0, floor(left / sector)); k <= Math.min(paths.length - 1, floor(right / sector)); k++) {
        c.save();
        c.translate(k * sector, 0);
        if (g.mode === "Seite") {
            const b = region(k * sector), i = roomAt(k * sector), hue = realms[biomes[b]][4];
            if (i % 3 === 0 || g.boss)
                archway(240, 204, hue + "9c");
            const shifted = (t) => floating(b, i, t);
            stonework(paths[k].filter((t) => t.y > 0 && !shifted(t)), biomes[b], k);
            for (const tile of paths[k])
                if (shifted(tile)) {
                    const y = tile.y + platformLift(b, i, tile, g.elapsed), x = tile.x + tile.w / 2;
                    lens(x, y + 7, tile.w / 2, 11, wash(y - 5, y + 18, hue, charcoal));
                    glow(x, y + 10, 23, hue + "59");
                    line(tile.x, y, tile.x + tile.w, y, hue, 2);
                }
            if ((i === 8 || (b === 4 && i === 0)) && !g.secrets.has(b)) {
                const y = paths[k].find((t) => t.x === 38).y;
                lens(62, y - 35, 40, 52, "#070d24d9");
                ring(62, y - 28, 28, hue, 1);
                glow(62, y - 14, 37, gold + "c8");
                label("?", 62, y - 34);
            }
            for (const t of paths[k])
                if (t.y <= 0) {
                    lens(t.x + t.w / 2, t.y + 5, t.w / 2, 11, wash(t.y - 6, t.y + 15, gold, charcoal));
                    line(t.x, t.y, t.x + t.w, t.y, gold, 2);
                }
        }
        c.restore();
    }
    landmarks(g, left, right);
    for (const a of g.traps)
        if (a.x > left && a.x < right)
            spikes(a.x, a.y);
    for (const { x, y } of g.dew)
        if (x > left && x < right) {
            const bob = y - 15 + sin(time * 3) * 2;
            glow(x, bob, 24, red + "ac");
            ring(x, bob, 7, gold, 0.6);
            c.fillStyle = "#ffae99";
            c.font = "bold 10px Georgia";
            c.textAlign = "center";
            c.fillText("♥", x, bob + 3);
        }
    if (!g.heart && left < 24)
        label("♥", 18, 178, red);
    for (const x of fires)
        if (x > left && x < right) {
            if (g.lit.has(x))
                fire(x, 203, x === g.checkpoint ? 1.38 : 0.85);
            else {
                box(x - 9, 201, 18, 3, charcoal);
                ring(x, 193, 7, gold);
                glow(x, 193, 16, "#ff9944a1");
                disc(x, 193, 2, gold);
            }
        }
    for (const s of g.seals)
        if (s.x < right && s.x + sector > left)
            drawSeal(s, g);
    for (const gate of g.barriers)
        if (gate.x > left && gate.x < right) {
            const living = gate.guards.filter((e) => e.life > 0);
            if (living.length) {
                const x = gate.x;
                box(x - 3, 0, 6, 224, wash(0, 218, "#ff432000", "#ff603875", "#ff9165cf"));
                for (let j = 0; j < 20; j++)
                    disc(x + 2 * sin(time * 4 + j), (time * 41 + j * 11) % 220, 0.88, gold);
                label("← ⚔ " + living.length, x, 128, red);
            }
        }
    for (let b = 0; b < biomes.length; b++) {
        if (b < 4 &&
            shrine(b) > left &&
            shrine(b) < right &&
            !g.unlocked.includes(b + 1)) {
            const x = shrine(b), hue = realms[biomes[b]][4];
            glow(x, 177, 49, hue + "ac");
            swordInStone(x, 204);
            label(weapons[b + 1], x, 155, hue);
        }
        const x = arenaX(b);
        if (!g.wins[b] && x >= left && x <= right) {
            doorway(x - 10, 204, !!g.boss, time);
            if (!g.boss)
                label(realms[biomes[b]][6], x - 10, 141);
        }
    }
    if (!g.chapter(4) && right >= 4 * span) {
        doorway(4 * span - 18, 204, true, time);
        label("◆ " + g.wins.slice(0, 4).filter(Boolean).length + " / 4", 4 * span - 30, 138);
    }
}
function lighting(g) {
    const shade = c.createRadialGradient(240, 142, 54, 240, 142, 270);
    shade.addColorStop(0, "#01072010");
    shade.addColorStop(1, "#010518ce");
    box(0, 0, 480, 270, shade);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const p of g.players)
        if (!p.dead) {
            const x = 240 + (p.x - g.camera) * g.zoom, y = 150 + (p.y - 150 - g.lift) * g.zoom;
            glow(x, y - 16, 77, (p.id ? blue : red) + "28");
            glow(x, y - 13, 28, "#fff1c029");
        }
    c.restore();
    // Nahe, unscharfe Sporen vor dem Objektiv.
    for (let j = 0; j < 19; j++) {
        const x = ((((j * 391 + time * 5 - g.camera * 1.25) % 530) + 530) % 530) - 25;
        const y = 236 + 34 * cos(time * 0.6 + j);
        glow(x, y, 4 + 4 * sin(j), realms[biomes[g.area]][4] + "51");
    }
}
function hint(g) {
    if (g.ttl > 0)
        return g.notice;
    const s = g.chamber;
    if (s)
        return (clues[s.task] + (s.timer > 0 ? " · " + s.timer.toFixed(1) + " s" : ""));
    if (g.players.some((p) => p.exposure > 0))
        return "Sandsturm · unter den Steindächern Deckung suchen";
    if (g.elapsed < 15)
        return ("Slide: unten + Laufrichtung · Waffe wechseln: " +
            keyName(controls[0][5]) +
            " · Spezial: " +
            keyName(controls[0][6]));
    const foe = g.foes
        .filter((e) => e.profile && e.life > 0 && abs(e.x - g.focus) < 146)
        .sort((a, b) => abs(a.x - g.focus) - abs(b.x - g.focus))[0];
    if (foe) {
        const [name, , , , weak, resist] = foe.profile;
        return (name +
            (foe.shielding ? " · Schild: spät parieren" : "") +
            " · Schwäche: " +
            weapons[weak] +
            " · Resistenz: " +
            weapons[resist]);
    }
    if (g.players.some((p) => p.x >= arenaX(g.area) - 88) && !g.wins[g.area])
        return g.count > 1 ? "Gemeinsam zum Tor" : "Zum Tor";
    const threat = g.foes.find((e) => e.life > 0 && e.breed >= 0 && abs(e.x - g.focus) < 120);
    if (threat)
        return (breeds[threat.breed] +
            (threat.breed === 0
                ? " · Slide oder Hammer"
                : threat.breed === 7
                    ? " · schützt nahe Verbündete"
                    : threat.breed === 8
                        ? " · zurückweichen!"
                        : ""));
    return "";
}
function render(g) {
    if (!g) {
        titleScene();
        bloom();
        return;
    }
    if (g.films.length)
        return cinema(g, g.films[0]);
    if (g.castle)
        return vault(g, g.castle);
    const l = biomes[g.area], left = g.camera - 240 / g.zoom - 50, right = g.camera + 240 / g.zoom + 50;
    sky(l, false, g.camera);
    box(0, 0, 480, 270, g.boss ? "#18031585" : "#05081947");
    c.save();
    c.translate(240 + (Math.random() - 0.5) * g.shake, 150 + (Math.random() - 0.5) * g.shake);
    c.scale(g.zoom, g.zoom);
    if (g.mode === "Schrägsicht" || g.mode === "Schwebeduell") {
        c.rotate(g.mode === "Schrägsicht" ? -0.095 : 0.065);
        c.scale(0.93, 0.8);
    }
    c.translate(-g.camera, -150 - g.lift);
    terrain(g, left, right);
    for (const p of g.players)
        if (!p.dead && p.ground)
            groundLight(p.x, p.y, 8, "#fff1c8");
    for (const e of g.targets())
        if (e.life > 0 && e.x > left && e.x < right)
            groundLight(e.x, e.y, e.kind === 3 ? 36 : 12, realms[biomes[e.b]][4]);
    for (const stain of g.stains)
        if (!stain.pool && stain.x > left && stain.x < right) {
            c.save();
            c.translate(stain.x, stain.y);
            c.scale(1, 0.34);
            c.globalAlpha = Math.min(1, stain.t * 1.6);
            const radius = 1.65;
            disc(0, 0, radius, "#800617");
            line(-radius * 0.7, -2, radius * 0.35, -2, "#ff413a", 1.3);
            c.restore();
        }
    for (const limb of g.limbs) {
        c.save();
        c.translate(limb.x, limb.y);
        c.rotate(limb.t * 8);
        c.scale(limb.dir, 1);
        line(-5, 1, 0, 0, "#ab1932", 3.3);
        gauntlet(limb.arm, gold);
        c.restore();
    }
    for (const e of g.targets())
        if (e.life > 0 && e.x > left && e.x < right) {
            c.save();
            if (g.mode === "Vogelblick") {
                c.translate(0, e.y * 0.32);
                c.scale(1, 0.68);
            }
            monster(e, g);
            c.restore();
        }
    for (const p of g.players)
        if (!p.dead) {
            c.save();
            if (p.altitude) {
                lens(p.x, p.y, 12, 4, "#050a1cc0");
                line(p.x, p.y, p.x, p.y - p.altitude, blue + "88");
                c.translate(0, -p.altitude);
            }
            if (g.mode === "Vogelblick") {
                lens(p.x, p.y, 12, 7, "#060c2299");
                c.translate(0, p.y * 0.31);
                c.scale(1, 0.69);
            }
            hero(p, g.mode === "Seite" ? 1.21 : 0.66 + p.y / 310);
            if (g.air.rain && p.ground)
                for (let n = 0; n < 7; n++) {
                    const v = (n / 7 + time * 3) % 1;
                    disc(p.x + (n % 2 ? 1 : -1) * v * 13, p.y - 7 * sin(v * PI), 1 - v, blue);
                }
            if (p.spin > 0) {
                const r = (0.49 - p.spin) *
                    [165, 230, 490, 400, 340, 108, 205, 134, 310, 360, 144, 122, 266][p.weapon];
                lens(p.x, p.y - 9, r, p.weapon === 8 ? 6 : r * 0.42, "#79ffff2a");
                ring(p.x, p.y - 14, r * 0.65, blue, 1.3);
            }
            if (p.windup > 0) {
                box(p.x - 11, p.y - 40, 22, 2, charcoal);
                box(p.x - 11, p.y - 40, 22 * (1 - p.windup / styles[p.weapon].wind), 2, gold);
            }
            if (p.ground && abs(p.vx) > 30)
                for (let j = 0; j < 8; j++) {
                    const u = (time * 2 + j * 0.125) % 1;
                    disc(p.x - p.dir * u * 18, p.y - 5 * u * sin(j * 14), 1 - u, "#e7d4be97");
                }
            const x = p.x, y = p.y - 33;
            polygon(p.id ? blue : red, x - 3, y, x, y - 3, x + 3, y, x, y + 3);
            c.restore();
        }
    for (const s of g.shots) {
        if (s.kind === "bolt") {
            lightning(s.x, s.r, s.life);
            continue;
        }
        c.save();
        if (s.altitude) {
            lens(s.x, s.y, 6, 2, charcoal);
            c.translate(0, -s.altitude);
        }
        if (s.kind === "dune")
            lens(s.x, s.y, 28, 12, gold);
        if (s.kind === "hammer" || s.kind === "gear")
            cog(s.x, s.y, 10, gold);
        if (s.kind === "gust")
            ring(s.x, s.y, 12, blue, 2);
        glow(s.x, s.y, s.r * 4, s.color + "bf");
        disc(s.x, s.y, s.r, s.color);
        disc(s.x, s.y, s.r / 2, "#fffddf");
        c.restore();
    }
    for (const f of g.particles) {
        const size = f.size * Math.min(1, f.t * 6);
        line(f.x, f.y, f.x - f.vx * 0.032, f.y - f.vy * 0.032, f.col, size * 0.6);
        if (f.size >= 3)
            polygon(f.col, f.x, f.y - size, f.x + size, f.y, f.x - f.vx * 0.085, f.y - f.vy * 0.08);
        if (f.col !== "#b30823")
            glow(f.x, f.y, size * 2.3, f.col + "83");
    }
    if (g.debug.boxes) {
        for (const p of g.players)
            ring(p.x, p.y - 10 - p.altitude, 10, blue);
        for (const e of g.targets())
            if (e.life > 0 && e.x > left && e.x < right)
                ring(e.x, e.y - 10, e.kind === 3 ? 24 : 12, red);
        for (const s of g.shots)
            ring(s.x, s.y, s.r, gold);
    }
    c.restore();
    c.save();
    c.filter = "blur(2px)";
    foreground(l, g.camera);
    c.restore();
    precipitation(g);
    lighting(g);
    bloom();
    if (g.boss) {
        label(g.ttl > 0 && g.notice !== g.story
            ? g.notice
            : `Phase ${g.boss.stage} · ${bossHint(g.boss)}`, 240, 237);
        box(105, 245, 270, 4, "#301729");
        box(105, 245, (270 * g.boss.life) / g.boss.max, 4, red);
    }
    else {
        const text = hint(g);
        if (text)
            label(text, 240, 251);
    }
    if (g.storyTime > 0 && (g.notice !== g.story || g.boss))
        label(g.story, 240, 54, "#dbfff9");
    if (g.curtain > 0) {
        box(0, 0, 480, 270, "#02092399");
        label("Kamera → " + g.nextMode, 240, 129);
        label(g.nextMode === "Schwebeduell"
            ? "Richtungstasten · Spezial halten zum Steigen"
            : g.nextMode === "Seite"
                ? "Springen"
                : "Richtungstasten · vor und zurück", 240, 150, blue);
    }
}
