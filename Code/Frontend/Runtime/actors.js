"use strict";
function hero(p, s = 1, title = false) {
    if (p.dead)
        return;
    const { id, x, y } = p;
    const accent = id ? blue : red;
    const cloth = id ? "#0b182c" : "#230f1b";
    const ink = "#030409";
    const cutting = (p.weapon === 0 || p.weapon >= 5) && p.swing > 0;
    const draw = p.windup > 0 ? 1 - p.windup / styles[p.weapon].wind : 0;
    if (!title) {
        for (let i = 0; i < 3; i++) {
            const a = (i * PI * 2) / 3 + time * (p.windup > 0 ? 10 : 2.6);
            const dx = x + 12 * cos(a), dy = y - 14 + 6 * sin(a) + 3 * cos(a);
            glow(dx, dy, 5, accent + "98");
            disc(dx, dy, 0.55, "#fffada");
        }
        if (p.dash > 0)
            for (let j = 0; j < 7; j++) {
                const a = x - j * p.dir * 5;
                line(a, y - 4 - j * 3, a - p.dir * 32, y - 4 - j * 3, accent + "99", 1.1);
                glow(a, y - 13, 15, accent + "44");
            }
    }
    c.save();
    c.translate(x, y);
    const facing = title ? p.dir : p.swing > 0 ? p.facing : p.tilt;
    const turn = 1 - abs(facing);
    c.scale((facing < 0 ? -1 : 1) * (1 - 0.32 * turn) * s, s);
    c.rotate(turn * 0.11);
    const sliding = clamp(p.slide * 10, 0, 1);
    c.scale(1 + sliding * 0.34, 1 - sliding * 0.5);
    if (p.airborne === "Schwimmen") {
        c.translate(-9, -7);
        c.rotate(1.02 + 0.14 * cos(time * 6));
    }
    if (p.airborne === "Fliegen") {
        plumes(-3, -16, 0.75, accent);
        c.rotate(0.29 + 0.11 * sin(time * 6));
    }
    if (p.inv > 0 && sin(time * 32) > 0)
        c.globalAlpha = 0.65;
    if (p.ground) {
        c.save();
        c.scale(1, 0.19);
        glow(0, 0, 12, "#010410ef");
        c.restore();
    }
    const walk = abs(p.vx) > 9;
    const stride = time * 15 + id;
    const step = p.airborne === "Schwimmen"
        ? 3 * cos(time * 11)
        : p.slide > 0
            ? 6
            : p.ground
                ? walk
                    ? sin(stride) * 3.6
                    : 1.6
                : 2.8;
    const rise = p.ground
        ? walk
            ? 0.8 * cos(stride * 2)
            : sin(time * 3 + id) * 0.26
        : -1;
    const glint = title ? "#ffe4aa" : "#f6ffff";
    // Gelenke von der bewegten Hüfte zu den aufgesetzten Stiefeln.
    for (const d of [-1, 1]) {
        const dx = d * (0.9 + step);
        const dy = p.ground
            ? walk
                ? Math.min(0, d * cos(stride) * 2.7)
                : 0
            : d - 2;
        const knee = 0.85 + dx * 0.63 - dy * 0.7;
        const bend = -6.1 + (rise + dy) * 0.5;
        const leg = wash(bend - 2, dy, "#192534", "#303745", "#23303d", "#16151b");
        line(d, -11 + rise, knee, bend, ink, 3.6);
        line(d, -11 + rise, knee, bend, "#4b4c52", 2.5);
        line(knee, bend, dx, dy - 1, ink, 3.2);
        polygon(leg, knee - 1.4, bend, knee + 1.35, bend, dx + 0.95, dy - 1, dx - 0.9, dy - 1);
        line(knee + 0.8, bend, dx + 0.65, dy - 1, glint, 0.29);
        polygon(ink, dx - 1.35, dy, dx - 1, dy - 1.9, dx + 1, dy - 1.7, dx + 2.9, dy - 0.8, dx + 2.8, dy);
        line(dx + 0.8, dy - 1.4, dx + 2.7, dy - 0.8, "#bca988", 0.38);
        if (p.stain > 0)
            line(dx - 0.8, dy - 0.55, dx + 2.35, dy - 0.55, "#da1736", 0.95);
        disc(knee, bend, 1.58, ink);
        disc(knee + 0.1, bend, 1.28, leg);
        line(knee - 0.7, bend, knee + 1.1, bend - 0.54, "#d7e8eb", 0.42);
    }
    c.translate(0, rise);
    c.rotate(-sliding * 0.46);
    c.rotate(cutting ? 0.09 * bladePose(p.swing).trail : walk ? 0.055 : 0);
    // Schwerer Mantel mit bewegtem Saum, Falten und schmaler Goldborte.
    const wind = time * (walk ? 8 : 3.2) + id;
    const end = (-12 - (walk ? 7 : 0) + sin(wind) * 1.2) * (1 - turn * 0.73);
    const hem = -4 - (walk ? 5 : 0) + cos(wind) * 1.4;
    const silk = wash(-19, hem, accent, cloth, ink, cloth);
    c.fillStyle = silk;
    c.beginPath();
    c.moveTo(-1, -19);
    c.bezierCurveTo(-8, -18, -6, hem - 3, end, hem);
    c.quadraticCurveTo(end + 1, hem + 2, end + 4, hem + 1);
    c.lineTo(end + 5.2, hem + 2.4);
    c.quadraticCurveTo(-5, hem, -3, -4);
    c.lineTo(1, -17);
    c.fill();
    c.strokeStyle = cloth;
    c.lineWidth = 0.52;
    c.stroke();
    for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.moveTo(-2, -18);
        c.bezierCurveTo(-6, -15, -5, hem - 3, end + j * 1.75, hem + sin(j));
        c.strokeStyle = j % 2 ? "#0d0b1c88" : accent + "73";
        c.lineWidth = j % 2 ? 0.91 : 0.39;
        c.stroke();
    }
    line(end + 0.6, hem, end + 4.5, hem + 0.65, "#efbc78", 0.3);
    // Stahl reflektiert kaltes Himmelslicht und die warme Feuerseite.
    const steel = c.createLinearGradient(-4, -15, 4, -16);
    for (const [i, color] of [
        "#adcad4",
        "#18202c",
        "#020307",
        "#0b111c",
        "#3d495b",
        "#090c12",
        glint,
    ].entries())
        steel.addColorStop(i / 6, color);
    polygon(ink, -4, -17, 1, -20, 4, -18, 4.7, -15, 3, -12, 4.6, -8, 0, -9, -4.7, -8, -3.2, -12);
    polygon(steel, -3.8, -17, 1, -19.2, 3.6, -18, 4, -15, 2.6, -12, -2.7, -12);
    polygon("#1523368a", -3, -17, 1.8, -14.5, 4, -16, 2.6, -12, -2.7, -12);
    line(1.7, -18, 1.9, -13.1, glint, 0.33);
    line(-3, -12, 3.3, -12.7, "#6d422e", 1.35);
    box(0.7, -13, 1.55, 1.2, gold);
    for (let j = 0; j < 3; j++) {
        const b = -11.5 + j;
        polygon(steel, -3, b, 3, b - 0.4, 4, b + 0.8, 0.4, b + 1.5, -4, b + 1.4);
        line(-4, b + 1.4, 0.4, b + 1.5, ink, 0.3);
    }
    polygon(accent, -3.5, -19.3, 3, -19.4, 1, -17, -3, -18);
    // Schwarze Kapuze über dem Lamellenvisier, fliegende Bindebänder.
    for (const d of [0, 1]) {
        const h = -20 + sin(wind + d) * 2 + d * 2;
        polygon(d ? cloth : accent, -1, -18, -3, -19.7, end - 2, h, end - 8, h + 2, end - 1, h + 1);
    }
    // Tiefer Kapuzenrand mit einem Lichtsaum vor dem Visier.
    lens(-0.7, -22, 7.3, 6.65, wash(-29, -16, glint, cloth, ink));
    lens(0.65, -21, 6.4, 5.5, ink);
    polygon(ink, -6, -17, -4, -24, -1, -27, 3, -26, 5, -23, 3, -18);
    polygon(steel, -6, -17, -4, -24, -1, -27, 3, -26, 4, -24, 0, -23, -2, -19);
    polygon("#090c13", -5, -18, -1, -26, 3, -25, 0, -23, -2, -19);
    line(-4, -24, -1, -27, "#c1d9e8", 0.36);
    line(-1, -27, 3, -26, glint, 0.33);
    polygon("#020306", -1, -21, 4.7, -23, 3, -18, 1, -17, -2, -19);
    c.beginPath();
    c.moveTo(-5.3, -20);
    c.quadraticCurveTo(-0.5, -29, 5.1, -23.9);
    c.strokeStyle = accent;
    c.lineWidth = 0.77;
    c.stroke();
    glow(2, -22, 4, accent + "bd");
    line(0.2, -21.6, 4, -22.55, accent, 0.71);
    disc(2, -22, 0.38, glint);
    for (let j = 0; j < 3; j++) {
        const y = -21 + j;
        polygon(steel, -1, y, 4.4 - j * 0.4, y - 0.6, 3 - j * 0.3, y + 0.6, 0.3, y + 1.5);
        line(0.3, y + 1.5, 3 - j * 0.3, y + 0.6, "#323b46", 0.23);
    }
    for (let j = 0; j < 4; j++)
        line(-4, -19 + j * 0.7, 2, -17 - j * 0.35, j === 3 ? accent : ink, 0.64);
    if (turn > 0) {
        c.save();
        c.globalAlpha *= turn;
        lens(1, -22, 6, 6, steel);
        line(-4, -22, 6, -22, ink, 1.6);
        line(-2, -22, 4, -22, accent, 0.65);
        line(1, -26, 1, -17, glint, 0.63);
        c.restore();
    }
    // Schulterplatten und der angewinkelte Schwertarm.
    const { angle, trail } = bladePose(cutting ? p.swing : 0);
    const grip = 5 + 2.1 * trail - draw * 4 - turn * 3.2;
    const gripY = -10.4 - draw * 5 + trail * sin(angle) * 3.1;
    line(-2.4, -16, -2, -11, ink, 3);
    line(-2, -11, grip, gripY, ink, 2.85);
    line(-2, -11.3, grip, gripY - 0.25, "#252b38", 1.65);
    line(-2, -12, grip, gripY - 0.96, glint, 0.33);
    for (let j = 0; j < 3; j++) {
        const b = -18.4 + j * 1.18;
        polygon(wash(b, b + 3, "#d8e6e5", "#161c27", "#192633"), -5, b + 2, -3.8, b, -1.6, b, 0, b + 2.5, -3, b + 3.1);
        line(-5, b + 2, -3, b + 3.1, j === 2 ? gold : ink, 0.35);
    }
    pearl(-3.2, -16, 2.95, "#6a96ac");
    ring(-3.2, -16, 2.82, accent, 0.46);
    disc(grip, gripY, 1.4, ink);
    disc(grip, gripY - 0.2, 1.1, "#81919e");
    if (p.guard) {
        glow(8, -10, 15, p.parry > 0 ? "#fff39de4" : "#96cdff88");
        ring(5, -11, 13, p.parry > 0 ? gold : blue, p.parry > 0 ? 1.6 : 0.5);
        polygon(gold, 4, -15, 8, -17, 11, -14, 10, -6, 7, -2, 4, -6);
        polygon(cloth, 5, -14, 8, -16, 10, -14, 9, -7, 7, -4, 5, -7);
        disc(7.5, -11, 1.7, gold);
    }
    else if (title || p.weapon >= 0) {
        c.save();
        c.translate(grip, gripY);
        c.scale(1 - turn * 0.85, 1);
        if (p.combo % 2 && cutting && !p.windup)
            c.scale(1, -1);
        if (draw > 0) {
            glow(1, 0, 14, gold + "c0");
            c.rotate(-draw * (p.weapon === 6 ? 2.45 : 1.26));
        }
        if (p.switchTime > 0)
            c.rotate(p.switchTime * 18.48);
        if (p.weapon >= 7)
            relic(p, angle, trail);
        else if (p.weapon === 3 || p.weapon === 4) {
            const color = realms[biomes[p.weapon - 1]][4];
            const pull = clamp(p.swing / 0.19, 0, 1);
            glow(8, 0, 9 + 10 * pull, color + "88");
            if (p.weapon === 3) {
                c.beginPath();
                c.moveTo(0, -12);
                c.quadraticCurveTo(13, 0, 0, 12);
                c.strokeStyle = gold;
                c.lineWidth = 1.6;
                c.stroke();
                for (const d of [-1, 1])
                    line(0, d * 12, -6 * pull, 0, color, 0.5);
                line(-6 * pull, 0, 13, 0, color);
                polygon("#fffeee", 10, -2, 16, 0, 10, 2);
            }
            else {
                line(-4, 4, 10, -4, gold, 1.4);
                ring(11, -5, 4, color, 1);
                for (let i = 0; i < 5; i++)
                    disc(11 + 4 * cos(i * 1.257 + time), -5 + 4 * sin(i * 1.257 + time), 0.8, "#ffffff");
                disc(11, -5, 2, color);
            }
        }
        else if (p.weapon === 2) {
            const kick = Math.max(0, p.swing / 0.19) ** 4;
            c.rotate(-kick * 0.19);
            polygon(ink, -6, -1.8, 5, -1.8, 5, 1.5, 0, 1.4, -6, 3);
            polygon("#884a2b", -5.6, -1, 4, -1.2, 3, 0.6, -5.6, 2.1);
            box(1, -2, 14, 2.6, wash(-2, 0.6, glint, "#435569", ink));
            for (const x of [3, 7, 14])
                box(x, -2.35, 1, 3.15, gold);
            if (kick > 0.2)
                glow(15, -1, kick * 13, "#ffb740e1");
        }
        else if (p.weapon === 1) {
            c.translate(8 * sin((Math.max(0, p.swing) * PI) / 0.19), 0);
            line(-5, 0, 31, 0, wash(-0.9, 0.9, "#e1ab64", "#925236", ink), 1.8);
            polygon(wash(-2, 2, glint, "#9bbecf", ink), 27, 0, 31, -2, 38, 0, 31, 2);
            line(29, 0, 37, 0, glint, 0.37);
            box(27, -1.5, 1, 3, gold);
            glow(34, 0, 8, "#80ffe4ae");
            for (const d of [-1, 1])
                polygon("#70efbe", 22, 0, 24, 0, 19, d * 4);
        }
        else {
            c.rotate(title ? -1.03 + sin(time * 1.6 + id) * 0.015 : angle);
            if (trail) {
                c.save();
                c.globalAlpha *= trail;
                c.beginPath();
                c.arc(0, 0, p.weapon === 6 ? 37 : p.weapon === 5 ? 18 : 28, -1.85, 0);
                c.lineTo(11, 0);
                c.quadraticCurveTo(20, -10, -7.7, -27);
                c.fillStyle = accent + "88";
                c.fill();
                c.beginPath();
                c.arc(0, 0, p.weapon === 6 ? 36 : p.weapon === 5 ? 17 : 27, -1.42, 0);
                c.strokeStyle = "#fffee3";
                c.lineWidth = 1.2;
                c.stroke();
                glow(23, 0, 12, accent + "b0");
                c.restore();
            }
            const length = title
                ? 19
                : p.weapon === 5
                    ? 13
                    : p.weapon === 6
                        ? 34
                        : 20 + trail * 6;
            if (p.weapon === 6) {
                polygon(steel, 3, -3, 26, -4, 36, 0, 28, 5, 3, 3);
                line(3, 3, 28, 5, glint, 0.7);
                line(28, 5, 36, 0, gold, 0.5);
            }
            else if (p.weapon === 5) {
                polygon(steel, -2, 0, -10, 5, -14, 5, -10, 2);
                line(-2, 0, -14, 5, glint, 0.6);
            }
            line(-3.7, 0, 3, 0, "#553429", 1.38);
            disc(-3.8, 0, 1.08, gold);
            disc(-3.8, 0, 0.63, "#553429");
            polygon(ink, 2, -2, length - 3, -1.4, length + 1, 0, length - 3, 1.4, 2, 2);
            polygon(wash(-1.55, 1.55, "#fffef2", "#8eacbb", "#e4f2f4"), 2, -1.55, length - 3, -1.13, length, 0, length - 3, 1.13, 2, 1.55);
            polygon(wash(0, 1.5, "#384856", id ? "#8ecbe6" : "#dbb085", glint), 2, 0, length, 0, length - 3, 1.13, 2, 1.55);
            line(4, 0, length - 3, 0, glint, 0.26);
            polygon(gold, 4.1, -4.6, 3.52, -0.2, 4.1, 4.6, 2.8, 3.8, 2.2, 0, 2.8, -3.8);
            disc(3, 0, 1.35, ink);
            disc(3, 0, 0.92, accent);
            if (title) {
                const shimmer = 5 + 12 * (0.5 + 0.5 * sin(time * 1.1 + id));
                glow(shimmer, -1.15, 2.4, "#ffffffae");
                line(shimmer - 0.9, -1.15, shimmer + 0.9, -1.15, glint, 0.32);
            }
            glow(length, 0, 3, "#ffffcfb0");
        }
        disc(0, 0, 1.49, ink);
        disc(0.2, -0.25, 1.1, "#a9bace");
        c.restore();
    }
    c.restore();
}
function flock(l, t) {
    if (![0, 1, 6, 7, 11, 12].includes(l))
        return;
    for (let j = 0; j < 7; j++) {
        const x = ((t * 14 + 166 - j * 7 + 560) % 560) - 38;
        const y = 114 + sin(t * 0.72 + j) * 3 + sin(j * 3.4) * 9 + cos(t * 0.42) * 6;
        const wing = sin(t * 7 + j) * 2.5;
        c.fillStyle = "#06102ad6";
        c.beginPath();
        c.moveTo(x - 3.7, y + wing);
        c.quadraticCurveTo(x - 1, y - 1, x, y);
        c.quadraticCurveTo(x + 2, y - 2, x + 4, y + wing);
        c.quadraticCurveTo(x + 2, y - 1, x, y + 1.35);
        c.fill();
    }
}
function tuft(x, y, scale, light, t) {
    const wind = sin(t * 2.7 + x * 0.08) + 0.4 * sin(t * 4.3 + x);
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    for (let j = -3; j <= 3; j++) {
        const tip = j * 1.86 + wind * 1.8, h = 5 + sin(x + j * 4) * 2 - abs(j) * 0.48;
        c.fillStyle = j % 3 ? light + "ad" : "#448884";
        c.beginPath();
        c.moveTo(j - 1, 0);
        c.quadraticCurveTo(j, -h * 0.5, tip, -h);
        c.quadraticCurveTo(j + 1, -h * 0.4, j + 0.6, 0);
        c.fill();
    }
    if (floor(x) % 3 === 0) {
        glow(wind, -6, 5, light + "95");
        disc(wind, -6, 0.76, "#ffffd3");
    }
    c.restore();
}
