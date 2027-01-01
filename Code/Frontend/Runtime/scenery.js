"use strict";
// Weltkoordinaten bleiben bei 480 × 270. Statische Ebenen werden nur beim Biomwechsel gemalt.
const canvas = document.querySelector("#world");
const ctx = canvas.getContext("2d");
const resolution = canvas.width / 480;
ctx.scale(resolution, resolution);
let c = ctx, time = 0;
function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
}
function disc(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * PI);
    c.fill();
}
function ring(x, y, r, color, w = 0.4) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * PI);
    c.stroke();
}
function glow(x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    box(x - r, y - r, 2 * r, 2 * r, g);
}
function line(x, y, a, b, col, w = 1) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
}
function polygon(color, ...points) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2)
        c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fill();
}
function wash(top, bottom, ...colors) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
}
function rng(seed) {
    return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function surface() {
    const layer = document.createElement("canvas");
    layer.width = canvas.width;
    layer.height = canvas.height;
    const brush = layer.getContext("2d");
    brush.scale(resolution, resolution);
    return brush;
}
const backdrop = surface();
let view = "";
// Die Bergflanken folgen demselben Grat. Senkrechte Furchen bekommen
// je nach Richtung zum Himmelslicht eine helle und eine dunkle Seite.
function massif(x, y, lightX, l, seed) {
    const [, sky, haze, rock, light] = realms[l];
    const dune = l === 4;
    const lava = l === 8;
    const rough = dune ? 2 : 18;
    const row = (seed * 43 + l * 19) % 512;
    const shade = wash(y, 180, rock, sky, rock);
    const rim = wash(y, 178, light + "a4", haze + "35", haze + "00");
    // Geschlossene Grundform hinter den beleuchteten Flanken, damit selbst bei
    // großen Reliefunterschieden kein Himmel durch die Felsspalten scheint.
    c.beginPath();
    c.moveTo(x - 102.4, 202);
    for (let i = 0; i < 512; i++) {
        const dx = (i - 256) * 0.4;
        const h = strata[row * 512 + i] - strata[row * 512 + 256];
        c.lineTo(x + dx, y + abs(dx) * (dune ? 0.48 : 0.85) + h * rough);
    }
    c.lineTo(x + 102.4, 202);
    c.fillStyle = shade;
    c.fill();
    let last = 0;
    for (let i = 0; i < 512; i++) {
        const dx = (i - 256) * 0.4;
        const h = strata[row * 512 + i];
        const top = y +
            abs(dx) * (dune ? 0.48 : 0.85) +
            (h - strata[row * 512 + 256]) * rough;
        const exposed = (top - last) * (lightX < x ? -1 : 1);
        last = top;
        const drift = dx * 0.31 + h * rough;
        if (top >= 186)
            continue;
        const sunward = (x - lightX) * dx < 0;
        if (sunward || exposed > 0.32) {
            c.save();
            c.globalAlpha = sunward ? 0.68 : 0.24;
            polygon(rim, x + dx, top, x + dx + 0.7, top, x + dx + drift + 1, 186, x + dx + drift, 186);
            c.restore();
        }
        if (!dune && top < y + 32 + 23 * h) {
            const length = (sunward ? 16 : 5) * (0.76 + h);
            polygon(lava ? "#ff842aaa" : "#f6f7e9ae", x + dx, top, x + dx + 0.65, top, x + dx + drift * 0.09, top + length);
        }
    }
    if (lava)
        glow(x, y, 35, "#ff7826c2");
}
function horizon(l, step, title, mx, my, forest) {
    const [, sky, haze, rock, light] = realms[l];
    const r = rng(332 + l * 163 + step * 17);
    box(0, 0, 480, 270, wash(0, 232, "#020617", sky, rock, haze, sky));
    glow(mx, my, 146, haze + "be");
    glow(253, 147, 149, haze + "9a");
    for (let i = 0; i < (l === 3 ? 430 : 145); i++) {
        const x = r() * 480, y = r() * 170;
        disc(x, y, r() ** 3 * 0.36 + 0.08, "#dcfaff88");
        if (i % 26 === 0) {
            glow(x, y, 4, "#cefffe77");
            line(x - 1, y, x + 1, y, "#ffffffaa", 0.32);
            line(x, y - 2, x, y + 2, "#ffffffaa", 0.32);
        }
    }
    // Ein matter Hof und beleuchteter Wolkendunst um den Mond.
    const radius = title ? 27 : 16 + r() * 9;
    glow(mx, my, 83, light + "95");
    glow(mx, my, radius * 1.42, "#fffbeeea");
    disc(mx, my, radius, wash(my - radius, my + radius, "#fffcec", "#fff7d9", light));
    c.save();
    c.clip();
    c.drawImage(vapor, mx - radius, my - radius, radius * 2, radius * 2);
    for (let i = 0; i < 90; i++)
        disc(mx + (r() - 0.5) * radius * 2, my + (r() - 0.5) * radius * 2, r() ** 3 * 2.8, rock + "1a");
    c.restore();
    if (l === 3 || l === 10)
        disc(mx + 6, my - 5, radius * 0.98, sky);
    glow(mx, my, 1.85 * radius, "#fffbd885");
    c.save();
    c.globalAlpha = l === 1 || l === 7 ? 1 : 0.72;
    const shift = (step * 29 + l * 71) % 200;
    c.drawImage(vapor, -shift, -44, 698, 232);
    c.globalAlpha *= 0.6;
    c.drawImage(vapor, shift - 200, 39, 690, 96);
    c.restore();
    for (let i = 0; i < 26; i++) {
        c.save();
        c.translate(r() * 480, 70 + r() * 99);
        c.scale(1, 0.07 + r() * 0.08);
        glow(0, 0, 20 + r() * 84, "#e1fcff29");
        c.restore();
    }
    // Gestaffelte Zinnen vor dem Horizont.
    function spire(x, y, w) {
        box(x - w / 2, y, w, 190 - y, rock);
        box(x, y, w / 2, 190 - y, sky + "99");
        box(x - w / 2, y, 0.7, 190 - y, light + "6f");
        for (let i = 0; i < 2; i++)
            box(x - w * 0.62, y + i * 4, w * 1.24, 1.6, sky);
        polygon(sky, x - w * 0.68, y, x - w * 0.2, y - w, x, y - w * 2.35, x + w * 0.24, y - w, x + w * 0.68, y);
        polygon(haze + "75", x - w * 0.68, y, x - w * 0.2, y - w, x, y - w * 2.35, x - 0.5, y);
        line(x, y - w * 2, x, y - w * 2.65, light, 0.4);
        disc(x, y - w * 2.65, 0.44, gold);
        glow(x, y - w * 2.65, 4, "#ffc251b0");
        for (let j = 7; j < 178 - y; j += 6)
            for (let k = 2; k < w - 1; k += 3) {
                const a = x - w / 2 + k;
                box(a, y + j, 0.8, 1.8, r() > 0.72 ? "#ffdf9c" : sky);
            }
    }
    for (let layer = 0; layer < 3; layer++) {
        const col = [rock + "63", rock + "bc", sky][layer];
        const base = 146 + layer * 23;
        let shift = 0;
        for (let x = -1; x <= 480; x++) {
            shift = shift * 0.94 + (r() - 0.5) * (l === 4 ? 0.36 : 3);
            const y = base +
                sin(x * 0.037 + l + layer + step) * 8 +
                cos(x * 0.014 + step * 0.5) * 15 +
                shift -
                abs(x - 240) * 0.07;
            box(x, y, 1, 271 - y, col);
            if (layer > 0 && forest && x % 4 === 0) {
                const h = 6 + r() ** 2 * (layer === 1 ? 22 : 36);
                const tip = x + (r() - 0.5) * 3;
                line(x, y + 1, tip, y - h, col, 0.73);
                for (let j = 1; j <= 13; j++) {
                    const spread = h * j * 0.013;
                    const a = tip + ((x - tip) * j) / 13;
                    const b = y - h + (h * j) / 13;
                    polygon(col, a - spread * (0.45 + r()), b + r(), a, b - h * 0.26, a + spread * (0.45 + r()), b + r(), a, b - 1);
                }
            }
        }
        if (layer === 0) {
            c.save();
            const center = title ? 365 : step === 16 ? 240 : mx < 235 ? 354 : 129;
            c.translate(center, 164);
            const z = title ? 0.94 : 0.6 + step * 0.043;
            c.scale(z, z);
            c.translate(0, -164);
            if ([0, 1, 5, 10, 11, 12].includes(l)) {
                // Bogenbrücke, Fenster und Wehrtürme.
                for (let x = -112; x < 140; x += 19) {
                    c.fillStyle = rock;
                    c.beginPath();
                    c.moveTo(x, 149);
                    c.lineTo(x + 19, 149);
                    c.lineTo(x + 19, 183);
                    c.lineTo(x + 16, 183);
                    c.quadraticCurveTo(x + 16, 137, x + 3, 162);
                    c.lineTo(x + 3, 183);
                    c.lineTo(x, 183);
                    c.fill();
                }
                if (l === 10 || l === 11) {
                    ring(0, 109, 48, light + "81", 1.8);
                    ring(0, 109, 51, light + "81");
                }
                for (const [x, y, w] of [
                    [-36, 138, 7],
                    [32, 134, 10],
                    [-22, 116, 12],
                    [13, 103, 10],
                    [0, 97, 15],
                    [-9, 132, 15],
                    [24, 125, 9],
                    [7, 141, 12],
                ])
                    spire(x, y, w);
            }
            else if (l === 2) {
                for (let i = 0; i < 7; i++) {
                    const x = i * 18 - 56, y = 90 + r() * 42;
                    box(x, y, 11, 95, rock);
                    box(x - 2, y, 15, 3, sky);
                    box(x, y + 5, 11, 1, gold);
                    for (let j = 0; j < 8; j++)
                        glow(x + 6 + j * 4, y - j * 5, 12 + j, sky + "65");
                    glow(x + 6, y, 16, "#ffb76691");
                }
            }
            else if (l === 4 || l === 8 || l === 6 || l === 7) {
                for (const j of [-1, 1, 0])
                    massif(j * 63, 76 + abs(j) * 31, mx - center, l, step + j + 2);
            }
            else {
                for (let i = 0; i < 19; i++) {
                    const x = r() * 167 - 83, y = 76 + r() * 68;
                    polygon(rock, x, 184, x - 11, y + 19, x, y, x + 9, y + 19, x + 14, 184);
                    polygon(light + "94", x, 184, x - 11, y + 19, x, y, x - 5, y + 22);
                }
                if (l === 3) {
                    ring(0, 119, 50, light + "ac", 2);
                    disc(0, 119, 16, sky);
                    ring(0, 119, 19, light);
                }
            }
            c.restore();
        }
        glow(235, base + 8, 177, haze + "b3");
        if (layer === 1)
            box(0, 137, 480, 82, wash(137, 219, haze + "00", haze + "83", sky + "00"));
    }
}
// Zwei unabhängige Atlanten mit prozeduralem Ersatzbild.
const panorama = document.createElement("img");
let painted = false;
panorama.onload = () => {
    if (panorama.naturalWidth !== 3072 || panorama.naturalHeight !== 1728)
        return;
    painted = true;
    view = "";
};
panorama.src = "../../Assets/Doppelklinge/Nebelreiche.webp";
const deepPanorama = document.createElement("img");
let deepPainted = false;
deepPanorama.onload = () => {
    if (deepPanorama.naturalWidth === 3072 &&
        deepPanorama.naturalHeight === 1728) {
        deepPainted = true;
        view = "";
    }
};
deepPanorama.src = "../../Assets/Doppelklinge/Tiefenreiche.webp";
const ringAtlas = document.createElement("img");
let ringPainted = false;
ringAtlas.onload = () => {
    if (ringAtlas.naturalWidth === 4096 && ringAtlas.naturalHeight === 1152) {
        ringPainted = true;
        view = "";
    }
};
ringAtlas.src = "../../Assets/Splitterreiche/Ferne.webp";
function landscape(l, title = false) {
    const step = title ? 0 : 8;
    view = title ? "title" : String(l);
    c = backdrop;
    const [, sky, haze, rock, light] = realms[l];
    const r = rng(1471 + l * 163 + step * 17);
    const forest = [0, 1, 6, 7].includes(l);
    const ink = "#050c1b";
    const mx = title ? 92 : 80 + ((l * 79 + step * 21) % 304);
    const my = title ? 111 : 83 + 17 * sin(step + l);
    if (l >= 14 && ringPainted) {
        const n = (l - 14) % 8;
        c.drawImage(ringAtlas, (n % 4) * 1024 + 4, floor(n / 4) * 576 + 3, 1016, 570, 0, 0, 480, 270);
        box(0, 0, 480, 270, wash(0, 270, sky + (l >= 22 ? "96" : "44"), haze + "22", rock + "86", ink));
    }
    else if (l < 14 && (l >= 10 ? deepPainted : painted)) {
        const index = biomes.indexOf(l) % 4;
        c.drawImage(l >= 10 ? deepPanorama : panorama, (index % 2) * 1536 + 8, floor(index / 2) * 864 + 4, 1520, 855, 0, 0, 480, 270);
        box(0, 0, 480, 270, wash(0, 252, sky + "6f", rock + "17", haze + "24", ink + "ef"));
    }
    else {
        horizon(l, step, title, mx, my, forest);
    }
    c.save();
    c.globalAlpha = 0.26;
    c.drawImage(granite, 0, 0, 480, 270);
    c.restore();
    // Schräges Streiflicht an den äußeren Silhouetten.
    for (let j = 0; j < 15; j++) {
        const x = mx - 68 + r() * 185;
        polygon(wash(0, 221, "#f3ffff00", "#eaffff0b", "#eaffff00"), x, 0, x + 1 + r() * 24, 0, x - 63, 235, x - 96, 235);
    }
    for (const side of [0, 1]) {
        c.save();
        c.translate(side * 480, 0);
        if (side)
            c.scale(-1, 1);
        if (forest || l === 5) {
            c.fillStyle = ink;
            c.beginPath();
            c.moveTo(0, 247);
            c.bezierCurveTo(71, 209, -21, 94, 86, -6);
            c.lineTo(0, -6);
            c.fill();
            c.save();
            c.clip();
            c.globalAlpha = 0.3;
            c.drawImage(granite, -18, 0, 114, 378);
            c.restore();
            for (let j = 0; j < 12; j++) {
                c.strokeStyle = j === 0 ? haze + "4a" : rock + "52";
                c.lineWidth = 0.22 + r() * 0.84;
                c.beginPath();
                c.moveTo(-j * 2, 247);
                c.bezierCurveTo(71 - j, 209, -21 - j * 2, 94, 86 - j * 3, -6);
                c.stroke();
            }
            for (let i = 0; i < 15; i++) {
                const x = 27 + r() * 95, y = 4 + r() * 55;
                c.strokeStyle = ink;
                c.lineWidth = 1 + r() * 4;
                c.beginPath();
                c.moveTo(5, 102);
                c.quadraticCurveTo(x * 0.48, y - 15, x, y);
                c.stroke();
                for (let j = 0; j < 36; j++) {
                    const a = x + r() * 27 - 14, b = y - r() * 43;
                    disc(a, b - 3, 1.6 + r() * 4, ink);
                    const d = (r() - 0.5) * 12;
                    polygon(j % 4 ? ink : rock, a - 2, b - 3, a + 1, b - 3, a + d, b + 3, a - 1, b);
                }
                const len = 8 + r() * 48;
                line(x, y - 9, x + 1, y + len, ink, 0.55);
                for (let j = 0; j < len; j += 3) {
                    const d = r() > 0.5 ? 1 : -1;
                    polygon(ink, x, y + j, x + d * r() * 5, y + j + 2, x + 1, y + j + 6);
                }
                if (i % 5 === 0) {
                    glow(x, y + len, 8, light + "80");
                    disc(x, y + len, 0.9, light);
                }
            }
        }
        else {
            for (let j = 0; j < 9; j++) {
                const x = j * 7, y = 145 - r() * 54 + j * 16;
                polygon(ink + "df", x, 269, x, y, x + 5, y - 8, x + 13, y, x + 26, 269);
                polygon(ink + "aa", x, 0, x + 10, 0, x + 2, 100 - j * 10 + r() * 28);
            }
        }
        c.restore();
    }
    if (title) {
        box(0, 0, 480, 115, wash(0, 115, "#03081b9d", "#05072388", "#05072300"));
        box(0, 197, 480, 73, wash(197, 235, "#153248", ink));
        for (let i = 0; i < 510; i++) {
            const x = r() * 480, y = 197 + r() * 36;
            polygon("#060c1f75", x, y, x + 15, y + 1, x + 6, y + 5, x - 7, y + 6);
        }
        for (let x = 0; x < 480; x++) {
            const h = r() * 3;
            box(x, 197 - h, 1, 1 + h, rock);
            box(x, 197 - h, 1, 0.65, light + "ab");
        }
        c.save();
        c.globalAlpha = 0.56;
        c.drawImage(granite, 0, 197, 480, 73);
        c.restore();
        glow(240, 197, 56, "#ec802578");
    }
    const shade = c.createRadialGradient(240, 128, 83, 240, 132, 275);
    shade.addColorStop(0, "#02091300");
    shade.addColorStop(1, "#010711be");
    box(0, 0, 480, 270, shade);
    c = ctx;
}
