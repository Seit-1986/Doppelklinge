"use strict";
const tales = [
    [
        "Der Geweihkönig jagt den letzten Mondfunken.",
        "Die Herde findet den Weg ins Licht.",
    ],
    [
        "Der Greif schweigt seit dem Fall der Glocken.",
        "Über Regenwacht erklingt der Morgen.",
    ],
    [
        "Ein Drache brütet auf dem Feuerherz.",
        "Unter der Kruste erwacht ein Küken.",
    ],
    [
        "Das Auge sieht nur die Zukunft der Toten.",
        "Ein neuer Mond tritt aus dem Schatten.",
    ],
    [
        "Er tauschte seine Krone gegen ewigen Gesang.",
        "Der Chor verstummt. Doppelspurt: zweimal vorwärts.",
    ],
    [
        "Nerith hält die Quellen in ihrer Krone gefangen.",
        "Die Flut kehrt ins Flussbett zurück.",
    ],
    [
        "Vargan verteidigt eine längst leere Festung.",
        "Sein Eisenherz schlägt zum letzten Mal.",
    ],
    [
        "Syr stiehlt den Toten ihre letzten Worte.",
        "Die Namen kehren auf die Grabsteine zurück.",
    ],
    [
        "Der Koloss bewacht die untergegangene Tempelstadt.",
        "Die Dünen geben die Stadttore frei.",
    ],
    [
        "Die Kartografin friert Erinnerungen in ihre Karten.",
        "Im Tau spiegelt sich ihre erste Reise.",
    ],
    [
        "Der Leviathan hütet das letzte Riff-Licht.",
        "Die Korallen leuchten wieder bis zur Küste.",
    ],
    [
        "Der stolze Fürst duldet keine Gäste im Himmel.",
        "Die Drachen öffnen die Himmelsfestung.",
    ],
    [
        "Ein dunkler Ruf treibt den Waldhüter in den Wahn.",
        "Stille heilt die Wurzeln des Hirten.",
    ],
    [
        "Der Erfinder will die zerfallende Turmuhr anhalten.",
        "Seine letzte Sekunde ist vorbei.",
    ],
    [
        "Die lebende Esse hämmert Seelen zu Waffen.",
        "Im erkalteten Amboss wird ein Herz sichtbar.",
    ],
    [
        "Der Falter trinkt die Farben der Fenster.",
        "Seine Flügel malen den Weg zur Nachtseite.",
    ],
    ["Der Käfer rollt die Sonne ins Salzgrab.", "Der Horizont glüht wieder."],
    [
        "Ein verlorener Wolf jagt das Polarlicht.",
        "Sein Rudel antwortet vom anderen Ufer.",
    ],
    [
        "Nox lässt Sternenlicht in ihren Fäden ertrinken.",
        "Tausend Funken steigen aus dem Abgrund.",
    ],
    [
        "Der Rochen sammelt Gewitter unter seinen Flügeln.",
        "Der Himmel atmet auf.",
    ],
    [
        "Die Königin träumt den Wald unter die Erde.",
        "Ein erster Pilz durchbricht die Kruste.",
    ],
    [
        "Ein Dieb verkauft gestohlene Stunden.",
        "Die Stadt erhält ihren Mittag zurück.",
    ],
    [
        "Der letzte Feuervogel verbrennt seine eigene Zukunft.",
        "Aus der Asche keimt ein roter Baum.",
    ],
    [
        "Deine verworfenen Erinnerungen tragen dein Gesicht.",
        "Beide Klingen teilen endlich dieselbe Erinnerung.",
    ],
];
const tasks = [
    ["key", "push"],
    ["rain", "shot"],
    ["crack", "scale"],
    ["prism", "wind"],
    [],
    ["hook", "timed"],
    ["scale", "shot"],
    ["bell", "key"],
    ["wind", "crack"],
    ["push", "timed"],
    ["bubble", "shot"],
    ["flight", "wind"],
    ["rain", "hook"],
    ["bell", "core"],
    ["scale", "crack"],
    ["prism", "shot"],
    ["key", "wind"],
    ["hook", "push"],
    ["shot", "bubble"],
    ["wind", "flight"],
    ["key", "rain"],
    ["core", "bell"],
    ["crack", "timed"],
    ["shot", "prism"],
];
const clues = {
    key: "Schlüssel auf dem oberen Seitenpfad finden",
    push: "Am Boden gegen den Stein laufen → Druckplatte",
    rain: "Im Regen auf der Schale stehen und Wasser sammeln",
    shot: "Runen-Armbrust · aus Abstand beide Ziele beschießen",
    crack: "Kriegshammer · Riss dreimal treffen, dann Spezial",
    scale: "Waage · mit schwerem Hammer auf die Plattform",
    prism: "Licht zum Empfänger · beide Spiegel mit Angriff drehen",
    wind: "Windrad bei Rückenwind → anschlagen",
    hook: "Kettenpeitsche · Haken aus Abstand dreimal treffen, dann Spezial",
    timed: "Beide Hebel in 5 s mit Angriff umlegen",
    bubble: "Blase berühren und ohne Abtauchen durch den Ring treiben",
    flight: "Im Aufwind durch die goldenen Ringe fliegen",
    bell: "Glocke im hellen Takt zweimal anschlagen",
    core: "Uhrkern · beide Hebel im Tiefenraum in 5 s betätigen",
    climb: "Aufstieg · oben den Lichtkern berühren",
};
function puzzles() {
    const list = [];
    for (const [b, row] of tasks.entries())
        for (const [i, task] of row.entries())
            list.push({
                b,
                x: realmStart(b) + (i ? 10 : 5) * sector,
                task,
                open: false,
                step: 0,
                timer: 0,
                block: 150,
                turn: [0, 0],
            });
    // Alte Öffnungsbits bleiben an ihrem Index.
    for (let b = 0; b < biomes.length; b++)
        list.push({
            b,
            x: realmStart(b) + (b === 4 ? 0 : 8 * sector),
            task: "climb",
            open: false,
            step: 0,
            timer: 0,
            block: 0,
            turn: [],
        });
    return list;
}
function fixtures(s) {
    const top = paths[s.x / sector]
        .filter((t) => t.ledge)
        .sort((a, b) => a.y - b.y)[0];
    switch (s.task) {
        case "climb":
            return [[top.x + 50, top.y]];
        case "key":
            return [[275, 99]];
        case "push":
            return [
                [s.block, 204],
                [320, 204],
            ];
        case "scale":
            return [[145, 151]];
        case "hook":
            return [[310, 129]];
        case "shot":
            return [
                [266, 150],
                [385, 99],
            ];
        case "prism":
            return [
                [124, 172],
                [310, 92],
            ];
        case "core":
            return [
                [113, 86],
                [320, 181],
            ];
        case "timed":
            return [
                [105, 204],
                [281, 99],
            ];
        case "bubble":
            return [
                [211, 195],
                [245, 74],
            ];
        case "flight":
            return [
                [120, 148],
                [221, 74],
                [369, 142],
            ];
        default:
            return [[264, 204]];
    }
}
function climate(b, t) {
    const kind = biomeKind(b), phase = floor(t / 7) % 4;
    const rain = [1, 12].includes(kind) && phase !== 2, ice = kind === 9, sand = kind === 8 && phase === 1, snow = ice && phase === 3;
    const water = kind === 10, sky = kind === 11, storm = (sky || rain) && phase === 3;
    const wind = (phase === 1 || phase === 2 ? -1 : 1) *
        (sand ? 51 : water ? 30 : sky ? 34 : storm ? 38 : phase % 2 ? 25 : 9);
    const name = water
        ? "Strömung"
        : sand
            ? "Sandsturm · Deckung!"
            : snow
                ? "Schneetreiben"
                : storm
                    ? "Gewitter"
                    : rain
                        ? "Regen"
                        : ice
                            ? "Frost"
                            : sky
                                ? "Aufwind"
                                : Math.abs(wind) > 20
                                    ? "Sturm"
                                    : "Brise";
    return { rain, ice, sand, snow, water, sky, storm, wind, name };
}
const roots = [
    [123, 68, 17, 91],
    [219, 141, 16, 84],
    [312, 65, 18, 70],
    [310, 174, 56, 15],
];
const breeds = [
    "Schildträger",
    "Sturzjäger",
    "Giftspucker",
    "Drachenreiter",
    "Stromwächter",
    "Sandgräber",
    "Wandler",
    "Rufer",
    "Sprengträger",
    "Turmkrabbler",
];
// Derselbe Versatz dient der Kollisionsfläche und dem schwebenden Sockel.
function floating(b, i, tile) {
    return (tile.ledge && [11, 15].includes(biomeKind(b)) && ![5, 8, 10].includes(i));
}
function platformLift(b, i, tile, t) {
    if (!floating(b, i, tile))
        return 0;
    return sin(t * 1.6 + tile.x) * 11;
}
function channel(y) {
    return y < 101 ? 1.8 : y > 161 ? -1.35 : 0.48;
}
