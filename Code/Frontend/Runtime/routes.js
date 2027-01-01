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
// Zwei verbundene Ringe: Die zweite Reise zeigt die Nachtseite jedes Bioms.
const frontier = [
    [
        "Dünenstadt",
        "#351730",
        "#f9a058",
        "#944539",
        "#fff3ad",
        "Sandsturm",
        "Wüsten-Koloss",
    ],
    [
        "Frostsee",
        "#162c56",
        "#70b8ea",
        "#35659a",
        "#ccffff",
        "Schneegestöber",
        "Frostweberin",
    ],
    [
        "Riff der Lichter",
        "#021337",
        "#14a6aa",
        "#064577",
        "#7ffff4",
        "Strömung",
        "Tiefen-Leviathan",
    ],
    [
        "Wolkenschloss",
        "#292562",
        "#ffae96",
        "#6456ae",
        "#fff4cc",
        "Aufwind",
        "Wolken-Drachenfürst",
    ],
    [
        "Lichtwald",
        "#082030",
        "#88ca78",
        "#1c564a",
        "#d2ff88",
        "Sporenregen",
        "Wurzel-Hirte",
    ],
    [
        "Glockenturm",
        "#13172c",
        "#bd886f",
        "#45405f",
        "#ffe49a",
        "Pendel",
        "Uhrwerk-Architekt",
    ],
    [
        "Obsidian-Schmiede",
        "#210b2c",
        "#ed4025",
        "#582036",
        "#ffcf59",
        "Hitzestrom",
        "Schmiede-Mutter",
    ],
    [
        "Kristall-Kathedrale",
        "#201040",
        "#e37acc",
        "#57378c",
        "#acfaff",
        "Lichtbruch",
        "Prismenfalter",
    ],
    [
        "Salzruinen",
        "#321b3d",
        "#d17f80",
        "#7e414b",
        "#ffe5bb",
        "Salzwind",
        "Skarabäus der Nacht",
    ],
    [
        "Polarbruch",
        "#121438",
        "#5082bb",
        "#32467a",
        "#a7fff5",
        "Eiswind",
        "Nordlicht-Wolf",
    ],
    [
        "Abgrundgarten",
        "#070d33",
        "#505bc6",
        "#161752",
        "#9cfaff",
        "Sog",
        "Qualle Nox",
    ],
    [
        "Donnerinseln",
        "#171438",
        "#797cbd",
        "#373059",
        "#fff678",
        "Gewitter",
        "Blitzrochen",
    ],
    [
        "Pilz-Tiefengarten",
        "#121138",
        "#34967c",
        "#263864",
        "#ff9be2",
        "Sporen",
        "Myzelkönigin",
    ],
    [
        "Versunkene Turmuhr",
        "#0a1c30",
        "#428e95",
        "#265461",
        "#ffcf8a",
        "Uhrschlag",
        "Zeitdieb",
    ],
    [
        "Vulkangrotte",
        "#230e1d",
        "#a54020",
        "#52263b",
        "#ff9761",
        "Glut",
        "Aschephönix",
    ],
    [
        "Spiegelhalle",
        "#110933",
        "#a45fc8",
        "#2e2566",
        "#ffceef",
        "Spiegellicht",
        "Spiegel-Souverän",
    ],
];
for (const row of frontier) {
    biomes.push(realms.length);
    realms.push(row);
}
const biomeKind = (b) => (b < 8 ? b : 8 + ((b - 8) % 8));
const weapons = [
    "Schwert",
    "Dornspieß",
    "Regenlauf",
    "Glutbogen",
    "Mondstern",
    "Schattendolche",
    "Grabklinge",
    "Doppelklingen",
    "Kriegshammer",
    "Kettenpeitsche",
    "Kristallspeer",
    "Runen-Armbrust",
    "Geisterfächer",
];
const sector = 480, span = 14 * sector, oldEdge = 4 * span + 2 * sector, edge = oldEdge + (biomes.length - 5) * span;
const realmStart = (b) => (b < 5 ? b * span : oldEdge + (b - 5) * span);
function available(b, wins = []) {
    return (b < 4 ||
        (b === 4 ? wins.slice(0, 4).filter(Boolean).length === 4 : !!wins[b - 1]));
}
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const region = (x) => x < oldEdge
    ? clamp(floor(x / span), 0, 4)
    : Math.min(biomes.length - 1, 5 + floor((x - oldEdge) / span));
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
    const flat = { x: 0, w: sector, y: 204 };
    if (i === 8 || (b === 4 && i === 0) || (i === 13 && [13, 14].includes(b))) {
        const high = biomeKind(b) === 13 ? 10 : b === 14 ? 7 : 5;
        const rhythm = [
            [0, 1, 2, 1, 0],
            [1, 0, 1, 2, 1],
            [2, 1, 0, 1, 2],
            [0, 1, 1, 2, 1],
        ][b % 4];
        const levels = Array.from({ length: high }, (_, n) => ({
            x: 100 + rhythm[n % 5] * 85,
            y: 152 - n * 52,
            w: 100,
            ledge: true,
        }));
        return [
            ...levels,
            { x: 38, y: levels[high - 1].y + 18, w: 65, ledge: true },
            flat,
        ];
    }
    if (i === 13 && biomeKind(b) === 11)
        return [
            ...[56, 198, 354].map((x, j) => ({
                x,
                y: 153 - (j % 2) * 52,
                w: 99,
                ledge: true,
            })),
            flat,
        ];
    if (i === 5 || i === 10)
        return [
            { x: 98, y: 151, w: 84, ledge: true },
            { x: 235, y: 99, w: 95, ledge: true },
            flat,
        ];
    if (b === 4 || [3, 12, 13].includes(i))
        return [flat];
    if (biomeKind(b) === 10)
        return [flat];
    if (biomeKind(b) === 11)
        return [
            ...Array.from({ length: 4 }, (_, j) => ({
                x: j * 126,
                y: 175 + 25 * cos(j + i),
                w: 88,
                ledge: true,
            })),
            flat,
        ];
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
for (let b = 5; b < biomes.length; b++)
    for (const i of [0, 3, 6, 9, 12])
        fires.push(realmStart(b) + i * sector + (i === 12 ? 395 : 36));
for (let b = 0; b < biomes.length; b++)
    if (b !== 4)
        for (const i of [5, 8, 10])
            fires.push(realmStart(b) + i * sector + 25);
const roomAt = (x) => floor((x - realmStart(region(x))) / sector);
