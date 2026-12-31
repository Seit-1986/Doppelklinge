"use strict";
const { sin, cos, PI, abs, floor } = Math;
const red = "#ff644d", blue = "#51daff", gold = "#ffd77d";
const biomes = [0, 1, 8, 3, 10];
const realms = [];
realms[0] = [
    "Mondforst",
    "#061627",
    "#458a91",
    "#18384b",
    "#96ffe0",
    "Blütenwind",
    "Geweihkönig",
];
realms[1] = [
    "Regenwacht",
    "#0c1832",
    "#749dd5",
    "#263958",
    "#89e1ff",
    "Nasser Stein",
    "Glockengreif",
];
realms[8] = [
    "Feuerschlund",
    "#2d0d24",
    "#fa5434",
    "#632535",
    "#ffb254",
    "Aufwind",
    "Basaltdrache",
];
realms[3] = [
    "Fremdmond",
    "#1a1140",
    "#a083cb",
    "#422c75",
    "#f09dff",
    "Schwerelos",
    "Orbitauge",
];
realms[10] = [
    "Nachtchor",
    "#190c24",
    "#bd4476",
    "#491d4b",
    "#ff89bb",
    "Finsternis",
    "Der Kronenlose",
];
realms[2] = realms[8];
realms[4] = realms[0];
realms[5] = realms[3];
realms[6] = realms[1];
realms[7] = realms[0];
realms[9] = realms[3];
const weapons = ["Schwert", "Dornspieß", "Regenlauf", "Glutbogen", "Mondstern"];
const sector = 480, span = 14 * sector, edge = 4 * span + 2 * sector;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const region = (x) => clamp(floor(x / span), 0, 4);
const entry = (b) => b * span + (b === 0 ? 3 * sector + 90 : b === 4 ? 390 : 36);
const arenaX = (b) => b * span + (b === 4 ? 1 : 13) * sector;
const shrine = (b) => b * span + 3 * sector + 300;
// Ortsfeste Hauptwege und gestaffelte Höhenpfade. Die Randsteine stoßen nahtlos aneinander.
const contours = [
    [0, -25, -47, -26, 0],
    [0, 18, 0, -29, -12],
    [0, -36, -13, 15, 0],
    [0, -32, -65, -41, -8],
    [0, -12, 18, 0, -20],
    [0, 0, -36, -36, 0],
    [0, -31, -54, -21, 8],
    [0, -38, -4, -30, 0],
];
function route(b, i) {
    if (b === 4 || [3, 5, 10, 12, 13].includes(i))
        return [{ x: 0, w: sector, y: 204 }];
    const contour = contours[(i + b * 3) % contours.length];
    // Lange Regenrinnen, Zwillingspfeiler und versetzte Felsnadeln.
    const widths = [
        [96, 96, 96, 96, 96],
        [128, 76, 108, 94, 74],
        [100, 118, 65, 112, 85],
        [104, 70, 78, 101, 127],
        [122, 104, 94, 86, 74],
        [94, 127, 82, 87, 90],
    ][(i + b * 2) % 6];
    const floors = [];
    let x = 0;
    for (let j = 0; j < 5; j++) {
        const gap = j === 4
            ? 0
            : (i + b + j) % 4 === 0
                ? 34
                : 12 + ((i * 3 + j * 5 + b) % 13);
        const width = widths[j];
        const y = 204 + contour[j];
        floors.push({ x, y, w: Math.max(46, width - gap) });
        if (j > 0 && j < 4 && (i + j + b) % 3 !== 0)
            floors.push({
                x: x - 10,
                y: y - 48 - ((j + b) % 2) * 12,
                w: 74,
                ledge: true,
            });
        if (j === 2 && [2, 7, 11].includes(i)) {
            // Hoher, bewachter Nebenpfad über dem Abgrund.
            for (const d of [-1, 0, 1])
                floors.push({ x: x + d * 90, y: 89 + 18 * abs(d), w: 61, ledge: true });
        }
        x += width;
    }
    return floors;
}
const paths = Array.from({ length: edge / sector }, (_, k) => route(region(k * sector), k % 14));
const fires = [];
for (let b = 0; b < 4; b++)
    for (const i of [0, 3, 6, 9, 12])
        fires.push(b * span + i * sector + (i === 12 ? 395 : i === 3 ? 90 : 36));
fires.push(4 * span + 390);
function puzzles() {
    return Array.from({ length: 8 }, (_, id) => {
        const b = floor(id / 2), hard = id % 2;
        const order = b === 3
            ? hard
                ? [2, 1, 0, 1, 0, 2]
                : [0, 1, 0, 1]
            : hard
                ? [1, 3, 0, 2, 3, 1]
                : [2, 0, 3, 1];
        const cells = b === 1
            ? hard
                ? [0, 1, 0, 1]
                : [0, 0, 0, 0]
            : b === 2
                ? hard
                    ? [1, 3, 2, 1]
                    : [3, 1, 2, 3]
                : Array(b === 3 ? order.length : 4).fill(0);
        return {
            b,
            x: b * span + (hard ? 10 : 5) * sector,
            order,
            cells,
            step: 0,
            first: -1,
            second: -1,
            wait: 0,
            open: false,
        };
    });
}
const runeX = (s, i) => s.x + 88 + (i * 286) / (s.cells.length - 1);
function activate(s, i) {
    if (s.open || s.wait > 0)
        return;
    const cells = s.cells;
    switch (s.b) {
        case 0: // Die Blüten spielen eine Folge vor.
            s.step = s.order[s.step] === i ? s.step + 1 : 0;
            s.open = s.step === s.order.length;
            break;
        case 1: // Nachbarlaternen kippen mit.
            for (let j = Math.max(0, i - 1); j <= Math.min(i + 1, 3); j++)
                cells[j] ^= 1;
            s.open = cells.every(Boolean);
            break;
        case 2: // Zwei Zahnräder greifen ineinander.
            cells[i] = (cells[i] + 1) % 4;
            if (i < 3)
                cells[i + 1] = (cells[i + 1] + 3) % 4;
            s.open = cells.every((v) => v === 0);
            break;
        case 3:
            if (cells[i] || s.first === i)
                return;
            if (s.first < 0)
                s.first = i;
            else if (s.order[i] === s.order[s.first]) {
                cells[i] = cells[s.first] = 1;
                s.first = -1;
                s.open = cells.every(Boolean);
            }
            else {
                s.second = i;
                s.wait = 1.2;
            }
    }
}
