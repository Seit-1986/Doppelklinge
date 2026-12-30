// Display name, sky, horizon, stone, highlight, terrain, enemy, guardian, relic, passage
const realms = [
  [
    "Mondforst",
    "#101333",
    "#429eae",
    "#193754",
    "#73fdda",
    "Moos trägt euch sicher",
    "Dornwolf",
    "Geweihkönig",
    "Speer · lange Stiche",
    "Die Wurzeln heben ein Fallgitter. Hinter den Zinnen peitscht Regen.",
  ],
  [
    "Regenwacht",
    "#131c39",
    "#8198ca",
    "#343961",
    "#98caff",
    "Nasser Stein bremst langsam",
    "Gargoyle",
    "Kettenturm",
    "Sturmschritt · unten + Angriff",
    "Ein Blitz zündet den alten Hochofen. Folgt den Schienen hinab.",
  ],
  [
    "Eisenwerk",
    "#301326",
    "#eb733b",
    "#572938",
    "#ffcb59",
    "Förderbänder ziehen abwechselnd",
    "Automat",
    "Pressmeister",
    "Gewehr · gezielte Schüsse",
    "Im Kern der Maschine öffnet sich ein Riss zum Fremdmond.",
  ],
  [
    "Fremdmond",
    "#1d124d",
    "#af71ed",
    "#452969",
    "#db99ff",
    "Geringe Schwerkraft",
    "Sonde",
    "Orbitauge",
    "Gleiter · Sprung halten",
    "Der sinkende Mond berührt einen Ozean aus Sand.",
  ],
  [
    "Glaswüste",
    "#632542",
    "#ffc474",
    "#883e3a",
    "#ffe99a",
    "Sand verlangsamt euch",
    "Skorpion",
    "Sichelpharao",
    "Glut · Treffer brennen nach",
    "Eine gläserne Düne bricht und gibt eine versunkene Stadt frei.",
  ],
  [
    "Tiefenstadt",
    "#041733",
    "#148ca4",
    "#0b435c",
    "#34ffe2",
    "Auftrieb bremst den Fall",
    "Qualle",
    "Flutkrake",
    "Gezeiten · Heilung je Raum",
    "Eine Strömung trägt euch durch das Packeis ans Licht.",
  ],
  [
    "Eisgrat",
    "#172754",
    "#aadfff",
    "#34568b",
    "#d1fcff",
    "Glatteis verlängert den Bremsweg",
    "Eisfuchs",
    "Frosthirsch",
    "Splitter · Dreifachschuss",
    "Die Gletscherspitze ragt mitten in die Gewitterfront.",
  ],
  [
    "Donnerkliff",
    "#211d49",
    "#8b8ba8",
    "#343055",
    "#fff590",
    "Wind wechselt die Richtung",
    "Sturmkrähe",
    "Blitzlanze",
    "Rückstoß · Treffer schieben",
    "Ein Donnerschlag spaltet den Berg bis zur Magmakammer.",
  ],
  [
    "Feuerschlund",
    "#270b24",
    "#fb4926",
    "#5b1930",
    "#ff9041",
    "Thermik hebt euch über Spalten",
    "Salamander",
    "Basaltdrache",
    "Asche · Landung löst Welle aus",
    "Im erkaltenden Strom wachsen singende Kristalle.",
  ],
  [
    "Prismagrotte",
    "#101848",
    "#38b5c4",
    "#273269",
    "#66fffa",
    "Kristallfedern verstärken Sprünge",
    "Kristallgeist",
    "Spiegelprisma",
    "Resonanz · Schüsse durchdringen",
    "Ein Prisma wirft den Schatten einer Kathedrale an die Wand. Ihr tretet hindurch.",
  ],
  [
    "Nachtchor",
    "#110c29",
    "#81416f",
    "#321d4b",
    "#fa8ddc",
    "Das Licht pulsiert",
    "Phantom",
    "Grabkantor",
    "Blutpakt · Nahkampf heilt bei Sieg",
    "Die letzte Glocke vertreibt die Nacht. Eine Lichtbrücke führt zur Sonne.",
  ],
  [
    "Sonnenhof",
    "#472152",
    "#ffac64",
    "#753355",
    "#ffe079",
    "Sonnenpulse ändern die Schwerkraft",
    "Goldwächter",
    "Sonnenkaiser",
    "Sonnenflug · frei fliegen",
    "Über den Wolken kehrt der Morgen zurück. Fliegt gemeinsam zum Leuchtfeuer.",
  ],
  [
    "Morgenhain",
    "#315994",
    "#ffcc92",
    "#375371",
    "#ffda7e",
    "Oben halten zum Fliegen",
    "",
    "",
    "",
    "",
  ],
];
const red = "#ff644d",
  blue = "#51daff",
  gold = "#ffd77d";
const weapons = ["Schwert", "Speer", "Gewehr"];
const layouts = [
  [215, 194, 163, 193, 215],
  [210, 168, 135, 172, 212],
  [220, 185, 210, 171, 140],
  [186, 216, 179, 142, 181],
  [213, 174, 207, 168, 205],
  [206, 164, 128, 165, 124],
  [200, 215, 173, 207, 166],
  [170, 131, 171, 211, 175],
  [214, 174, 134, 176, 139],
];
const arena = 16;
function buildRoom(level, n) {
  const intro = !level && n === 0,
    fight = n === arena,
    rest = n === arena - 1,
    end = level === 12;
  let ys = layouts[(n * 5 + level * 2) % layouts.length];
  if (intro) ys = layouts[0];
  if (rest || fight) ys = [216, 216, 216, 216, 216];
  const platforms = ys.map((y, i) => ({ x: i * 98, y, w: i === 4 ? 88 : 78 }));
  if (rest || fight) platforms.forEach((p) => (p.w = 98));
  const lock =
    !fight &&
    !rest &&
    !end &&
    ((n % 3 === 0 && n > 0) || (level > 0 && n % 4 === 1));
  // The high blue seal requires Frost's second jump. Glut opens a return path.
  const high = lock && n >= 5;
  if (high) {
    platforms[2].y = Math.max(161, platforms[2].y);
    platforms[3].y = platforms[2].y - 78;
    platforms[4].y = platforms[2].y;
  }
  // Vary the approach to each ledge without narrowing the landing area of a seal.
  if (!intro && !rest && !fight && !end && !lock && n > 2) {
    for (let i = 1; i <= 3; i++) {
      const offset = ((level * 7 + i * 13 + n * 5) % 13) - 6;
      platforms[i].x += offset;
      platforms[i].w -= Math.abs(offset);
    }
  }
  const traps = [],
    foes = [];
  if (!intro && !rest && !fight && !end) {
    for (let i = 1; i <= 3; i++) {
      const p = platforms[i];
      if (lock && i !== 2) continue;
      if ((i + n + level) % 3 === 0 || (!level && n === 1 && i === 1))
        traps.push({ x: p.x + 36, base: p.x + 36, y: p.y });
      else if (level || n >= 2)
        foes.push({
          x: p.x + 46,
          y: p.y,
          base: p.y,
          home: p.x + 40,
          phase: i,
          life: 3 + Math.floor(level / 3),
          vx: 0,
        });
    }
  }
  return { platforms, traps, foes, rest, fight, end, lock, high, open: false };
}
