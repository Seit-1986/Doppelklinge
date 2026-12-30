// Display name, sky, horizon, stone, highlight, terrain, enemy, guardian, relic, passage
const realms = [
  [
    "Mondforst",
    "#0d1925",
    "#628f98",
    "#234354",
    "#a9dbbc",
    "Moos trägt euch sicher",
    "Dornwolf",
    "Geweihkönig",
    "Speer · lange Stiche",
    "Die Wurzeln heben ein Fallgitter. Hinter den Zinnen peitscht Regen.",
  ],
  [
    "Regenwacht",
    "#111c2a",
    "#869caa",
    "#304154",
    "#b1d5e9",
    "Nasser Stein bremst langsam",
    "Gargoyle",
    "Kettenturm",
    "Sturmschritt · unten + Angriff",
    "Ein Blitz zündet den alten Hochofen. Folgt den Schienen hinab.",
  ],
  [
    "Eisenwerk",
    "#29171a",
    "#d48551",
    "#51332c",
    "#ffcb59",
    "Förderbänder ziehen abwechselnd",
    "Automat",
    "Pressmeister",
    "Gewehr · gezielte Schüsse",
    "Im Kern der Maschine öffnet sich ein Riss zum Fremdmond.",
  ],
  [
    "Fremdmond",
    "#1f1b3c",
    "#9e82c1",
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
    "#562f2f",
    "#ffc474",
    "#925237",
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
    "#162843",
    "#aadfff",
    "#425f76",
    "#d1fcff",
    "Glatteis verlängert den Bremsweg",
    "Eisfuchs",
    "Frosthirsch",
    "Splitter · Dreifachschuss",
    "Die Gletscherspitze ragt mitten in die Gewitterfront.",
  ],
  [
    "Donnerkliff",
    "#1e2330",
    "#8b8ba8",
    "#414656",
    "#fff590",
    "Wind wechselt die Richtung",
    "Sturmkrähe",
    "Blitzlanze",
    "Rückstoß · Treffer schieben",
    "Ein Donnerschlag spaltet den Berg bis zur Magmakammer.",
  ],
  [
    "Feuerschlund",
    "#241519",
    "#fb4926",
    "#592524",
    "#ff9041",
    "Thermik hebt euch über Spalten",
    "Salamander",
    "Basaltdrache",
    "Asche · Landung löst Welle aus",
    "Im erkaltenden Strom wachsen singende Kristalle.",
  ],
  [
    "Prismagrotte",
    "#102037",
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
    "#191421",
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
    "#4d3544",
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
    "#405970",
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
const arena = 16;
function buildRoom(level, n) {
  const intro = !level && n === 0,
    fight = n === arena,
    rest = n === arena - 1,
    end = level === 12;
  const lock =
    !fight &&
    !rest &&
    !end &&
    ((n % 3 === 0 && n > 0) || (level > 0 && n % 4 === 1));
  // The high blue seal requires Frost's second jump. Glut opens a return path.
  const high = lock && n >= 5;
  const platforms = route(level, n, lock, high);
  const traps = [],
    foes = [];
  if (!intro && !rest && !fight && !end) {
    for (let i = 1; i <= 3; i++) {
      const p = platforms[i];
      if (lock && i !== 2) continue;
      if (!level && n === 1 ? i === 1 : (i + n + level * 2) % 3 === 1)
        traps.push({ x: p.x + 36, base: p.x + 36, y: p.y });
      else if (level || n >= 2) {
        const post = platforms.find((f) => f.post === i) ?? p;
        const home = post.x + post.w / 2;
        foes.push({
          x: home + 6,
          y: post.y,
          base: post.y,
          home,
          phase: i,
          life: 3 + Math.floor(level / 3),
          vx: 0,
        });
      }
    }
  }
  return { platforms, traps, foes, rest, fight, end, lock, high, open: false };
}
