"use strict";
const charcoal = "#090e18";
function beast(winter, crowned, t, light, tone) {
    const fur = wash(-16, 0, winter ? "#d6e8ed" : "#89958a", tone, charcoal);
    // Zwei gegeneinander versetzte Beinpaare, dabei bleiben die Pfoten am Boden.
    for (const far of [-1, 1])
        for (const d of [-1, 1]) {
            const dx = far * d * sin(t) * 2.6;
            const x = d * 5 + dx;
            const y = Math.min(0, far * d * cos(t) * 2.2);
            const knee = d * 4 + dx * 0.34 + 1;
            line(d * 5, -8, knee, -5 + y, charcoal, 3.2);
            line(knee, -5 + y, x, y - 1, charcoal, 1.65);
            line(x - 0.6, y - 0.7, x + 1.8, y - 0.7, charcoal, 1.4);
            if (far > 0)
                line(knee + 0.6, -5 + y, x + 0.6, y - 1, tone, 0.65);
        }
    c.translate(0, 0.48 * sin(t * 2));
    const tail = sin(t * 0.68) * 2.4;
    c.fillStyle = fur;
    c.beginPath();
    c.moveTo(-4, -11);
    c.bezierCurveTo(-9, -11, -11, -3, -18, -6 + tail);
    c.quadraticCurveTo(-14, -1 + tail, -7, -6);
    c.quadraticCurveTo(0, -3, 7, -6);
    c.lineTo(9, -15);
    c.quadraticCurveTo(3, -12, -4, -11);
    c.fill();
    for (let i = 0; i < 10; i++) {
        const x = -6 + i * 1.3, y = -11 - i * 0.24;
        polygon(i % 2 ? tone : fur, x, y, x - 2, y - 1.4, x + 2.8, y, x + 2, y + 3);
    }
    if (crowned) {
        for (const d of [-1, 1]) {
            const a = 5 + d * 4;
            line(6, -14, a, -20, "#a08a6c", 1.6);
            line(a, -20, a + d * 4, -26, light, 1);
            for (let j = 0; j < 3; j++) {
                const x = a + d * j * 1.3;
                polygon(light, x - 0.4, -19 - j * 2, x - 1, -24 - j * 2, x + 0.6, -20 - j * 2);
            }
        }
    }
    polygon(charcoal, 1, -10, 4, -15, 2, -20, 7, -16, 10, -18, 11, -13, 15, -11, 13, -8, 8, -9, 6, -5);
    polygon(fur, 1, -12, 4, -14, 3, -19, 7, -15, 10, -15, 10, -12, 14, -11, 13, -10, 6, -12, 5, -8);
    line(9, -10, 13, -9, "#eacc9c", 0.5);
    glow(9, -13, 4, "#ff631ec3");
    line(7.7, -13.6, 10, -13, "#ffdd6b", 0.84);
}
function wings(l, t, light, tone) {
    const feathered = l === 7;
    for (const d of [-1, 1]) {
        c.save();
        c.scale(d, 1);
        c.translate(3, -12);
        c.rotate(sin(t) * 0.54);
        const skin = wash(-12, 7, light, tone, charcoal);
        polygon(skin, 0, 1, 7, -10, 19, -6, 15, -4, 9, 2, 4, 6);
        for (let i = 0; i < 8; i++) {
            const x = 20 - i * 1.94, y = i * 1.61 - 5 + 2 * cos(t);
            if (feathered) {
                polygon(skin, 5, -7, 9, -7, x + 2, y - 0.9, x, y, x - 2, y - 0.2);
                line(7, -7, x, y, "#060a169f", 0.54);
            }
            else {
                polygon(i % 2 ? tone : skin, 7, -9, x + 1, y - 1.4, x, y + 1, x - 1, y);
                line(7, -9, x, y + 1, charcoal, 0.64);
            }
        }
        line(0, 0, 7, -10, light, 0.87);
        line(7, -10, 19, -6, light, 0.43);
        c.restore();
        for (let j = 0; j < 3; j++)
            polygon(charcoal, d * 4, -6, d * (4 + j), 0, d * (5 + j), -2, d * 5, -7);
    }
}
function shell(l, t, light, tone) {
    const amber = l === 4;
    const molten = wash(-20, -1, light, tone, charcoal, tone);
    if (amber) {
        // Gegliederter Stachelschwanz hinter dem Panzer.
        for (let i = 0; i < 15; i++) {
            const angle = 0.4 + i * 0.22;
            const x = -9 * sin(angle) + i * 0.19 * cos(t);
            const y = -14 + 9 * cos(angle);
            disc(x, y, 2, charcoal);
            disc(x, y - 0.5, 1.52, molten);
            if (i === 14)
                polygon(light, x, y - 1.4, x + 4, y, x + 4, y + 5, x + 2, y + 2, x, y + 1);
        }
    }
    for (const d of [-1, 1]) {
        c.save();
        c.scale(d, 1);
        if (amber) {
            for (let i = 0; i < 3; i++) {
                const x = 7 + i * 2 + sin(t + i * 3) * 0.91;
                polygon(molten, 3, -7, x, -10 + i, x + 3, 0, x - 1, -6, 4, -3);
            }
            c.translate(11, -8 + sin(t) * 1.3);
            polygon(molten, -4, 0, -4, -5, -2, -9, -2, -4, 1, -5, 4, -10, 4, -4, 2, 0);
        }
        else {
            const y = sin(t + d) * 1.8;
            line(4, -12, 9, -9 + y, charcoal, 4);
            box(7, -14 + y, 5, 11, charcoal);
            for (let i = 0; i < 4; i++)
                box(7, -14 + i * 2.8 + y, 5, 2.1, molten);
            disc(9.5, -12 + y, 1, gold);
            box(1, -5, 5, 5, charcoal);
            line(1, -2, 6, -2, light, 0.7);
        }
        c.restore();
    }
}
function creature(e, l, big, direction) {
    const [, , , tone, rim] = realms[l];
    const light = (e.flash ?? 0) > 0 ? "#ffffff" : rim;
    const t = time * (big ? 3.2 : 5.6) + e.phase;
    c.save();
    c.translate(e.x, e.y);
    if (big)
        c.scale(2, 2);
    c.save();
    c.scale(1, 0.2);
    glow(0, 0, 13, "#010716be");
    c.restore();
    glow(0, -11, 20, light + "51");
    if (l === 0 || l === 6) {
        c.scale(direction, 1);
        beast(l === 6, big, t, light, tone);
    }
    else if (l === 3 || l === 9) {
        for (let i = 0; i < 8; i++) {
            const a = (i * PI) / 4 + t * 0.2;
            c.save();
            c.translate(10 * cos(a), -11 + 10 * sin(a));
            c.rotate(a);
            polygon(wash(-3, 3, light, tone, charcoal), -2, 0, 1, -3, l === 9 ? 7 : 3, 0, 1, 3);
            line(-1, 0, 2, 0, light, 0.58);
            c.restore();
        }
        disc(0, -11, 9, wash(-20, -2, light, tone, charcoal, tone));
        ring(0, -11, 6.4, light, 0.56);
        disc(0, -11, 5.8, charcoal);
        glow(sin(t) * 2, -11, 6, "#ff4771f0");
        disc(sin(t) * 2, -11, 1.7, "#fffccb");
    }
    else if (l === 5) {
        for (let i = -4; i <= 4; i++) {
            const x = i * 1.7;
            c.beginPath();
            c.moveTo(x, -10);
            c.bezierCurveTo(x + sin(t) * 5, -6, x - cos(t + i) * 6, -2, x + sin(t + i) * 4, 3 - abs(i));
            c.strokeStyle = wash(-10, 4, light, tone, light + "4a");
            c.lineWidth = i % 2 ? 0.6 : 1.6;
            c.stroke();
        }
        const bell = 10 + sin(t) * 1.1;
        c.fillStyle = wash(-21, -8, light, tone, charcoal, light);
        c.beginPath();
        c.moveTo(-bell, -8);
        c.bezierCurveTo(-bell, -24, bell, -24, bell, -8);
        c.quadraticCurveTo(0, -10, -bell, -8);
        c.fill();
        glow(0, -13, 6, "#ff6298e1");
        disc(0, -13, 1.4, "#ffdfbb");
    }
    else {
        if (l === 1 || l === 7 || l === 8)
            wings(l, t, light, tone);
        if (l === 2 || l === 4)
            shell(l, t, light, tone);
        const plate = wash(-19, -3, light, tone, charcoal, tone);
        if (l >= 10) {
            for (let i = -3; i <= 3; i++)
                polygon(plate, i, -16, i + 3, -14, i * 3 + sin(t + i), 1 - abs(i), i * 3 - 3, -4);
            line(10, -22, 10, 0, gold, 1);
            ring(10, -21, 3.3, gold, 0.78);
            glow(10, -21, 6, light + "99");
            if (l === 11)
                ring(0, -14, 12, gold, 0.68);
        }
        for (const d of [-1, 1]) {
            polygon(plate, 0, -17, d * 9, -20, d * 6, -12, d * 7, -8, 0, -3);
            for (let i = 0; i < 3; i++) {
                const y = -10 + i * 2;
                polygon(plate, 0, y, d * 7, y - 1, d * (8 - i), y + 3, 0, y + 4);
                line(0, y + 2, d * 6, y, light + "9c", 0.44);
            }
        }
        polygon(charcoal, -7, -14, 0, -17, 7, -14, 5, -9, 0, -6, -5, -9);
        glow(0, -12, 7, "#ff481585");
        for (const d of [-1, 1]) {
            polygon(plate, 0, -11, 0, -18, d * 7, -15);
            line(1.2 * d, -11.5, 4.7 * d, -12.8, "#ff6935", 1.47);
            disc(2.5 * d, -12, 0.48, "#fffed4");
        }
        if (l === 7)
            polygon(gold, -1.6, -11, 0, -12, 1.6, -11, 0, -6);
        if (big) {
            polygon(wash(-24, -16, light, "#b78646", gold), -7, -22, -3, -18, 0, -25, 3, -18, 7, -22, 5, -16, 0, -15, -5, -16);
            disc(0, -18, 1, tone);
        }
    }
    c.restore();
}
