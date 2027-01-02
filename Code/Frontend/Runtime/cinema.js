"use strict";
function archway(x, y, ink) {
    c.save();
    c.translate(x, y);
    for (const d of [-1, 1]) {
        const wall = wash(-155, 0, "#080c18", "#243040", "#10141f");
        box(d * 54 - 12, -160, 24, 160, wall);
        for (let j = 0; j < 13; j++) {
            line(d * 54 - 12, -j * 12, d * 54 + 12, -j * 12, "#040712", 1.2);
            line(d * 54 - 11, 1 - j * 12, d * 54 + 11, 1 - j * 12, "#a6c5dc42", 0.6);
        }
        box(d * 54 - 14, -90, 28, 5, ink);
        box(d * 54 - 16, -85, 32, 5, charcoal);
        for (let j = 0; j < 4; j++) {
            c.beginPath();
            c.moveTo(d * (39 + j * 4), -80);
            c.quadraticCurveTo(d * (40 + j * 4), -127, 0, -147 - j * 6);
            c.strokeStyle = j === 0 ? ink : j % 2 ? "#253042" : "#090c18";
            c.lineWidth = j === 0 ? 1 : 6;
            c.stroke();
        }
    }
    c.restore();
}
function dread(e) {
    c.save();
    c.translate(e.x, e.y - (e.b === 4 ? 86 : 44));
    const ink = "#06050d", ivory = wash(-32, 14, "#5d4035", "#ded4b3", "#78726c", "#2e2226");
    const t = time * 2 + e.b;
    const horns = 1 + (e.b % 4);
    c.scale(0.82 + 0.09 * horns, 1 + 0.06 * sin(t));
    glow(0, -5, 92, "#a10e405e");
    for (const d of [-1, 1]) {
        c.save();
        c.scale(d, 1);
        for (let j = 0; j < 2 + horns; j++) {
            const x = 27 + j * 7 + 6 * sin(t + j);
            const y = 8 + j * 4 + 10 * cos(t * 0.85 + j);
            c.beginPath();
            c.moveTo(6, 5);
            c.bezierCurveTo(25, -40 - j * 4, x + 8, -21, x, y);
            c.strokeStyle = ink;
            c.lineWidth = 4 - j * 0.42;
            c.stroke();
            pearl(x, y, 1.9, e.cool < 0.45 ? gold : red);
        }
        polygon(ivory, 3, 2, 13, -13, 28, -20, 35, -38, 33, -15, 14, 1, 7, 10);
        polygon(ink, 10, -3, 19, -18, 18, -30, 24, -17, 18, -7);
        for (let r = 1; r < horns; r++)
            polygon(ivory, 6 * r, -8, 8 * r, -29 - r * 3 + sin(t + r) * 4, 6 * r + 4, -13);
        c.restore();
    }
    polygon(ivory, -13, -10, 0, -15, 13, -10, 10, 3, 0, 17, -10, 3);
    for (const d of [-1, 1]) {
        polygon(ink, d * 11, -6, d * 2, -2, d * 5, 4, d * 10, 1);
        glow(d * 6, 0, 9, "#ff1541bb");
        disc(d * 6, 0, 1.3, "#fff5b4");
        for (let n = 1; n < 4; n++)
            line(d * n * 1.6, 6, d * n, 12 + (n % 2) * 2, ink, 1);
    }
    c.restore();
}
function cinema(g, film) {
    const { kind, id, age: t } = film;
    const boss = kind === "boss", intro = kind === "intro";
    const realm = realms[biomes[boss ? id : g.area]], hue = boss ? red : intro ? "#c45360" : gold;
    const cut = clamp((t - 0.8) * 3, 0, 1), fall = clamp((t - 1.09) * 0.9, 0, 1);
    c.save();
    box(0, 0, 480, 270, wash(0, 230, "#01040a", "#10182b", "#392337", "#060912"));
    glow(240, 100, 170, hue + "69");
    disc(240, 91, 36, "#ffe7be");
    disc(232 + 3 * t, 88, 35, "#390e23");
    c.translate(240, 145);
    c.scale(1 + t * 0.035, 1 + t * 0.035);
    c.translate(-240, -145);
    for (let j = -2; j <= 2; j++)
        archway(240 + j * 115, 201, "#75614b");
    box(-20, 200, 520, 75, wash(200, 254, "#6f6356", "#141523", "#04050a"));
    let caption = "";
    if (intro) {
        for (let j = -4; j <= 4; j++) {
            const x = 240 + j * 12, h = 105 - abs(j) * 11 + sin(j) * 16;
            box(x - 6, 201 - h, 12, h, charcoal);
            polygon(charcoal, x - 8, 202 - h, x, 170 - h, x + 8, 202 - h);
            for (let i = 1; i < 4; i++)
                box(x - 1, 190 - h + 14 * i, 2, 6, gold);
        }
        for (const d of [-1, 1]) {
            const p = new Rider(d === 1 ? 0 : 1);
            p.x = 240 - d * (164 - 11 * t);
            p.dir = p.tilt = d;
            p.y = 205;
            p.vx = 50;
            p.inv = 0;
            hero(p, 2.4);
            line(240 - d * 80, 65, 240 + d * 80, 191, "#1b1423", 4);
            for (let j = -10; j <= 10; j++)
                ring(240 + d * j * 8, 128 + j * 6.3, 4.4, "#a38c7c", 0.85);
        }
        caption =
            t < 3
                ? "Die Totenwache hat das Morgenlicht im Schloss angekettet."
                : "Glut und Frost müssen die Siegel brechen und die Wächter töten.";
    }
    else if (boss) {
        const e = new Enemy(id, 0, 0, 3);
        e.stage = 3;
        if (fall < 1) {
            c.save();
            c.translate(288, 199);
            c.rotate(fall * 1.22);
            c.scale(1.48, 1.48 - fall);
            c.globalAlpha = 1 - fall;
            monster(e, g);
            c.restore();
        }
        const p = new Rider(0);
        p.x = 115 + cut * 116;
        p.inv = 0;
        p.y = 201;
        p.swing = 0.26 * (1 - cut);
        p.windup = t < 0.8 ? t * 0.116 : 0;
        hero(p, 2.6);
        if (cut > 0 && fall < 0.45) {
            glow(278, 148, 104, "#ff374fcc");
            line(187, 188, 187 + 170 * cut, 188 - 118 * cut, "#fff1c1", 3);
        }
        for (let j = 0; j < 65; j++)
            if (fall > 0) {
                const x = 280 + fall * 130 * sin(j * 91), y = 141 + fall * 105 * cos(j * 57) - 42 * fall;
                polygon(j % 3 ? hue : gold, x, y, x + 2, y - 3, x + 5, y + 2);
            }
        caption = realm[6] + (cut < 1 ? " · Der letzte Hieb" : " · gefallen");
    }
    else {
        const p = new Rider(0, id < 13 ? id : 0);
        p.x = 224;
        p.y = 206;
        p.inv = 0;
        p.switchTime = Math.max(0, 0.35 - t * 0.42);
        glow(240, 126, 108, gold + "c0");
        for (let j = 0; j < 18; j++) {
            const a = (j * PI) / 9 + t * 0.48;
            line(240, 127, 240 + 84 * cos(a), 127 + 84 * sin(a), "#ffd48882", 0.7);
        }
        hero(p, 3.8);
        if (id === 13)
            for (let j = 1; j <= 4; j++) {
                c.save();
                c.globalAlpha = 0.16;
                p.x -= 16;
                hero(p, 3.8);
                c.restore();
            }
        if (id === 14) {
            c.fillStyle = red;
            c.font = "36px Georgia";
            c.fillText("♥", 277, 117);
        }
        caption =
            id === 14
                ? "Herz des Schlosses · ein Leben mehr"
                : id === 13
                    ? "Doppelspurt · zweimal in eine Richtung"
                    : weapons[id] + " · " + specials[id];
    }
    c.restore();
    box(0, 0, 480, 29, "#02040a");
    box(0, 221, 480, 49, "#02040a");
    label(caption, 240, 240);
    c.fillStyle = "#b8b5aa";
    c.font = "6px system-ui";
    c.textAlign = "center";
    c.fillText("Eingabe · überspringen", 240, 259);
}
