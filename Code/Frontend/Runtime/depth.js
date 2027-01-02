"use strict";
// Licht aus der Tiefe: frei fallende Strähnen beschleunigen bis zum Sprühnebel.
function cascade(x, y, width, t) {
    c.save();
    c.translate(x, y);
    const h = 192 - y;
    glow(0, h, width * 2.4, "#aaffff88");
    for (let j = -23; j <= 23; j++) {
        const a = (width * j) / 46, b = 3 * sin(j * 13), drift = sin(j * 12.7) * 3;
        const u = (t * (0.68 + 0.12 * sin(j)) + j * 0.381 + 13) % 1;
        line(a, b, a + drift, h, "#90dfff31", width / 33);
        line(a + drift * u * u, b + h * u * u, a + drift * u, h * Math.min(1, u * u + 0.03 + 0.15 * u), "#cdfaff8a", 0.6);
        const dx = a + 8 * cos(j) * u;
        disc(dx, h - 18 * u * (1 - u) * (1 + sin(j)), 0.36 + u * 0.44, "#e1ffffbc");
        if (!(j % 4))
            glow(dx, h - 2, 12, "#cefafa6a");
    }
    for (let i = 0; i < 4; i++) {
        const f = (t * 0.54 + i * 0.25) % 1;
        c.save();
        c.translate(0, h + 1);
        c.scale(1, 0.073);
        ring(0, 0, (0.6 + f) * width, "#abfaff77", 1.8);
        c.restore();
    }
    c.restore();
}
function ruins(l, offset) {
    const [, night, air, rock, rim] = realms[l];
    const crypt = l === 13, keep = l === 12;
    const stride = keep ? 118 : 97;
    const d = offset * 0.31;
    for (let i = floor(d / stride) - 1; i < (d + 550) / stride; i++) {
        c.save();
        c.translate(i * stride - d, 0);
        const top = 60 + 27 * cos(i * 21.3);
        if (l === 11) {
            for (let j = 0; j < 7; j++) {
                const x = j * 14, tip = top + 22 * cos(i + j * 8);
                polygon(night, x - 16, 0, x + 14, 0, x + 4, tip * 0.62, x, tip, x - 7, tip * 0.5);
                polygon(rock, x + 9, 0, x + 14, 0, x + 4, tip * 0.62, x, tip);
                line(x, tip, x + 3, tip * 0.65, rim + "77", 0.6);
                disc(x, tip + ((time * 41 + j * 33) % 97), 0.62, rim);
            }
            if (i % 2 === 0)
                cascade(44, top + 9, 47, time);
            for (let j = 0; j < 5; j++) {
                const x = j * 6, b = 148 + 29 * sin(i + j * 7.3);
                polygon(rock, x - 20, 228, x, b, x + 16, 209);
                polygon(night, x - 20, 228, x, b, x + 4, 218);
                line(x, b, x + 7, b + 26, rim + "8a", 0.5);
            }
        }
        else {
            const y = crypt ? 0 : top;
            if (crypt) {
                c.fillStyle = night;
                c.beginPath();
                c.moveTo(0, 0);
                c.lineTo(stride, 0);
                c.lineTo(stride, 146);
                c.quadraticCurveTo(stride, 56, stride / 2, 36);
                c.quadraticCurveTo(0, 56, 0, 146);
                c.fill();
                for (const z of [0, 4, 8]) {
                    c.beginPath();
                    c.moveTo(0, 146 - z);
                    c.quadraticCurveTo(0, 56 - z, stride / 2, 36 - z);
                    c.quadraticCurveTo(stride, 56 - z, stride, 146 - z);
                    c.strokeStyle = air + "75";
                    c.lineWidth = 0.9;
                    c.stroke();
                }
                line(47, 30, 47, 83, night, 1.3);
                ring(47, 86, 4, rim);
                glow(47, 86, 26, rim + "84");
                for (let j = 0; j < 5; j++) {
                    const b = 106 + j * 17;
                    box(16, b, 64, 16, rock + "cd");
                    for (const x of [22, 43, 64]) {
                        box(x, b + 3, 15, 12, night);
                        disc(x + 7, b + 9, 4, "#a6a891");
                        for (const k of [5, 9])
                            disc(x + k, b + 9, 1.35, night);
                        line(x + 6, b + 12, x + 9, b + 12, night, 0.66);
                    }
                }
            }
            else {
                box(-6, top + 57, 119, 150, rock);
                for (let x = 0; x < 115; x += 9)
                    box(x, top + 54 + sin(i + x) * 4, 6, 9, rock);
                for (let j = -2; j < 3; j++)
                    box(j * 10, y - 7 + sin(j + i) * 5, 6, 16, night);
                const sway = sin(time * 2 + i) * 4;
                polygon("#792a33", 17, y + 14, 57, y + 19 + sway, 46, y + 24, 63, y + 38 + sway, 18, y + 28);
            }
            const stone = c.createLinearGradient(-19, 0, 19, 0);
            [night, rock, air, rock, night].forEach((col, j) => stone.addColorStop(j * 0.25, col));
            box(-19, y, 38, 235 - y, stone);
            for (let b = y; b < 220; b += 8)
                line(-19, b, 19, b, night + "88", 0.8);
            for (let b = y + 14; b < 206; b += 28) {
                box(-8, b, 6, 16, night);
                box(-7, b + 5, 2, 10, rim);
                glow(-6, b + 9, 16, rim + "87");
            }
        }
        c.restore();
    }
}
// Nahfeld schneller als die Kamera, mit weichem Streulicht im Gegenlicht.
function foreground(l, offset) {
    for (let i = 0; i < 33; i++) {
        const x = ((((i * 197 - offset * 1.35) % 536) + 536) % 536) - 28;
        const h = 12 + 26 * (0.5 + 0.5 * cos(i * 19));
        polygon("#010510df", x - 24, 271, x, 270 - h, x + 15, 271);
        for (let j = -2; j < 3; j++) {
            const a = x + j * 8 + sin(time + i) * 4;
            polygon("#010410bd", x + j * 2, 271, x + j * 3, 263 - h * 0.56, a, 268 - h - 7 * cos(j + i), x + j * 2 + 4, 269);
        }
        if (!(i % 5))
            glow(x, 270 - h, 7, realms[l][4] + "53");
    }
}
const bloomBuffer = document.createElement("canvas");
bloomBuffer.width = 320;
bloomBuffer.height = 180;
function bloom() {
    const low = bloomBuffer.getContext("2d");
    low.filter = "brightness(84%) contrast(230%) blur(3px)";
    low.drawImage(canvas, 0, 0, 320, 180);
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.14;
    c.drawImage(bloomBuffer, 0, 0, 480, 270);
    c.restore();
}
function terrace(x, y, w, light, stone, r) {
    for (let a = x; a < x + w;) {
        const b = Math.min(a + 11 + r() * 20, x + w), lift = r() * 1.7;
        const u = a + (x + w / 2 - a) * 0.06, v = b + (x + w / 2 - b) * 0.06;
        polygon(wash(y - 5, y + 4, stone, light + "95", stone), u, y - 5, v, y - 5, b, y + 2, a, y + 2);
        polygon(wash(y + 2, y + 12, stone, "#030915ce"), a, y + 2, b, y + 2, b - 2, y + 7 + lift, a + 1, y + 9);
        line(a, y + 2, b - 2, y + 2, light + "cd", 0.64);
        line(a, y + 2, u, y - 5, "#020917b6", 0.72);
        for (let j = 0; j < 10; j++) {
            const dx = a + r() * (b - a), dy = y + r() * 7 - 5;
            line(dx, dy, dx + r() * 2, dy, j % 2 ? "#ffffff66" : "#0409157a", 0.4);
        }
        a = b;
    }
}
function beetle(x, y, w, light, t) {
    c.save();
    const a = t * 1.3 + x;
    c.translate(x + w * (0.5 + 0.39 * sin(a)), y + 0.8);
    c.scale(cos(a) < 0 ? -1 : 1, 1);
    for (let j = -1; j < 2; j++)
        line(j, -1, j + sin(t * 19 + j), 0.7, "#100d10", 0.46);
    disc(1.6, -1, 0.91, "#050611");
    disc(0, -1.3, 1.56, "#091117");
    line(-1, -1.8, 0.5, -2.5, light, 0.66);
    line(2, -1, 3, -2.6, "#160923", 0.34);
    c.restore();
}
// Kontakt- und Schlagschatten bleiben auf dem ersten Stein unter der Figur.
function groundLight(x, y, r, hue) {
    const k = floor(x / sector);
    const tile = paths[k]
        ?.filter((f) => f.y >= y - 1 && x >= k * sector + f.x && x <= k * sector + f.x + f.w)
        .sort((a, b) => a.y - b.y)[0];
    if (!tile)
        return;
    c.save();
    c.beginPath();
    c.rect(k * sector + tile.x, tile.y - 5, tile.w, 15);
    c.clip();
    c.translate(x, tile.y);
    c.scale(1, 0.24);
    c.globalAlpha = clamp(1 - (tile.y - y) / 115, 0.12, 1);
    glow(0, -5, r * 2, hue + "af");
    glow(-r * 0.36, 0, r * 1.35, "#000107ef");
    glow(0, 0, r * 0.68, "#020006ff");
    c.restore();
}
