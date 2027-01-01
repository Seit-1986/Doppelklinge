interface Swordsman {
  weapon: number;
  dir: number;
  guard: boolean;
  dash: number;
  cool: number;
  swing: number;
  queued: number;
  facing: number;
  x: number;
  y: number;
  contacts: Set<object>;
}
const swingDuration = 0.26;
const contactDuration = 0.12;
function readyAttack(p: Swordsman, tap: boolean, held: boolean, dt: number) {
  if (p.guard || p.dash > 0) {
    p.queued = 0;
    p.swing = 0;
    return false;
  }
  p.queued = tap ? 0.12 : Math.max(0, p.queued - dt);
  return p.cool <= 0 && (held || p.queued > 0);
}
function beginSwing(p: Swordsman) {
  p.contacts.clear();
  p.facing = p.dir;
  p.queued = 0;
  p.swing = swingDuration;
}
function bladeContact(
  p: Swordsman,
  foe: { x: number; y: number; life: number },
  guardian: boolean,
  combo = 0,
) {
  if (
    !styles[p.weapon].reach.length ||
    p.swing < swingDuration - contactDuration ||
    foe.life <= 0 ||
    p.contacts.has(foe)
  )
    return false;
  const extra = guardian ? 18 : 0;
  const dx = (foe.x - p.x) * p.facing;
  if (
    dx < -9 - extra ||
    dx >= styles[p.weapon].reach[combo] + extra ||
    Math.abs(foe.y - p.y) >= 29 + extra
  )
    return false;
  p.contacts.add(foe);
  return true;
}
function bladePose(remaining: number) {
  // Schneller Schnitt, dann weiches Ausschwingen in die Ruhehaltung.
  const t = Math.max(0, swingDuration - remaining);
  const draw = 0.023;
  const raise = Math.min(1, t / draw);
  const stroke = Math.min(
    1,
    Math.max(0, (t - draw) / (contactDuration - draw)),
  );
  const settle = Math.min(
    1,
    Math.max(0, (t - contactDuration) / (swingDuration - contactDuration)),
  );
  const angle =
    -0.45 -
    0.97 * raise * raise * (3 - 2 * raise) +
    1.79 * stroke * stroke * (3 - 2 * stroke) -
    0.82 * settle * settle * (3 - 2 * settle);
  return {
    angle,
    trail: remaining > 0 ? (1 - settle) * Math.min(1, stroke * 4) : 0,
  };
}

