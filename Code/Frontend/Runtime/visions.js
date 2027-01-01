"use strict";
// Abgerundete, beleuchtete Volumen; lokale Koordinaten auch für bewegte Gelenke.
function pearl(x, y, r, hue, dark = charcoal) {
    const fill = c.createRadialGradient(x - r * 0.32, y - r * 0.46, r * 0.04, x, y, r);
    fill.addColorStop(0, "#fffada");
    fill.addColorStop(0.28, hue);
    fill.addColorStop(1, dark);
    disc(x, y, r, fill);
}
function lens(x, y, w, h, ink) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    disc(0, 0, 1, ink);
    c.restore();
}
function cog(x, y, r, hue) {
    c.save();
    c.translate(x, y);
    c.rotate((time * 13) / r);
    ring(0, 0, r, hue, r * 0.2);
    ring(0, 0, r * 0.3, gold, 2);
    for (let j = 0; j < 16; j++) {
        c.rotate(PI / 8);
        line(r, 0, r * 1.21, 0, hue, r * 0.19);
        if (j % 4 === 0)
            line(r * 0.28, 0, r, 0, hue, r * 0.13);
    }
    c.restore();
}
function plumes(x, y, s, hue) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    for (const d of [-1, 1]) {
        c.save();
        c.scale(d, 1);
        c.rotate(0.42 * sin(time * 7));
        for (let n = 0; n < 5; n++) {
            c.rotate(0.18);
            c.fillStyle = wash(-33, 0, hue, charcoal);
            c.beginPath();
            c.moveTo(0, 0);
            c.quadraticCurveTo(10, -25, 28 - n * 2, -32);
            c.quadraticCurveTo(18, -7, 0, 0);
            c.fill();
            line(0, 0, 24 - n * 2, -27, hue, 0.56);
        }
        c.restore();
    }
    c.restore();
}
function vista(l, offset) {
    const [, night, air, rock, rim] = realms[l], k = biomeKind(biomes.indexOf(l));
    for (const z of [0.18, 0.47]) {
        c.save();
        c.globalAlpha = (z < 0.3 ? 0.4 : 0.73) * (ringPainted ? 0.68 : 1);
        const dx = offset * z;
        for (let n = -1; n <= 6; n++) {
            const j = floor(dx / 106) + n, x = n * 106 - (dx % 106), y = 91 + 36 * sin(j * 47 + z) + 22 * z;
            if (k === 8) {
                lens(x, y + 94, 161, 63, wash(y + 30, y + 141, air, rock, night));
                for (const d of [-24, 24]) {
                    line(x + d, y + 8, x + d, y + 68, rock, 12);
                    line(x + d - 5, y + 8, x + d - 5, y + 67, air, 2);
                }
                line(x - 36, y + 6, x + 33, y + 6, night, 11);
            }
            else if (k === 9) {
                polygon(wash(y - 45, 197, rim, rock, night), x - 48, 191, x, y - 46, x + 42, 191);
                polygon(air, x, y - 46, x + 20, y + 59, x + 6, y + 34);
                lens(x, 198, 100, 16, air);
                line(x - 72, 196, x + 32, 196, rim, 0.8);
            }
            else if (k === 10) {
                polygon("#8affff18", x, 0, x + 27, 0, x + 50 * sin(time * 0.45) + 96, 242, x - 13, 242);
                for (let i = 0; i < 8; i++) {
                    const a = x + i * 8, h = 38 + 55 * sin(i * 3 + j);
                    line(a, 219, a + 9 * sin(i + time), 163 + h * 0.5, rock, 6);
                    pearl(a + 9 * sin(i + time), 163 + h * 0.5, 6, rim);
                }
            }
            else if (k === 11) {
                const h = y + 6 * sin(time + j);
                lens(x, h + 41, 49, 21, night);
                lens(x, h + 32, 51, 13, air);
                for (let i = -1; i <= 1; i++) {
                    const a = x + 18 * i;
                    line(a, h + 28, a, h, rock, 14);
                    polygon(night, a - 10, h + 1, a, h - 31 + 9 * i, a + 10, h + 1);
                    disc(a, h + 7, 2, gold);
                }
            }
            else if (k === 12) {
                line(x, y, x - 9, 248, night, 21);
                for (let i = -3; i <= 3; i++) {
                    const a = x + i * 12 + sin(time + j + i) * 4;
                    line(a, y, a - 5, y + 42 + 17 * cos(i + j), rock, 1.3);
                    pearl(a, y, 19, rock);
                    lens(a, y - 7, 18, 8, i % 2 ? air : rim);
                    glow(a, y - 5, 23, rim + "77");
                    disc(a - 7, y - 10, 2, night);
                }
            }
            else if (k === 13) {
                line(x, 0, x, 270, rock, 12);
                cog(x, y, 26 + 7 * sin(j), air);
                cog(x + 39, y + 44, 27, night);
            }
            else if (k === 14) {
                polygon(night, x - 33, 253, x - 6, y - 23, x + 4, y - 35, x + 38, 269);
                line(x, y - 23, x + 13, 225, air, 5);
                glow(x, y, 44, air + "b2");
            }
            else {
                ring(x, y, 44, rock, 13);
                for (let i = 0; i < 8; i++) {
                    const a = i * 0.785 + time * 0.12;
                    line(x, y, x + 42 * cos(a), y + 42 * sin(a), rim, 1.4);
                }
                polygon(wash(y - 46, y + 74, rim, air, night), x - 9, y, x, y - 44, x + 9, y, x, y + 72);
                glow(x, y, 42, rim + "77");
            }
        }
        c.restore();
    }
    if (k === 11)
        for (let j = 0; j < 3; j++) {
            const x = ((time * 38 + 187 * j) % 560) - 38, y = 69 + j * 22 + 9 * cos(time + j);
            plumes(x, y, 0.44, night);
            lens(x, y, 10, 3, night);
            line(x, y, x - 26, y + 5 * sin(time * 4), night, 2);
            disc(x + 8, y, 1, gold);
        }
}
function drawSeal(s, g) {
    doorway(s.x + 438, 204, !s.open, time);
    if (s.open)
        return;
    const t = s.task, pts = fixtures(s);
    for (const [j, [a, h]] of pts.entries()) {
        const x = s.x + a, y = h - 10, done = t === "core" || t === "timed" ? s.step & (1 << j) : s.step > j;
        const hue = done ? "#69ffc9" : gold;
        glow(x, y, 26, hue + "95");
        switch (t) {
            case "key":
                ring(x, y - 4, 5, gold, 2);
                line(x, y, x, y + 9, gold, 2);
                line(x, y + 7, x + 5, y + 7, gold, 2);
                break;
            case "push":
                if (j) {
                    line(x - 25, h - 2, x + 25, h - 2, blue, 4);
                }
                else {
                    box(x - 12, h - 24, 24, 24, wash(h - 24, h, "#8eb7ce", charcoal));
                    ring(x, y, 6, gold);
                }
                break;
            case "shot":
                for (let i = 3; i > 0; i--)
                    disc(x, y, i * 4, i % 2 ? hue : charcoal);
                break;
            case "hook":
                line(x, 0, x, y - 7, gold, 2);
                ring(x, y, 8, gold, 3);
                for (const p of g.players)
                    if (g.switchInReach(p, s) && p.swing > 0)
                        for (let k = 1; k < 35; k++)
                            ring(p.x + ((x - p.x) * k) / 35, p.y - 12 + ((y - p.y + 12) * k) / 35 + 5 * sin(k * 0.09), 2.3, k % 2 ? gold : blue, 1.2);
                break;
            case "timed":
            case "core":
                line(x, h, x + (done ? 9 : -9), y - 6, hue, 3);
                pearl(x + (done ? 9 : -9), y - 6, 5, hue);
                break;
            case "bubble":
            case "flight":
                ring(x, h, 19, hue, j === s.step ? 2.2 : 0.6);
                if (t === "bubble" && !j)
                    pearl(x, h, 9, blue);
                break;
            case "prism": {
                const turn = s.turn[j], ok = turn === (j ? 3 : 1);
                const lit = !j || s.turn[0] === 1;
                if (!j)
                    line(x - 107, y, x, y, gold, 2);
                else
                    ring(s.x + 392, 152, 12, gold, 2);
                const angle = (turn * PI) / 2;
                if (lit)
                    line(x, y, ok ? s.x + (j ? 392 : 310) : x + 60 * cos(angle), ok ? (j ? 152 : 82) : y + 60 * sin(angle), ok ? blue : red, 2);
                pearl(x, y, 13, blue);
                line(x, y, x + 11 * cos(angle), y + 11 * sin(angle), charcoal, 3);
                break;
            }
            case "bell":
                lens(x, y, 10, 13, gold);
                line(x - 13, h, x + 13, h, gold, 3);
                ring(x, y, 18 + 4 * cos(g.elapsed * 4), cos(g.elapsed * 4) > 0.3 ? "#fcffdf" : charcoal, 2);
                break;
            case "wind":
                cog(x, y - 7, 18, hue);
                label("→", x, h - 47);
                break;
            case "crack":
                box(x - 11, h - 64, 22, 64, charcoal);
                line(x - 4, h - 61, x + 5, y - 23, gold, 2);
                line(x + 5, y - 23, x - 3, h, gold, 2);
                break;
            case "rain":
                lens(x, h - 2, 22, 6, charcoal);
                lens(x, h - 4, 18, 2 + s.step * 3, blue);
                break;
            case "scale": {
                const load = g.players.find((p) => abs(p.x - x) < 23 && p.ground && abs(p.y - h) < 8);
                const tilt = load ? 5 : 13;
                polygon(charcoal, x + 40, h + 47, x + 52, h + 6, x + 64, h + 47);
                line(x, h + 11 - tilt, x + 104, h + 11 + tilt, gold, 4);
                lens(x + 104, h + 10 + tilt, 22, 5, gold);
                pearl(x + 104, h - 2 + tilt, 13, blue);
                lens(x, h, 22, 4, gold);
                break;
            }
            default:
                pearl(x, y, 9, hue);
                ring(x, y, 16 + sin(time * 4), hue);
        }
    }
}
function relic(p, angle, trail) {
    const w = p.weapon, hue = [red, gold, "#e397ff", blue, gold, "#8affd1"][w - 7];
    const reach = 24 + trail * 22;
    if (p.spin > 0) {
        c.rotate(p.spin * 13);
        glow(0, 0, 45, hue + "85");
    }
    switch (w) {
        case 7:
            for (const d of [-1, 1]) {
                c.rotate(angle * d + 0.5 * d * trail);
                polygon(wash(-3, 4, "#ffffff", hue, charcoal), 0, 0, 17, -2, 24, -6 * d, 16, 2, 0, 2);
                c.translate(-8, -5);
            }
            break;
        case 8:
            c.rotate(angle);
            line(-5, 0, reach, 0, gold, 2);
            box(reach - 10, -11, 15, 22, wash(-11, 11, "#ffffff", "#455474", charcoal));
            ring(reach - 3, 0, 4, hue, 1.6);
            break;
        case 9:
            for (let j = 1; j <= 20; j++)
                ring(j * (1 + 3.1 * trail), sin(time * 7 - j * 0.42) * (7 - 4 * trail), 2, j % 2 ? hue : gold, 1);
            break;
        case 10:
            c.rotate((p.aim * PI) / 2);
            line(-8, 0, reach, 0, blue, 1.8);
            polygon("#ddffff", reach - 7, -3, reach + 14, 0, reach - 7, 3);
            glow(reach, 0, 10, blue);
            break;
        case 11:
            line(-4, 0, 16, 0, "#6e482b", 5);
            for (const d of [-1, 1]) {
                line(14, 0, 5, d * 12, gold, 2);
                line(5, d * 12, 0, 0, blue, 0.6);
            }
            line(0, 0, 23, 0, blue, 1.1);
            pearl(9, 0, 3 + p.chargeTime, hue);
            break;
        case 12:
            c.rotate(angle);
            for (let n = -6; n <= 6; n++) {
                const a = n * (0.13 + trail * 0.08);
                line(0, 0, 21 * cos(a), 21 * sin(a), n % 3 ? hue : gold, 2.4);
                disc(20 * cos(a), 20 * sin(a), 1.2, "#ffffff");
            }
    }
    if (trail)
        glow(19, 0, trail * 21, hue + "9a");
}
function apparition(e) {
    const big = e.kind === 3, b = e.b, r = e.breed, hue = realms[biomes[b]][4], u = time * 4 + e.phase, ink = "#090922";
    if (e.hidden) {
        lens(e.x, e.y, 13, 3, gold);
        return;
    }
    c.save();
    c.translate(e.x, e.y);
    c.scale(e.facing * (big ? 1.7 : 0.81), big ? 1.7 : 0.81);
    const color = e.flash > 0
        ? "#ffffff"
        : big
            ? hue
            : [
                "#b8b2e0",
                red,
                "#91ff7e",
                blue,
                "#2fd9cd",
                gold,
                "#f578ef",
                "#fffbd1",
                "#ff5321",
                "#a397cb",
            ][r];
    if (big && b === 23) {
        const shade = new Rider(1, 7);
        shade.y = 0;
        shade.inv = 0;
        shade.swing = e.cool < 0.3 ? e.cool : 0;
        hero(shade, 1.24);
        ring(0, -17, 24, hue);
        c.restore();
        if (e.cool < 0.65)
            label("!", e.x, e.y - 65, red);
        return;
    }
    if (big ? [11, 15, 19, 22].includes(b) : r === 3)
        plumes(0, -17, b === 15 ? 1.36 : 0.95, color);
    if (big ? [10, 11, 17, 18].includes(b) : r === 4)
        for (let j = 12; j > 0; j--) {
            const y = -12 + 6 * sin(u - j * 0.51);
            pearl(-j * 4, y, 10 - j * 0.63, color);
            polygon(color, -j * 4, y - 6, -j * 4 - 5, y - 14, -j * 4 + 4, y - 5);
        }
    if (big && [13, 21].includes(b))
        cog(0, -20, 22, color);
    for (const d of [-1, 1]) {
        if (big ? [8, 14, 16].includes(b) : r === 0) {
            pearl(d * 15, -14 + sin(u + d) * 4, 9, color);
            line(d * 7, -18, d * 19, -12, ink, 3);
        }
        if (big ? [9, 12, 20].includes(b) : r === 7)
            for (let j = 0; j < 4; j++)
                line(0, -13, d * (8 + 5 * j), -39 + sin(u + j) * 6 + j * 4, color, 2);
        if (big ? b === 18 : r === 9)
            for (let j = 0; j < 4; j++) {
                line(0, -11, d * 18, -19 + j * 6, ink, 3);
                line(d * 18, -19 + j * 6, d * 24, -8 + j * 4 + sin(u) * 4, color, 2);
            }
        line(d * 5, -12, d * 8, -2, ink, 5);
    }
    pearl(0, -14, 13, color);
    pearl(2, -23, 10, color);
    lens(4, -22, 8, 5, ink);
    for (const d of [-1, 1]) {
        disc(5 + d * 3, -23, 1.6, gold);
        glow(5 + d * 3, -23, 6, color + "a0");
    }
    if (big) {
        if (b === 8) {
            for (let j = 0; j < 3; j++) {
                const w = 18 - j * 4;
                box(-w, -32 - j * 5, w * 2, 5, wash(-37 - j * 5, -27 - j * 5, gold, "#844931"));
            }
            for (const d of [-1, 1])
                line(d * 14, -30, d * 12, -8, gold, 2);
            pearl(0, -12, e.mark > 0 ? 7 : 3, e.mark > 0 ? red : gold);
        }
        if (b === 9) {
            for (let j = 0; j < 5; j++) {
                const a = j * 6 - 12;
                polygon(wash(-19, 1, blue, "#354373"), 0, -18, a - 5, 1, a + 5, 1);
                line(a - 5, 0, 0, -15, "#d7ffff", 0.5);
            }
            ring(2, -23, 14, blue, 1);
        }
        if (b === 12) {
            for (let d = -1; d <= 1; d++)
                lens(d * 10, -34 + 3 * cos(u + d), 13, 10, wash(-44, -25, hue, "#174332"));
        }
        if (b === 13) {
            box(-7, -41, 15, 12, ink);
            line(-13, -30, 14, -30, gold, 2);
            cog(3, -11, 7, hue);
        }
        if (b === 11 || b === 17) {
            polygon(color, 4, -21, 23, -20, 17, -13, 4, -13);
            polygon(ink, -8, -28, -18, -43, 1, -29);
            line(10, -16, 18, -16, red, 1.3);
        }
        if (b === 10) {
            for (let j = 0; j < 5; j++) {
                line(2, -15, 14 + sin(u + j) * 7, -6 + j * 2, blue, 1.4);
                disc(14 + sin(u + j) * 7, -6 + j * 2, 1.5, hue);
            }
        }
        for (let j = 0; j < (b % 5) + 2; j++) {
            const a = (j * PI) / ((b % 5) + 1);
            pearl(19 * cos(a), -23 - 18 * sin(a), 2.6, color);
        }
        if (b === 14) {
            line(9, -9, 25, -40, gold, 3);
            box(14, -46, 24, 12, ink);
        }
        if (b === 20)
            lens(0, -31, 26, 10, red);
        if (b === 16) {
            ring(16, -5, 13, gold, 3);
            disc(16, -5, 10, ink);
        }
    }
    if (e.shielding)
        lens(15, -13, 4, 16, gold);
    if (e.shield || r === 7 || e.ward > 0)
        ring(0, -17, 27, color, 1);
    if (r === 8)
        pearl(0, -10, 8, red);
    c.restore();
    if (e.mark > 0)
        label("✦", e.x, e.y - 55);
    if (r === 1 && e.cool < 0.65)
        lens(e.target, e.targetY, 22, 4, "#ff453aaa");
    if (e.cool < 0.65)
        label("!", e.x, e.y - (big ? 71 : 40), red);
    if (!big) {
        box(e.x - 11, e.y - 30, 22, 2, ink);
        box(e.x - 11, e.y - 30, (22 * e.life) / e.max, 1.6, color);
    }
}
function landmarks(g, left, right) {
    const k = biomeKind(g.area), e = g.boss, t = g.elapsed, ink = realms[biomes[g.area]][4];
    if (g.mode !== "Seite") {
        const start = e ? arenaX(e.b) : (g.chamber?.x ?? 0);
        lens(start + 240, 145, 295, 115, wash(28, 255, "#0e133b", "#324662", "#101832"));
        for (let i = 0; i < 11; i++) {
            line(start + 48 * i, 56, start + 48 * i, 214, ink + "31");
            line(start, 56 + i * 16, start + 480, 56 + i * 16, ink + "31");
        }
        if (e?.b === 8 && e.cool < 0.68)
            ring(e.target, e.targetY, 22, red, 2);
        if (e?.b === 12)
            for (const [x, y, w, h] of roots) {
                box(start + x, y, w, h, "#092523");
                for (let i = 0; i < 16; i++)
                    pearl(start + x + (w * i) / 16, y + (h * i) / 16, 8, ink);
            }
        return;
    }
    for (let j = Math.max(0, floor(left / sector)); j <= Math.min(paths.length - 1, floor(right / sector)); j++) {
        const x = j * sector, i = roomAt(x);
        if (k === 8) {
            for (let n = 0; n < 3; n++) {
                const a = x + 55 + n * 160;
                line(a, 122, a, 201, "#402538", 13);
                line(a - 26, 123, a + 26, 123, gold, 5);
                if (g.air.sand)
                    label("Deckung", a, 111);
            }
            if ([1, 4, 7, 11].includes(i))
                for (let n = 0; n < 10; n++)
                    lens(x + 161 + n * 16, 196 + 4 * sin(t + n), 22, 6, "#ebad66af");
        }
        if (k === 13 && i === 8) {
            const a = x + 225 + 126 * sin(t * 1.65);
            line(x + 225, -180, a, 82, gold, 2);
            cog(a, 82, 17, gold);
        }
        if (k === 14 || k === 11) {
            for (let n = 0; n < 20; n++) {
                const h = 210 - ((n * 39 + t * 93) % 220), a = x + 212 + sin(n + t) * 31;
                line(a, h, a, h - 18, ink + "75");
            }
            if (k === 14) {
                const h = g.lava;
                if (i === 6 && g.broken.has(g.area))
                    box(x + 172, 128, 132, 100, t > g.broken.get(g.area) ? "#1f0a20" : "#ff66008f");
                box(x, h, 480, 280 - h, wash(h, 280, gold, red, "#741329"));
                for (let a = 0; a < 480; a += 9)
                    lens(x + a, h + sin(a + t * 4) * 2, 9, 3, gold);
            }
        }
        if (k === 10) {
            for (let n = 0; n < 4; n++) {
                const h = 69 + n * 46;
                line(x, h, x + 480, h, blue + "24", 16);
                for (let a = 0; a < 12; a++)
                    ring(x + ((a * 40 + 480 + ((t * g.air.wind * channel(h)) % 480)) % 480), h, 1 + (a % 3), blue + "93");
            }
        }
    }
    if (!e)
        return;
    const start = arenaX(e.b);
    if (e.cool < 0.68 && [8, 11, 14, 19].includes(e.b)) {
        lens(e.target, e.targetY, 28, 5, "#ff5538ae");
        ring(e.target, e.targetY - 15, 12 + e.cool * 18, red, 1);
    }
    switch (e.b) {
        case 9:
            for (const a of [110, 365])
                polygon(blue, start + a - 10, 204, start + a, 141, start + a + 10, 204);
            c.save();
            c.translate(start * 2 + 480, 0);
            c.scale(-1, 1);
            c.globalAlpha = 0.48;
            apparition(e);
            c.restore();
            break;
        case 10:
            ring(start + 136, 205 - ((t * 38) % 135), 12, blue, 2);
            break;
        case 13:
            cog(start + 225, e.base - 21, 20, gold);
            label("Hebel", start + 225, e.base - 48, e.cool > 0.65 ? gold : red);
            break;
        case 14:
            line(start + 405, -240, start + 405, 204, gold, 4);
            break;
    }
}
function precipitation(g) {
    const { wind, rain, snow, sand } = g.air;
    if (snow || sand)
        box(0, 0, 480, 270, sand ? "#e98e5544" : "#c5efff51");
    if (g.boss?.b === 10 && g.boss.stage === 2) {
        const shade = c.createRadialGradient(240, 130, 38, 240, 130, 185);
        shade.addColorStop(0, "#00031b44");
        shade.addColorStop(1, "#00031bad");
        box(0, 0, 480, 270, shade);
    }
    if (rain || snow || sand)
        for (let j = 0; j < 175; j++) {
            const v = 1 + sin(j * 3.1) * 0.52, x = (((j * 89 + g.elapsed * wind * 2 * v) % 510) + 510) % 510, y = (j * 31 + g.elapsed * (rain ? 257 : sand ? 14 : 46) * v) % 276;
            line(x, y, x + wind * 0.14, y + (rain ? 12 : sand ? 0 : 3), sand ? "#fff39ba6" : "#eaffff96", snow ? 1.5 : 0.6);
        }
}
function bossHint(e) {
    switch (e.b) {
        case 8:
            return e.mark > 0
                ? "Schwachpunkt offen!"
                : "Nach dem Einschlag angreifen";
        case 9:
            return e.shield ? "Slide gegen Kristallpfeiler" : "Frostschild gebrochen";
        case 10:
            return "Luftblasen heilen · in alle Richtungen schwimmen";
        case 11:
            return e.stage === 1
                ? "Sturzflug ausweichen"
                : "Frei fliegen · Feuerböen";
        case 12:
            return "Zwischen den Ranken dem Sporenregen ausweichen";
        case 13:
            return "Nach oben! Hebel nach dem Angriff treffen";
        case 14:
            return "Lava steigt · Geisterfächer lenkt Hämmer zum Schalter";
        case 23:
            return e.unlocked < e.stage || (e.stage === 3 && e.unlocked < 4)
                ? [
                    "Slide: unten + Laufrichtung",
                    "Runen-Armbrust treffen",
                    "Armbrust halten, dann Spezial treffen",
                    "Geisterfächer gegen Lichtbolzen schwingen",
                ][e.unlocked]
                : "Spiegel offen · angreifen";
        default:
            return e.profile
                ? "Schwäche: " + weapons[e.profile[4]]
                : realms[biomes[e.b]][6];
    }
}
