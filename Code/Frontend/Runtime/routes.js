"use strict";
const { sin, cos, PI, abs, floor } = Math;
const red = "#ff644d", blue = "#51daff", gold = "#ffd77d";
const biomes = [0, 1, 8, 3, 10, 11, 12, 13];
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
realms[11] = [
    "Wasserfall-Grotte",
    "#03101a",
    "#42969e",
    "#103642",
    "#80fff3",
    "Sprühnebel",
    "Nerith · Flutkrone",
];
realms[12] = [
    "Verfallene Festung",
    "#140e17",
    "#b36246",
    "#482933",
    "#ffbd6d",
    "Glutwind",
    "Vargan · Eisenherz",
];
realms[13] = [
    "Düstere Katakomben",
    "#080815",
    "#7161a1",
    "#29223f",
    "#c3aeff",
    "Totenstille",
    "Syr · Grabeslicht",
];
const weapons = [
    "Schwert",
    "Dornspieß",
    "Regenlauf",
    "Glutbogen",
    "Mondstern",
    "Schattendolche",
    "Grabklinge",
];
const sector = 480, span = 14 * sector, oldEdge = 4 * span + 2 * sector, edge = oldEdge + 3 * span;
const realmStart = (b) => (b < 5 ? b * span : oldEdge + (b - 5) * span);
function available(b, wins = []) {
    return (b < 4 ||
        (b === 4 ? wins.slice(0, 4).filter(Boolean).length === 4 : !!wins[b - 1]));
}
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const region = (x) => x < oldEdge
    ? clamp(floor(x / span), 0, 4)
    : Math.min(7, 5 + floor((x - oldEdge) / span));
const entry = (b) => realmStart(b) + (b === 0 ? 3 * sector + 90 : b === 4 ? 390 : 36);
const arenaX = (b) => realmStart(b) + (b === 4 ? 1 : 13) * sector;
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
    if (b >= 5 && (i === 5 || i === 10)) {
        const base = [{ x: 0, w: sector, y: 204 }];
        const balconies = [];
        for (let j = 0; j < 4; j++)
            if (switchHeight(b, i, j) < 204)
                balconies.push({
                    x: 60 + j * 86,
                    y: switchHeight(b, i, j),
                    w: 56,
                    ledge: true,
                });
        return [...balconies, ...base];
    }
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
const paths = Array.from({ length: edge / sector }, (_, k) => route(region(k * sector), k < oldEdge / sector ? k % 14 : (k - oldEdge / sector) % 14));
const fires = [];
for (let b = 0; b < 4; b++)
    for (const i of [0, 3, 6, 9, 12])
        fires.push(b * span + i * sector + (i === 12 ? 395 : i === 3 ? 90 : 36));
fires.push(4 * span + 390);
for (let b = 5; b <= 7; b++)
    for (const i of [0, 3, 6, 9, 12])
        fires.push(realmStart(b) + i * sector + (i === 12 ? 395 : 36));
function switchHeight(b, room, j) {
    return [204, 152, 204, 108][(b + j + (room === 10 ? 1 : 0)) % 4];
}
function puzzles() {
    return Array.from({ length: 14 }, (_, id) => {
        const b = floor(id / 2) + Number(id >= 8), hard = id % 2;
        const order = b >= 5
            ? [
                [1, 0, 2, 3],
                [3, 0, 2, 1, 3],
                [2, 0, 3, 1],
                [1, 2, 0, 3, 2],
                [3, 1, 0, 2],
                [2, 3, 0, 2, 1, 3],
            ][id - 8]
            : b === 3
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
            charge: 0,
            x: realmStart(b) + (hard ? 10 : 5) * sector,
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
const runeX = (s, i) => s.x + 88 + (s.b >= 5 ? i * 86 : (i * 286) / (s.cells.length - 1));
const runeY = (s, i) => s.b >= 5 ? switchHeight(s.b, (s.x - realmStart(s.b)) / sector, i) : 204;
const sealWeapon = (s) => (s.b < 4 ? s.b + 1 : s.b === 6 ? 6 : 5);
function activate(s, i) {
    if (s.open || s.wait > 0)
        return;
    const cells = s.cells;
    if (s.b >= 5) {
        if (s.charge > 0)
            return;
        s.step = s.order[s.step] === i ? s.step + 1 : 0;
        if (s.step === s.order.length)
            s.charge = s.b === 7 ? 3.6 : 5;
        return;
    }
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
// Umgebung und Kollision verwenden dieselbe Zeitbasis, auch nach einer Pause.
function obstruction(s, i, t) {
    if (s.b === 5 && runeY(s, i) === 204 && sin(t * 2) > 0.1)
        return "Hochwasser";
    if (s.b === 6 && abs(1.5 + 1.6 * sin(t * 1.63) - i) < 0.4)
        return "Pendel";
    if (s.b === 7 && floor(t * 1.42) % 4 === i)
        return "Schatten";
    return "";
}
