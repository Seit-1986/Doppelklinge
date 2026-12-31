"use strict";
function label(msg, x, y, color = gold) {
    c.font = "600 7.5px system-ui, sans-serif";
    c.textAlign = "center";
    const w = c.measureText(msg).width / 2 + 8;
    polygon("#040a20e6", x - w - 5, y - 3, x - w, y - 10, x + w, y - 10, x + w + 5, y - 3, x + w, y + 4, x - w, y + 4);
    line(x - w, y + 4, x + w, y + 4, color + "75", 0.5);
    c.fillStyle = color;
    c.fillText(msg, x, y);
}
function sky(l, title = false, offset = 0) {
    if (view !== (title ? "title" : String(l)))
        landscape(l, title);
    if (title)
        c.drawImage(backdrop.canvas, 0, 0, 480, 270);
    else {
        c.drawImage(backdrop.canvas, -29 + 28 * cos(offset / 600), -9, 538, 302);
        const [, night, air, stone, light] = realms[l];
        // Mehrere unabhängig wandernde Kulissen: Hallen, Hängegärten und Fernlichter.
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
const signs = ["◆", "●", "▲", "✦"];
function drawSeal(s, g) {
    const hue = realms[biomes[s.b]][4];
    doorway(s.x + 438, 204, !s.open, time);
    if (s.open)
        return;
    const playing = floor(g.elapsed / 0.82) % (s.order.length + 3);
    for (let i = 0; i < s.cells.length; i++) {
        const x = runeX(s, i), y = 183;
        const active = s.b === 0
            ? s.order[playing] === i
            : s.b === 2
                ? !s.cells[i]
                : s.cells[i] || s.first === i || s.second === i;
        const icon = s.b === 0
            ? signs[i]
            : s.b === 1
                ? s.cells[i]
                    ? "✦"
                    : "○"
                : s.b === 2
                    ? ["↑", "→", "↓", "←"][s.cells[i]]
                    : active
                        ? signs[s.order[i]]
                        : "?";
        if (i)
            line(runeX(s, i - 1), y, x, y, hue + "88", 0.7);
        glow(x, y, 28, hue + (active ? "cc" : "44"));
        polygon(charcoal, x - 12, y, x, y - 21, x + 12, y, x + 8, 204, x - 8, 204);
        ring(x, y, 10, active ? hue : "#68728e", 1.2);
        c.font = "bold 11px system-ui";
        c.fillStyle = active ? hue : "#ddddee";
        c.textAlign = "center";
        c.fillText(icon, x, y + 4);
        const player = g.players.find((p) => !p.dead && abs(p.x - x) <= 26);
        if (player) {
            const ready = player.weapon === s.b + 1;
            const key = keyName(controls[player.id][ready ? 4 : 5]);
            label(icon + "   " + key + (ready ? "" : "  ⇄"), x, 144, hue);
        }
    }
}
function terrain(g, left, right) {
    for (let k = Math.max(0, floor(left / sector)); k <= Math.min(paths.length - 1, floor(right / sector)); k++) {
        c.save();
        c.translate(k * sector, 0);
        stonework(paths[k], biomes[region(k * sector)], k);
        c.restore();
    }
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
    for (let b = 0; b <= 4; b++) {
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
    if (!g.wins.every(Boolean) && right >= 4 * span) {
        doorway(4 * span - 18, 204, true, time);
        label("◆ " + g.wins.filter(Boolean).length + " / 4", 4 * span - 30, 138);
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
            const x = 240 + (p.x - g.camera) * g.zoom, y = 150 + (p.y - 150) * g.zoom;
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
    for (const s of g.seals)
        if (!s.open && g.players.some((p) => p.x > s.x - 55 && p.x < s.x + 460)) {
            const pulse = floor(g.elapsed / 0.82) % (s.order.length + 3);
            const order = s.order
                .map((v, i) => (i === pulse ? signs[v] : "·"))
                .join(" ");
            const clue = [
                `Echo  ${order}   ${s.step}/${s.order.length}`,
                "Alle an · Nachbarn kippen",
                "Alle ↑ · rechts dreht zurück",
                "Gleiche Zeichen paaren",
            ][s.b];
            return "⚔ " + weapons[s.b + 1] + "   /   " + clue;
        }
    if (g.players.some((p) => p.x >= arenaX(g.area) - 88) && !g.wins[g.area])
        return g.players.length > 1 ? "Gemeinsam zum Tor" : "Zum Tor";
    if (g.elapsed < 10)
        return g.players
            .map((p) => controls[p.id].slice(0, 3).map(keyName).join(" ") +
            "   ⚔ " +
            keyName(controls[p.id][4]))
            .join("    /    ");
    return "";
}
function render(g) {
    if (!g) {
        titleScene();
        return;
    }
    const l = biomes[g.area], left = g.camera - 240 / g.zoom - 50, right = g.camera + 240 / g.zoom + 50;
    sky(l, false, g.camera);
    c.save();
    c.translate(240 + (Math.random() - 0.5) * g.shake, 150 + (Math.random() - 0.5) * g.shake);
    c.scale(g.zoom, g.zoom);
    c.translate(-g.camera, -150);
    terrain(g, left, right);
    for (const e of g.targets())
        if (e.life > 0 && e.x > left && e.x < right)
            monster(e, g);
    for (const p of g.players)
        if (!p.dead) {
            hero(p);
            const x = p.x, y = p.y - 33;
            polygon(p.id ? blue : red, x - 3, y, x, y - 3, x + 3, y, x, y + 3);
        }
    for (const s of g.shots) {
        if (s.kind === "bolt") {
            lightning(s.x, s.r, s.life);
            continue;
        }
        glow(s.x, s.y, s.r * 4, s.color + "bf");
        disc(s.x, s.y, s.r, s.color);
        disc(s.x, s.y, s.r / 2, "#fffddf");
    }
    for (const f of g.particles) {
        const size = f.size * Math.min(1, f.t * 6);
        line(f.x, f.y, f.x - f.vx * 0.032, f.y - f.vy * 0.032, f.col, size * 0.6);
        glow(f.x, f.y, size * 2.3, f.col + "83");
    }
    c.restore();
    lighting(g);
    if (g.boss) {
        box(105, 245, 270, 4, "#301729");
        box(105, 245, (270 * g.boss.life) / g.boss.max, 4, red);
    }
    else {
        const text = hint(g);
        if (text)
            label(text, 240, 251);
    }
}
