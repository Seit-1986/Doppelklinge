// Die lokalen Maße entsprechen dem Nahkampfbereich. Blick und Gang beeinflussen
// nur die Darstellung, nicht den Angriff der Wächter.
interface Creature {
  x: number;
  y: number;
  flash?: number;
  phase: number;
}
const charcoal = "#090e18";
function beast(
  winter: boolean,
  crowned: boolean,
  t: number,
  light: string,
  tone: string,
) {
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
      if (far > 0) line(knee + 0.6, -5 + y, x + 0.6, y - 1, tone, 0.65);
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
    const x = -6 + i * 1.3,
      y = -11 - i * 0.24;
    polygon(i % 2 ? tone : fur, x, y, x - 2, y - 1.4, x + 2.8, y, x + 2, y + 3);
  }
  if (crowned) {
    for (const d of [-1, 1]) {
      const a = 5 + d * 4;
      line(6, -14, a, -20, "#a08a6c", 1.6);
      line(a, -20, a + d * 4, -26, light, 1);
      for (let j = 0; j < 3; j++) {
        const x = a + d * j * 1.3;
        polygon(
          light,
          x - 0.4,
          -19 - j * 2,
          x - 1,
          -24 - j * 2,
          x + 0.6,
          -20 - j * 2,
        );
      }
    }
  }
  polygon(
    charcoal,
    1,
    -10,
    4,
    -15,
    2,
    -20,
    7,
    -16,
    10,
    -18,
    11,
    -13,
    15,
    -11,
    13,
    -8,
    8,
    -9,
    6,
    -5,
  );
  polygon(
    fur,
    1,
    -12,
    4,
    -14,
    3,
    -19,
    7,
    -15,
    10,
    -15,
    10,
    -12,
    14,
    -11,
    13,
    -10,
    6,
    -12,
    5,
    -8,
  );
  line(9, -10, 13, -9, "#eacc9c", 0.5);
  glow(9, -13, 4, "#ff631ec3");
  line(7.7, -13.6, 10, -13, "#ffdd6b", 0.84);
}
function wings(l: number, t: number, light: string, tone: string) {
  const feathered = l === 7;
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    c.translate(3, -12);
    c.rotate(sin(t) * 0.54);
    const skin = wash(-12, 7, light, tone, charcoal);
    polygon(skin, 0, 1, 7, -10, 19, -6, 15, -4, 9, 2, 4, 6);
    for (let i = 0; i < 8; i++) {
      const x = 20 - i * 1.94,
        y = i * 1.61 - 5 + 2 * cos(t);
      if (feathered) {
        polygon(skin, 5, -7, 9, -7, x + 2, y - 0.9, x, y, x - 2, y - 0.2);
        line(7, -7, x, y, "#060a169f", 0.54);
      } else {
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
function shell(l: number, t: number, light: string, tone: string) {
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
        polygon(
          light,
          x,
          y - 1.4,
          x + 4,
          y,
          x + 4,
          y + 5,
          x + 2,
          y + 2,
          x,
          y + 1,
        );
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
      polygon(
        molten,
        -4,
        0,
        -4,
        -5,
        -2,
        -9,
        -2,
        -4,
        1,
        -5,
        4,
        -10,
        4,
        -4,
        2,
        0,
      );
    } else {
      const y = sin(t + d) * 1.8;
      line(4, -12, 9, -9 + y, charcoal, 4);
      box(7, -14 + y, 5, 11, charcoal);
      for (let i = 0; i < 4; i++) box(7, -14 + i * 2.8 + y, 5, 2.1, molten);
      disc(9.5, -12 + y, 1, gold);
      box(1, -5, 5, 5, charcoal);
      line(1, -2, 6, -2, light, 0.7);
    }
    c.restore();
  }
}
function creature(e: Creature, l: number, big: boolean, direction: number) {
  const [, , , tone, rim] = realms[l];
  const light = (e.flash ?? 0) > 0 ? "#ffffff" : rim;
  const t = time * (big ? 3.2 : 5.6) + e.phase;
  c.save();
  c.translate(e.x, e.y);
  if (big) c.scale(2, 2);
  c.save();
  c.scale(1, 0.2);
  glow(0, 0, 13, "#010716be");
  c.restore();
  glow(0, -11, 20, light + "51");
  if (l === 0 || l === 6) {
    c.scale(direction, 1);
    beast(l === 6, big, t, light, tone);
  } else if (l === 3 || l === 9) {
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + t * 0.2;
      c.save();
      c.translate(10 * cos(a), -11 + 10 * sin(a));
      c.rotate(a);
      polygon(
        wash(-3, 3, light, tone, charcoal),
        -2,
        0,
        1,
        -3,
        l === 9 ? 7 : 3,
        0,
        1,
        3,
      );
      line(-1, 0, 2, 0, light, 0.58);
      c.restore();
    }
    disc(0, -11, 9, wash(-20, -2, light, tone, charcoal, tone));
    ring(0, -11, 6.4, light, 0.56);
    disc(0, -11, 5.8, charcoal);
    glow(sin(t) * 2, -11, 6, "#ff4771f0");
    disc(sin(t) * 2, -11, 1.7, "#fffccb");
  } else if (l === 5) {
    for (let i = -4; i <= 4; i++) {
      const x = i * 1.7;
      c.beginPath();
      c.moveTo(x, -10);
      c.bezierCurveTo(
        x + sin(t) * 5,
        -6,
        x - cos(t + i) * 6,
        -2,
        x + sin(t + i) * 4,
        3 - abs(i),
      );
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
  } else {
    if (l === 1 || l === 7 || l === 8) wings(l, t, light, tone);
    if (l === 2 || l === 4) shell(l, t, light, tone);
    const plate = wash(-19, -3, light, tone, charcoal, tone);
    if (l >= 10) {
      for (let i = -3; i <= 3; i++)
        polygon(
          plate,
          i,
          -16,
          i + 3,
          -14,
          i * 3 + sin(t + i),
          1 - abs(i),
          i * 3 - 3,
          -4,
        );
      line(10, -22, 10, 0, gold, 1);
      ring(10, -21, 3.3, gold, 0.78);
      glow(10, -21, 6, light + "99");
      if (l === 11) ring(0, -14, 12, gold, 0.68);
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
    if (l === 7) polygon(gold, -1.6, -11, 0, -12, 1.6, -11, 0, -6);
    if (big) {
      polygon(
        wash(-24, -16, light, "#b78646", gold),
        -7,
        -22,
        -3,
        -18,
        0,
        -25,
        3,
        -18,
        7,
        -22,
        5,
        -16,
        0,
        -15,
        -5,
        -16,
      );
      disc(0, -18, 1, tone);
    }
  }
  c.restore();
}

// Dieselbe Hand mit ausgerüsteter Waffe wird nach einem Treffer separat animiert.
function gauntlet(arm: Arm, rim: string) {
  const steel = wash(-4, 4, "#fff6d8", "#62748a", "#151824", rim);
  if (arm === "Speer") {
    line(-8, 0, 20, 0, "#80533b", 1.65);
    line(-8, -0.6, 20, -0.6, gold, 0.3);
    polygon(steel, 14, 0, 18, -2, 26, 0, 18, 2);
    line(16, 0, 26, 0, "#ffffff", 0.4);
  } else if (arm === "Axt") {
    line(-3, 3, 11, -11, "#84623b", 2);
    polygon(steel, 6, -13, 15, -9, 17, -4, 12, 1, 11, -5, 4, -9);
    line(12, 1, 17, -4, rim, 1);
  } else if (arm === "Stab") {
    line(-2, 10, 3, -12, gold, 1.3);
    ring(4, -14, 3.8, gold, 0.66);
    glow(4, -14, 10, rim + "bd");
    disc(4, -14, 2, rim);
  } else if (arm === "Bogen") {
    c.beginPath();
    c.moveTo(-2, -11);
    c.quadraticCurveTo(9, 0, -2, 11);
    c.strokeStyle = gold;
    c.lineWidth = 1.5;
    c.stroke();
    for (const d of [-1, 1]) line(-2, d * 11, -5, 0, "#fff3d4", 0.35);
    line(-6, 0, 10, 0, rim, 0.8);
  } else {
    polygon(steel, -2, 1, 13, -5, 18, -11, 15, -3, 1, 2);
    line(2, 2, 15, -3, rim, 0.55);
  }
  disc(0, 0, 2.4, charcoal);
  disc(0.5, -0.35, 1.8, steel);
  for (let i = 0; i < 3; i++) line(-0.5 + i, -1, -0.5 + i, 0.6, charcoal, 0.28);
}
function warrior(e: Enemy) {
  const [, role, arm] = e.profile!;
  const boss = e.kind === 3,
    size = boss ? 2.36 : 1;
  const [, ink, , stone, hue] = realms[biomes[e.b]];
  const rim = e.flash > 0 ? "#ffffff" : e.stagger > 0 ? gold : hue;
  const t = time * 4 + e.phase,
    height = role === "Wache" ? 29 : role === "Sprung" ? 21 : 26;
  const metal = wash(-height, 0, rim, stone, "#0a0a13", "#485167", charcoal);
  c.save();
  c.translate(e.x, e.y);
  c.scale(e.facing * size, size);
  if (boss) {
    glow(0, -17, 48, rim + "8c");
    for (let i = 0; i < e.stage; i++) {
      ring(0, -18, 18 + i * 4, rim, 0.26);
      for (let j = 0; j < 7; j++) {
        const a = t * 0.3 * (i % 2 ? -1 : 1) + (j * PI * 2) / 7,
          r = 18 + i * 4;
        disc(cos(a) * r, -18 + sin(a) * r, 1, rim);
        line(
          cos(a) * r,
          -18 + sin(a) * r,
          cos(a) * (r + 4),
          -18 + sin(a) * (r + 4),
          gold,
          0.36,
        );
      }
    }
    if (e.b === 5)
      for (let j = 0; j < 8; j++) {
        c.beginPath();
        c.moveTo(-3, -16);
        c.bezierCurveTo(-31, -41, -13 + j * 3, 6, -27 - j, 3 + 6 * sin(j + t));
        c.strokeStyle = j % 2 ? stone : rim;
        c.lineWidth = j % 2 ? 2 : 0.55;
        c.stroke();
      }
    if (e.b === 6)
      for (let j = 0; j < 6; j++)
        polygon(metal, -4, -14, -12 - j * 2, -36 + 3 * j, -9, -9);
    if (e.b === 7)
      for (let d of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const x = d * (11 + 3 * i),
            y = -12 - 12 * sin(i + t);
          disc(x, y, 3, "#ccc6b8");
          for (const k of [-1, 1]) disc(x + k, y, 0.8, ink);
        }
  }
  if (role === "Flug") wings(6, t, rim, stone);
  if (role === "Distanz")
    polygon(metal, -4, -21, -14, -4 + sin(t) * 2, -8, -6, -5, 0, 4, -13);
  for (const d of [-1, 1]) {
    const knee = d * 4 + 2 * sin(t);
    line(d, -10, knee, -5, ink, 4);
    line(knee, -5, 4 * d, 0, "#070813", 3.3);
    line(knee, -5, 4 * d, 0, "#697078", 0.55);
    if (role === "Sprung")
      polygon(metal, knee, -3, d * 10, -13, d * 7, -5, d * 5, 0);
  }
  if (e.stagger > 0 || e.severed) c.rotate(e.lunge > 0 ? 0.48 : 0.22);
  const w = role === "Wache" ? 8 : role === "Jagd" ? 6 : 4.7;
  polygon(
    metal,
    -w,
    -height + 7,
    1,
    -height + 3,
    w,
    -height + 9,
    4,
    -9,
    7,
    -4,
    -6,
    -5,
    -4,
    -10,
  );
  for (let i = 0; i < 4; i++) {
    const y = -15 + i * 2.35;
    polygon(
      i % 2 ? ink : stone,
      -5,
      y,
      1,
      y + 1.6,
      5,
      y - 1,
      4,
      y + 1,
      1,
      y + 3,
      -5,
      y + 2,
    );
    line(-5, y, 1, y + 1.6, rim + "96", 0.46);
  }
  c.translate(0, -height + 4);
  if (e.b === 5)
    for (let j = 0; j < 5; j++)
      polygon(metal, -3, -2, -10 + j, -10 + j * 3, -4, 4);
  if (e.b === 6) polygon("#952127", 1, -2, 0, -9, -13, -5 + sin(t), -5, -4);
  if (e.b === 7) polygon(ink, -8, 8, -4, -6, 1, -8, 6, -4, 4, 8);
  const crown = boss ? 5 : (e.type % 4) + 1;
  for (let j = 0; j < crown; j++)
    polygon(metal, j * 2 - 5, 0, j * 2 - 6, -6 - 3 * cos(j), j * 2 - 2, 0);
  polygon(
    e.b === 7 ? "#d8cbb8" : metal,
    -5,
    0,
    -2,
    -4,
    4,
    -3,
    6,
    1,
    2,
    6,
    -4,
    4,
  );
  line(-1, 0, 5, 1, charcoal, 2);
  line(1, 0, 5, 1, rim, 0.8);
  glow(3, 0, 6, rim + "8c");
  c.translate(0, height - 4);
  if (e.severed) disc(4, -14, 1.9, "#b5152e");
  else {
    const dx = e.lunge > 0 ? 12 : e.cool < 0.4 ? 4 : 8;
    line(3, -15, dx, -12, metal, 3.5);
    c.save();
    c.translate(dx, -12);
    c.rotate(e.lunge > 0 ? 0.27 : e.cool < 0.4 ? -0.85 : -0.14);
    gauntlet(arm, rim);
    c.restore();
  }
  if (e.shielding) {
    const edge = e.deflect > 0 ? "#ffffff" : gold;
    polygon(edge, 4, -19, 10, -22, 16, -18, 15, -8, 10, -3, 4, -8);
    polygon(metal, 5, -18, 10, -21, 15, -18, 14, -9, 10, -4, 5, -9);
    ring(10, -13, 3, edge);
    disc(10, -13, 1.5, edge);
    if (e.deflect > 0) glow(13, -13, 19, "#fff2bfe5");
  }
  c.restore();
  const y = e.y - size * (height + 12);
  if (!boss) {
    box(e.x - 12, y, 24, 1.6, charcoal);
    box(e.x - 12, y, (24 * e.life) / e.max, 1.6, rim);
  }
  if (e.stagger > 0 || e.deflect > 0 || e.cool < 0.4)
    label(
      e.stagger > 0 ? "✦" : e.deflect > 0 ? "Block" : "!",
      e.x,
      y - 6,
      e.cool < 0.4 ? red : gold,
    );
}
