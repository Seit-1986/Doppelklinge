"use strict";
// Dunst einmal weich ausblenden; die Kacheln ziehen vor der Ferne, hinter den Figuren.
function mistLayer() {
    const fog = document.createElement("canvas");
    fog.width = 512;
    fog.height = 112;
    const brush = fog.getContext("2d");
    brush.drawImage(vapor, 0, 0, 512, 112);
    const mask = brush.createLinearGradient(0, 0, 0, 112);
    mask.addColorStop(0, "#ffffff00");
    mask.addColorStop(0.52, "#fff");
    mask.addColorStop(1, "#ffffff00");
    brush.globalCompositeOperation = "destination-in";
    brush.fillStyle = mask;
    brush.fillRect(0, 0, 512, 112);
    return fog;
}
const mist = mistLayer();
function weather(l, t) {
    const rain = l === 1 || l === 7;
    const snow = l === 6;
    const ash = l === 12 || l === 8 || l === 2;
    const wind = l === 7 ? 78 : rain ? 43 : l === 0 ? 21 : 7;
    const light = realms[l][4];
    c.save();
    c.globalAlpha = rain ? 0.9 : 0.55;
    for (let i = 0; i < 2; i++) {
        const offset = (t * wind * (0.25 + 0.11 * i) + 171 * i) % 512;
        for (const x of [offset - 512, offset])
            c.drawImage(mist, x, 111 + i * 31, 512, 66 - 13 * i);
    }
    c.restore();
    for (let j = 0; j < (rain ? 162 : 74); j++) {
        const depth = 0.48 + 0.48 * sin(j * 7.3);
        const speed = 0.55 + depth;
        const x = ((j * 73 + t * wind * speed + sin(t + j) * 5 + 500) % 500) - 10;
        const drift = rain ? 175 : snow ? 23 : ash ? -24 : -4;
        const y = ((((j * 37 + t * drift * speed) % 288) + 288) % 288) - 8;
        if (l === 0 && j % 3 === 0) {
            const dx = x + 12 * sin(t * 1.6);
            glow(dx, y, 5, "#74ffd164");
            polygon(light, dx - 2, y, dx, y - 1, dx + 2, y + sin(t * 3 + j) * 2, dx, y + 0.6);
        }
        else if (l === 3 && j % 4 === 0) {
            glow(x, y, 7, "#ffa7ff60");
            line(x, y, x + 1, y + 5, light, 0.5);
        }
        else if (rain) {
            line(x, y, x + wind * 0.053 * speed, y + 9 * speed, "#c2ebff68", 0.19 + depth * 0.35);
        }
        else if (snow) {
            disc(x, y, 0.26 + depth * 0.72, "#effaffbe");
        }
        else if (l === 5) {
            ring(x, y, 0.4 + depth, "#aaffff5a", 0.24);
            disc(x - depth * 0.5, y - depth * 0.5, 0.23, "#d7ffffad");
        }
        else if (ash || j % 3 === 0) {
            const spark = ash ? "#ff8b2f" : light;
            glow(x, y, 3.8 * speed, spark + "4a");
            line(x, y, x + 0.3, y - (ash ? 1.6 : 0.53) * speed, ash ? gold : "#ffffd3", speed * 0.62);
        }
        else {
            disc(x, y, 0.17 + depth * 0.36, "#ffffec82");
        }
    }
    if (l === 7 && sin(t * 2) > 0.993)
        box(0, 0, 480, 270, "#ffffff48");
}
function fire(x, y, s = 1) {
    const t = time * 5.4;
    const flicker = sin(t * 1.8) + 0.57 * cos(t * 3.1);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    glow(0, -6, 48 + 3 * flicker, "#ff7827af");
    c.save();
    c.scale(1, 0.19);
    glow(0, 1, 34, "#ffab3bac");
    c.restore();
    for (const d of [-1, 1]) {
        line(-7 * d, 0, 5 * d, -3, "#20141b", 2.8);
        line(-7 * d, -1, 5 * d, -4, "#a64b28", 0.7);
        disc(-7 * d, 0, 1.4, "#643228");
        disc(-7 * d, 0, 0.9, "#281e24");
    }
    c.globalCompositeOperation = "lighter";
    for (let i = -4; i <= 4; i++) {
        const a = i * 0.97;
        const h = (16 - abs(i) * 2.1) * (1 + sin(t * 1.4 + i * 9) * 0.24);
        const sway = sin(t + i * 2) * 2.7 + cos(1.7 * t);
        c.fillStyle = wash(-h, 0, "#ff5b1200", "#ed390764", "#ffbc338e", "#fffcb5b0");
        c.beginPath();
        c.moveTo(a - 2.1, -2);
        c.bezierCurveTo(a - 2.5, -h * 0.43, a + sway, -h * 0.48, a + sway * 0.82, -h);
        c.bezierCurveTo(a + sway * 0.5, -h * 0.56, a + 3.5, -h * 0.42, a + 1.5, -1.6);
        c.fill();
    }
    glow(0, -4, 9 + flicker, "#ff6f1bc2");
    for (let i = 0; i < 19; i++) {
        const u = (time * (0.46 + 0.23 * sin(i)) + i * 0.37) % 1;
        const a = 4 * sin(i * 3) + u * (sin(i + u * 7) * 5 + 4);
        const b = -u * (26 + 9 * sin(i)) - 2;
        line(a, b, a + 0.27, b - 1.2, gold, (1 - u) * 0.78);
    }
    c.restore();
}
function lightning(x, r, life) {
    const strike = life < 0.24;
    // Der Warnkorridor deckt genau die spätere Trefferzone ab.
    const beam = c.createLinearGradient(x - r, 0, x + r, 0);
    beam.addColorStop(0, "#ffcb580d");
    beam.addColorStop(0.5, strike ? "#fffccda9" : "#ffb4384d");
    beam.addColorStop(1, "#ffcb580d");
    box(x - r, 0, 2 * r, 270, beam);
    for (const d of [-1, 1])
        line(x + r * d, 0, x + r * d, 270, "#ffdf7188", 0.51);
    if (!strike)
        return;
    const jitter = rng(floor(time * 24) + floor(x));
    let a = x;
    for (let y = 0; y < 270; y += 9) {
        const b = x + (jitter() - 0.5) * 1.6 * r;
        line(a, y, b, y + 9, "#ffe16c7a", 5);
        line(a, y, b, y + 9, "#fffef3", 1.6);
        if (jitter() < 0.23) {
            const d = b < x ? -1 : 1;
            line(b, y + 9, b + 6 * d, y + 14, "#fff4afdf", 0.67);
            line(b + 6 * d, y + 14, b + 7 * d, y + 20, "#fff4afdf", 0.41);
        }
        a = b;
    }
}
