"use strict";
const { sin, cos, PI, abs, floor } = Math;
// Fünf Hauptlandungen pro Reich. Der jeweilige Verlauf unterstützt die lokale Physik.
const contours = [
    [212, 184, 158, 183, 211], // Mondforst: Wurzelbogen
    [164, 192, 217, 198, 177], // Regenwacht: lange Ausläufe
    [214, 213, 181, 181, 151], // Eisenwerk: paarweise Förderbänder
    [209, 168, 127, 162, 200], // Fremdmond: hoher Scheitel
    [202, 183, 206, 182, 199], // Glaswüste: kurze Dünen
    [141, 175, 209, 171, 139], // Tiefenstadt: Becken
    [144, 161, 185, 208, 210], // Eisgrat: Abfahrt
    [200, 163, 197, 158, 189], // Donnerkliff: Windkämme
    [218, 187, 154, 192, 157], // Feuerschlund: Aufwinde
    [213, 170, 130, 172, 137], // Prismagrotte: Sprungfedern
    [176, 207, 168, 207, 171], // Nachtchor: Kirchenschiff
    [217, 193, 169, 152, 132], // Sonnenhof: Aufstieg
    [216, 177, 135, 105, 82],
];
// Höhenakzente und sichere Umwege in der Reihenfolge zwischen den Feuern.
const passages = [
    [0, 0, 0, 0, 0],
    [1, 8, 14, 2, -4],
    [4, 0, 11, -7, 4],
    [-8, 6, 6, -6, -8],
    [0, -14, 5, 11, 0],
    [8, 4, 0, -12, -8],
    [-9, 7, 14, 7, -9],
    [3, 15, -9, 4, 13],
    [0, 2, 11, 2, 0],
    [-4, -12, 4, 14, 6],
    [7, 0, -12, 7, -6],
    [0, 14, 18, 4, -12],
    [-8, -16, -4, 12, 4],
    [3, -6, 9, 0, -8],
    [-4, 11, -13, 15, -4],
];
function route(realm, index, seal, high) {
    const flat = index >= 15;
    const platforms = [];
    for (let i = 0; i < 5; i++) {
        const last = platforms[i - 1]?.y;
        const shift = passages[index]?.[i] ?? 0;
        const y = Math.min(220, Math.max(119, contours[realm][i] + shift));
        const spread = [1, 4, 6, 7].includes(realm) ? 6 : 0;
        const offset = flat || seal || !i || i === 4 || realm === 2 || realm === 8
            ? 0
            : Math.round(shift * 0.4);
        platforms.push({
            x: i * 98 + offset,
            y: flat ? 216 : i === 0 ? y : Math.min(last + 40, Math.max(last - 40, y)),
            w: flat ? 98 : i === 4 ? 88 : 78 + spread - Math.max(0, offset),
        });
    }
    if (high) {
        const center = platforms[2];
        center.y = Math.max(166, center.y);
        platforms[1].y = Math.max(center.y - 40, platforms[1].y);
        platforms[3].y = center.y - 78;
        platforms[3].ledge = true;
        platforms[4].y = center.y;
    }
    if (!flat && !seal && realm !== 12 && [4, 7, 10, 11, 14].includes(index)) {
        const side = 1 + ((index + realm) % 3);
        // Erst einzelne Ausweichtritte, dann ein Höhenweg und erhöhte Wachposten.
        const spans = index === 7 ? [1, 2] : index === 14 ? [2, 3] : [side];
        for (const i of spans) {
            const base = platforms[i];
            const occupied = index >= 10;
            platforms.push({
                x: base.x + (occupied ? 2 : 12),
                y: base.y - (occupied ? 38 : 43),
                w: occupied ? 70 : 51,
                ledge: true,
                post: occupied ? i : undefined,
            });
        }
    }
    return platforms;
}