// Schaden und Reichweite pro Folgeglied. Erst nach dem Ausholen wird getroffen.
const styles = [
  { wind: 0.105, cost: 12, rest: 0.32, damage: [3, 4, 6], reach: [33, 33, 38] },
  { wind: 0.17, cost: 16, rest: 0.44, damage: [5, 8], reach: [54, 64] },
  { wind: 0.12, cost: 13, rest: 0.36, damage: [4, 4, 7], reach: [] },
  { wind: 0.26, cost: 22, rest: 0.58, damage: [2, 3], reach: [] },
  { wind: 0.19, cost: 14, rest: 0.47, damage: [6, 8], reach: [] },
  {
    wind: 0.065,
    cost: 9,
    rest: 0.22,
    damage: [3, 3, 5, 8],
    reach: [24, 26, 29, 39],
  },
  { wind: 0.43, cost: 34, rest: 0.82, damage: [12, 19], reach: [46, 59] },
];
// Programme statt zufälliger Salven: S Stich, H Hieb, D Ansturm, F Fächer,
// Z Zielschuss, B Blitz, R Rückkehr, W Welle, A Bogenwurf, K Kranz, T Finte.
type Tactic = "Wache" | "Jagd" | "Flug" | "Distanz" | "Sprung";
type Arm = "Speer" | "Axt" | "Bogen" | "Stab" | "Säbel";
type Blueprint = [string, Tactic, Arm, string, number, number];
const legions: Blueprint[][] = [
  [
    ["Riffwache", "Wache", "Speer", "SDW", 6, 5],
    ["Sprühgeist", "Flug", "Stab", "WZF", 5, 6],
    ["Gischtspringer", "Sprung", "Säbel", "DHS", 1, 2],
    ["Perlenfischer", "Distanz", "Bogen", "ARZ", 2, 3],
    ["Treibholzriese", "Jagd", "Axt", "HTD", 3, 5],
    ["Muschelritter", "Wache", "Axt", "HHW", 6, 2],
    ["Korallenschützin", "Distanz", "Bogen", "FZB", 5, 4],
    ["Sichelmöwe", "Flug", "Säbel", "RDK", 4, 6],
    ["Sogrufer", "Distanz", "Stab", "WWB", 3, 1],
    ["Schuppenjäger", "Jagd", "Speer", "SSD", 2, 0],
    ["Quellnymphe", "Flug", "Bogen", "AFW", 0, 1],
    ["Moospanzer", "Wache", "Säbel", "TDS", 6, 0],
    ["Grottenkröte", "Sprung", "Axt", "AHD", 4, 5],
    ["Flossenläufer", "Jagd", "Säbel", "DTS", 5, 3],
    ["Nebelhüter", "Wache", "Stab", "KWS", 1, 4],
    ["Strudelschwinge", "Flug", "Speer", "DRF", 2, 6],
    ["Tiefenangler", "Distanz", "Speer", "RWS", 1, 3],
    ["Kiesbrecher", "Sprung", "Stab", "BKA", 0, 2],
    ["Algenhexe", "Jagd", "Stab", "WTD", 3, 6],
    ["Brunnenvogt", "Wache", "Speer", "SFWB", 6, 4],
  ],
  [
    ["Torlanze", "Wache", "Speer", "STS", 6, 1],
    ["Schanzschütze", "Distanz", "Bogen", "ZZF", 5, 0],
    ["Kettenhund", "Jagd", "Säbel", "DDS", 1, 4],
    ["Ölwerfer", "Distanz", "Axt", "AAF", 4, 6],
    ["Turmfalke", "Flug", "Bogen", "ZDA", 2, 5],
    ["Blockrichter", "Wache", "Axt", "THH", 6, 3],
    ["Pulvermeister", "Sprung", "Stab", "KAF", 3, 2],
    ["Sturmreiter", "Jagd", "Speer", "DSH", 0, 6],
    ["Brandmönch", "Distanz", "Stab", "BFA", 1, 3],
    ["Zinnenläufer", "Sprung", "Säbel", "HTS", 5, 2],
    ["Bannerherr", "Wache", "Stab", "SKB", 4, 1],
    ["Eisenkrähe", "Flug", "Axt", "RDH", 2, 3],
    ["Fahnendieb", "Sprung", "Bogen", "TFZ", 0, 4],
    ["Hofduellant", "Jagd", "Säbel", "STDS", 5, 1],
    ["Belagerer", "Wache", "Bogen", "FSA", 6, 5],
    ["Burgfledermaus", "Flug", "Speer", "ZDR", 3, 0],
    ["Essewächter", "Wache", "Säbel", "HFK", 4, 2],
    ["Kugelschmied", "Distanz", "Speer", "ZAZR", 2, 1],
    ["Wallbrecher", "Jagd", "Axt", "DHDH", 0, 5],
    ["Kastellanin", "Wache", "Axt", "HBDS", 6, 4],
  ],
  [
    ["Gruftknecht", "Jagd", "Speer", "SSW", 5, 1],
    ["Knochenorakel", "Distanz", "Stab", "BWR", 3, 4],
    ["Grabplatte", "Wache", "Axt", "KHT", 6, 2],
    ["Sargspinne", "Sprung", "Säbel", "TDD", 4, 3],
    ["Kerzengeist", "Flug", "Stab", "RKB", 2, 6],
    ["Seelenhirt", "Wache", "Speer", "SRS", 0, 5],
    ["Madenkönigin", "Distanz", "Bogen", "AWF", 1, 2],
    ["Leichenschnitter", "Jagd", "Säbel", "HDTW", 5, 4],
    ["Schädelkauz", "Flug", "Bogen", "FFR", 2, 1],
    ["Knochensammler", "Sprung", "Axt", "DHK", 3, 0],
    ["Urnenträger", "Wache", "Stab", "ABH", 6, 3],
    ["Stille Schwester", "Distanz", "Säbel", "RRT", 1, 6],
    ["Schattenpfähler", "Sprung", "Speer", "TSSB", 4, 0],
    ["Blutegel", "Jagd", "Stab", "DKW", 0, 2],
    ["Rabenmaske", "Flug", "Säbel", "DRDR", 5, 3],
    ["Totenglocke", "Wache", "Säbel", "WHK", 6, 0],
    ["Sargnagler", "Distanz", "Axt", "ARAB", 3, 5],
    ["Kryptaluchs", "Sprung", "Bogen", "DZFW", 1, 4],
    ["Ascheengel", "Flug", "Axt", "KBDH", 2, 5],
    ["Letzte Schwelle", "Wache", "Speer", "TSKRD", 6, 1],
  ],
];
const generals: Blueprint[] = [
  ["Nerith", "Flug", "Speer", "WF", 5, 3],
  ["Vargan", "Wache", "Axt", "DH", 6, 2],
  ["Syr", "Distanz", "Stab", "BR", 4, 5],
];
const escalation = [
  ["WWR", "KDBW"],
  ["HDA", "DHKF"],
  ["BRK", "BFKR"],
];
const sentinel: Blueprint = ["Eidwache", "Wache", "Speer", "SDZ", 1, 2];
styles.push(
  { wind: 0.05, cost: 6, rest: 0.19, damage: [3, 3, 5], reach: [30, 31, 37] },
  { wind: 0.34, cost: 25, rest: 0.74, damage: [14, 21], reach: [48, 53] },
  { wind: 0.14, cost: 13, rest: 0.41, damage: [5, 7], reach: [86, 94] },
  { wind: 0.115, cost: 11, rest: 0.32, damage: [5, 6, 9], reach: [61, 63, 69] },
  { wind: 0.18, cost: 13, rest: 0.44, damage: [7, 8], reach: [] },
  { wind: 0.09, cost: 11, rest: 0.36, damage: [3, 4], reach: [32, 35] },
);
const arts = [
  "Wirbelschnitt",
  "Erdbeben",
  "Kettenwirbel",
  "Durchbruch",
  "Splitterbolzen",
  "Spiegelböe",
];
