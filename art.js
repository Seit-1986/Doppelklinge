const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
let c = ctx,
  time = 0;
const { sin, cos, PI, abs, floor } = Math;
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}
function disc(x, y, r, color) {
  for (let j = -floor(r); j <= r; j++) {
    let w = Math.round(Math.sqrt(r * r - j * j));
    box(x - w, y + j, 2 * w + 1, 1, color);
  }
}
function glow(x, y, r, col) {
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col.slice(0, 7) + "00");
  box(x - r, y - r, r * 2, r * 2, g);
}
function line(x, y, a, b, col, w = 1) {
  let n = Math.max(abs(a - x), abs(b - y), 1);
  for (let i = 0; i <= n; i++)
    box(x + ((a - x) * i) / n, y + ((b - y) * i) / n, w, w, col);
}
function rng(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function pine(x, y, h, col, r) {
  box(x - 1, y - h, 3, h, col);
  for (let j = 3; j < h * 0.88; j += 2) {
    let w = j * (0.09 + r() * 0.13);
    line(x, y - h + j, x - w, y - h + j + w * 0.8, col, 2);
    line(x, y - h + j, x + w, y - h + j + w * 0.8, col, 2);
  }
}
const backdrop = document.createElement("canvas");
backdrop.width = 480;
backdrop.height = 270;
function landscape(l, title = false) {
  c = backdrop.getContext("2d");
  const [, sky, haze, rock, light] = realms[l],
    r = rng(113 + l);
  let g = c.createLinearGradient(0, 0, 0, 200);
  g.addColorStop(0, "#06091f");
  g.addColorStop(0.35, sky);
  g.addColorStop(0.98, haze);
  box(0, 0, 480, 270, g);
  for (let i = 0; i < 330; i++)
    box(r() * 480, r() * 140, 1, 1, r() < 0.25 ? "#fff4c9" : "#b0eaff66");
  let mx = title ? 87 : 80 + l * 24,
    my = title ? 112 : 91;
  glow(mx, my, 100, light + "88");
  glow(mx, my, 55, "#ffffe877");
  disc(mx, my, 25, "#fff6cb");
  for (let j = 0; j < 25; j++)
    disc(mx + r() * 30 - 15, my + r() * 30 - 15, r() * 5, "#e1bd9233");
  if ([3, 10].includes(l)) disc(mx + 8, my - 6, 23, sky);
  for (let i = 0; i < 85; i++) {
    let x = r() * 480,
      y = 92 + r() * 83;
    for (let k = 0; k < 8; k++)
      box(x + r() * 46, y + r() * 6, r() * 38, 1 + r() * 2, "#b1e6fe15");
  }
  function tower(x, y, w, h) {
    box(x, y, w, h, rock);
    box(x, y, 2, h, haze);
    box(x - 2, y, w + 4, 3, sky);
    for (let j = 0; j < w * 1.6; j++) {
      let a = j * 0.4;
      box(x + w / 2 - a, y - w * 1.6 + j, 1 + 2 * a, 1, sky);
    }
    box(x + w / 2, y - w * 1.6 - 7, 1, 9, sky);
    box(x + w / 2, y - w * 1.6 - 7, 6, 2, "#da5850");
    for (let j = 6; j < h; j += 10)
      for (let k = 3; k < w - 2; k += 5)
        box(x + k, y + j, 2, 4, r() < 0.38 ? gold : sky);
  }
  for (let layer = 0; layer < 3; layer++) {
    let col = [rock + "91", rock, sky][layer],
      h = 0;
    for (let x = 0; x < 480; x++) {
      h = h * 0.93 + r() * 4 - 2;
      let y =
        150 +
        layer * 25 +
        sin(x * 0.037 + layer) * 13 +
        sin(x * 0.093) * 5 +
        h -
        abs(x - 240) * 0.12;
      box(x, y, 1, 270 - y, col);
      if (layer === 1 && x % 4 === 0) {
        if ([2, 5, 11].includes(l)) {
          let a = r() * 60;
          box(x, y - a, 9, a + 10, col);
          box(x, y - a, 7, 2, light);
        } else if ([3, 9].includes(l)) line(x, y, x + 12, y - r() * 52, col, 6);
        else if (l !== 4) pine(x, y + 5, 10 + r() * 28, col, r);
      }
    }
    if (!layer) {
      if ([0, 1, 5, 10, 11, 12].includes(l)) {
        for (let [x, y, w] of [
          [342, 139, 61],
          [355, 117, 15],
          [384, 110, 14],
          [368, 95, 16],
          [334, 127, 11],
          [404, 124, 11],
          [350, 133, 12],
          [379, 132, 12],
        ])
          tower(x, y, w, 195 - y);
      } else if (l === 4 || l === 8) {
        for (let j = 0; j < 95; j++) box(350 - j, 81 + j, j * 2 + 19, 1, rock);
        glow(360, 80, 40, light + "99");
      } else if (l === 2) {
        for (let x = 310; x < 435; x += 24) {
          box(x, 90 + (x % 40), 12, 100, rock);
          box(x - 2, 90 + (x % 40), 16, 5, gold);
        }
      }
    }
    glow(235, 178 + layer * 23, 140, haze + "99");
  }
  for (let i = 0; i < 28; i++) {
    let side = i % 2,
      x = r() * 90;
    if ([0, 1, 6, 7, 12].includes(l))
      pine(side ? 480 - x : x, 237, 80 + r() * 129 - x, "#070e23", r);
    else box(side ? 480 - x : x, 139 + r() * 76, 22, 148, "#070e2388");
  }
  if (title) {
    for (let x = 0; x < 480; x++) {
      let y = 199 + Math.max(0, abs(240 - x) - 85) * 0.35 + r() * 3;
      box(x, y, 1, 90, "#080d21");
      box(x, y - 2, 1, r() * 6, rock);
      box(x, y - 3, 1, r() * 2, light);
    }
    for (let i = 0; i < 550; i++)
      box(r() * 480, 204 + r() * 65, 2 + r() * 13, 1 + r() * 3, "#1b304942");
  }
  c = ctx;
}
function sky(l, title) {
  c.drawImage(backdrop, 0, 0);
  const rain = l === 1 || l === 7;
  for (let j = 0; j < 86; j++) {
    let x = (j * 73 + time * (rain ? 53 : 5) + sin(time + j) * 6) % 490,
      y = (j * 37 + time * (rain ? 160 : l === 6 ? 21 : -6)) % 270;
    if (y < 0) y += 270;
    if (rain) line(x, y, x - 3, y + 8, "#b5ebff70");
    else if (l === 6) box(x, y, 2, 2, "#ffffffaa");
    else if (j % 3 === 0) {
      glow(x, y, 5, realms[l][4] + "55");
      box(x, y, 1, 1, gold);
    } else if (y < 139 && sin(j + time * 2) > 0.72) {
      box(x - 1, y, 3, 1, "#ffffff99");
      box(x, y - 1, 1, 3, "#ffffff99");
    }
  }
  if (l === 7 && sin(time * 2) > 0.993) box(0, 0, 480, 270, "#ffffff48");
  if (l === 4 || l === 8)
    for (let j = 0; j < 22; j++)
      box(0, 140 + j * 6 + sin(time + j) * 2, 480, 1, "#ffb23519");
  if (title) box(0, 205, 480, 65, "#04061766");
}
function fire(x, y, s = 1) {
  glow(x, y - 7 * s, 43 * s, "#ff771aa0");
  for (let j = 0; j < 22; j++) {
    let a = (time * 1.6 + j * 0.37) % 1;
    disc(
      x + sin(j * 3 + a * 5) * s * 4,
      y - a * s * 14,
      s * (1 - a) * 3,
      j % 2 ? "#ff5926" : "#ffb226",
    );
    box(x + sin(j + a) * 9 * s, y - a * 24 * s, 1, 1, gold);
  }
  disc(x, y - 3 * s, 3 * s, "#fff2a1");
  for (let j = -6; j <= 6; j += 4) disc(x + j * s, y, s * 2, "#463445");
}
function hero(p, s = 1, title = false) {
  const { x, y, id, dir } = p,
    a = id ? blue : red,
    b = id ? "#1470bf" : "#ae193d",
    ink = "#080b21";
  if (p.dead) return;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(dir * s, s);
  if (p.inv > 0 && sin(time * 32) > 0) c.globalAlpha = 0.5;
  const run = abs(p.vx) > 9,
    step = run ? sin(time * 18) * 2 : 0;
  for (let i of [-1, 1]) {
    box(i * 3 - 2 + step * i, -6, 4, 6, ink);
    box(i * 3 - 1 + step * i, -4, 3, 2, "#75839e");
  }
  c.translate(0, p.ground ? Math.round(sin(time * 4)) : -1);
  for (let j = 0; j < 16; j++) {
    let h = -14 + sin(j * 0.45 + time * 5) * 1.5 + j * 0.29;
    box(-4 - j, h, 1, 5 - j * 0.26, b);
    box(-4 - j, h, 1, 1, a);
  }
  box(-5, -14, 10, 10, ink);
  box(-3, -12, 6, 6, "#536582");
  box(-2, -12, 5, 3, "#b7d5e0");
  box(-4, -7, 8, 2, "#603935");
  box(1, -7, 2, 2, gold);
  box(-6, -21, 12, 9, ink);
  box(-4, -23, 8, 2, ink);
  box(-5, -20, 10, 6, "#748ba6");
  box(-3, -22, 7, 3, "#aec7d2");
  box(-1, -21, 6, 6, "#e1edf0");
  box(-1, -18, 7, 3, ink);
  box(1, -18, 4, 1, a);
  box(4, -17, 1, 4, "#e6d9ba");
  box(-5, -14, 9, 2, a);
  for (let j = 0; j < 9; j++)
    box(
      -j,
      -24 + sin(j * 0.57 + time * 4) - j * 0.12,
      2,
      2 + j * 0.24,
      j < 5 ? a : b,
    );
  box(-6, -12, 4, 4, "#abb8c4");
  box(-6, -12, 4, 1, "#fff1c8");
  if (p.guard) {
    box(5, -16, 4, 15, gold);
    box(5, -14, 3, 11, b);
  } else if (title || p.weapon >= 0) {
    c.save();
    c.translate(5, -9);
    c.rotate(title ? -0.98 : p.swing > 0 ? -0.44 + p.swing * 6 : 0.65);
    if (p.weapon === 2) {
      box(0, -2, 14, 4, ink);
      box(1, -2, 12, 2, "#bbc7ce");
      box(12, -2, 2, 4, gold);
    } else {
      let spear = p.weapon === 1,
        L = spear ? 32 : 17;
      box(0, -1, L, 2, spear ? "#be854f" : "#a2cde3");
      box(L - 5, -1, 6, 2, "#fff8df");
      if (!spear) {
        box(2, -4, 2, 8, gold);
        box(4, -1, L - 4, 1, "#fffef1");
      }
    }
    c.restore();
  }
  box(4, -10, 3, 3, "#dfba8a");
  c.restore();
}
function monster(e, l, big) {
  const r = realms[l],
    light = e.flash > 0 ? "#ffffff" : r[4],
    dark = "#100c24",
    tone = r[3],
    hot = "#ff494c";
  c.save();
  c.translate(Math.round(e.x), Math.round(e.y));
  if (big) c.scale(2, 2);
  let t = time * 5;
  glow(0, -10, 19, light + "47");
  // silhouettes and armaments
  for (let d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    let wing = sin(t) * 4;
    switch (l) {
      case 0:
      case 6:
        line(4, -13, 10, -22, light, 2);
        line(7, -17, 14, -19, light);
        line(8, -18, 7, -24, light);
        if (l === 6) line(3, -10, 14, -5, light, 3);
        break;
      case 1:
      case 7:
      case 8:
        for (let i = 0; i < 10; i++)
          line(
            4,
            -9,
            10 + i,
            -22 + wing + i * (l === 8 ? 1.7 : 1),
            i % 4 ? tone : light,
          );
        if (l === 1)
          for (let k = 0; k < 6; k++)
            disc(8 + k * 2, -6 + sin(t + k) * 2, k === 5 ? 3 : 1, light);
        if (l === 7) line(10, -21, 14, 0, gold, 2);
        break;
      case 2:
        box(6, -14, 7, 12, dark);
        box(7, -12, 6, 6, light);
        box(8, -8, 4, 8 + wing, tone);
        break;
      case 3:
      case 9:
        for (let i = 0; i < 4; i++)
          disc(11 * cos(t + i), -10 + 12 * sin(t + i), l === 3 ? 2 : 3, light);
        break;
      case 4:
        for (let i = 0; i < 15; i++)
          disc(9 + sin(i * 0.23) * 5, -18 + i, 1, light);
        break;
      case 5:
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 14; i++)
            disc(3 + j * 3 + sin(t + i * 0.32 + j) * 3, -10 + i, 1, light);
        break;
      case 10:
        line(10, -20, 10, 0, gold);
        disc(10, -21, 4, light);
        disc(12, -22, 3, dark);
        break;
      case 11:
        for (let i = 0; i < 8; i++)
          line(
            0,
            -11,
            19 * cos(i * 0.4 + t * 0.2),
            -11 + 19 * sin(i * 0.4 + t * 0.2),
            gold,
          );
    }
    box(2, -5 + sin(t) * d, 4, 5, dark);
    c.restore();
  }
  disc(0, -10, 9, dark);
  disc(0, -11, 7, tone);
  if (l === 3 || l === 9) {
    disc(0, -10, 6, light);
    disc(0, -10, 3, dark);
    disc(sin(t) * 2, -10, 1, hot);
  } else {
    box(-7, -12, 14, 5, dark);
    for (let d of [-1, 1]) line(2 * d, -10, 5 * d, -11, hot, 2);
    if (big || l === 4) {
      box(-6, -18, 13, 3, light);
      for (let i = -1; i <= 1; i++) box(i * 5 - 1, -21, 3, 5, light);
    }
    if (l === 10 || l === 11)
      for (let j = 0; j < 7; j++) box(-6 - j / 2, -7 + j, 12 + j, 1, tone);
  }
  c.restore();
}
const shade = document.createElement("canvas");
shade.width = 480;
shade.height = 270;
function lighting() {
  c = shade.getContext("2d");
  c.clearRect(0, 0, 480, 270);
  box(0, 0, 480, 270, "#02051b80");
  c.globalCompositeOperation = "destination-out";
  for (let p of players)
    if (!p.dead)
      glow(
        p.x + p.dir * 18,
        p.y - 18,
        level === 10 ? 105 + 42 * sin(age * 3) : 156,
        "#ffffffff",
      );
  if (room.rest || !n || n === 8)
    glow(44, room.platforms[0].y, 81, "#ffffffff");
  c.globalCompositeOperation = "source-over";
  c = ctx;
  c.drawImage(shade, 0, 0);
}
function terrain() {
  const [, skyCol, , rock, light] = realms[level],
    rand = rng(n + 83);
  for (let f of room.platforms) {
    const { x, y, w } = f;
    box(x, y, w, 270 - y, "#080e23");
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < w - 9; i += 10) {
        box(x + i, y + j * 7, 9, 6, rand() > 0.42 ? rock : skyCol);
        box(x + i, y + j * 7, 8, 1, "#ffffff27");
        if (j === 3) box(x + i, y + j * 7, 9, rand() * 22, skyCol);
      }
    box(x, y, w, 3, light);
    for (let i = 0; i < w; i += 3) box(x + i, y - 1, 2, rand() * 6, light);
    if (level === 2)
      for (let i = 0; i < w - 9; i += 13)
        box(x + i + ((age * 20) % 9), y + 3, 5, 2, gold);
  }
  for (let a of room.traps) {
    glow(a.x, a.y, 20, "#ff453259");
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 11; j++)
        box(
          a.x + i * 7 - j * 0.29,
          a.y - 11 + j,
          1 + j * 0.53,
          1,
          j < 3 ? "#ffede3" : red,
        );
  }
  if (!n || room.rest || n === 8) fire(42, room.platforms[0].y - 2);
  if (!level && n === 2 && players[0].weapon < 0) {
    glow(58, room.platforms[0].y - 15, 24, "#ffbf49bb");
    box(57, room.platforms[0].y - 29, 3, 27, "#fffada");
    box(52, room.platforms[0].y - 23, 13, 3, gold);
  }
  if (!boss) {
    const y = room.platforms[4].y,
      locked = room.foes.length || (room.lock && !room.open);
    let col = locked ? "#ac8899" : gold;
    glow(444, y - 22, 44, col + "90");
    disc(444, y - 23, 16, col);
    disc(444, y - 23, 13, skyCol);
    box(428, y - 23, 33, 23, col);
    box(431, y - 23, 27, 23, skyCol);
    if (locked)
      for (let j = 0; j < 5; j++) box(432 + j * 6, y - 23, 2, 23, col);
    else {
      glow(444, y - 14, 22, "#ffbd55af");
      line(440, y - 23, 447, y - 17, gold, 2);
      line(447, y - 17, 440, y - 11, gold, 2);
    }
    if (room.end) fire(444, y);
    if (room.lock && !room.open)
      for (let p of players) {
        let f = room.platforms[p.id ? 3 : 1],
          col = p.id ? blue : red;
        glow(f.x + 18, f.y - 3, 21, col + "ad");
        box(f.x + 3, f.y - 4, 30, 5, col);
        label(p.id ? "↓" : "S", f.x + 18, f.y - 29, col);
        if (onRune(p)) box(f.x + 4, f.y - 6, 28, 2, "#ffffff");
      }
  }
}
function label(msg, x, y, color = gold) {
  c.font = "600 8px Plex, monospace";
  c.textAlign = "center";
  let w = c.measureText(msg).width + 14;
  box(x - w / 2, y - 9, w, 13, "#040a20e6");
  c.fillStyle = color;
  c.fillText(msg, x, y);
}
function render() {
  if (mode === "menu" || mode === "help" || mode === "save") {
    sky(0, true);
    fire(240, 197, 1.55);
    for (let id of [0, 1]) {
      let x = 193 + 94 * id;
      glow(x, 166, 43, (id ? blue : red) + "4b");
      hero({ x, y: 197, id, dir: id ? -1 : 1, ground: true, vx: 0 }, 2.4, true);
    }
    return;
  }
  c.save();
  c.translate(
    Math.round((Math.random() - 0.5) * shake),
    Math.round((Math.random() - 0.5) * shake),
  );
  sky(level);
  terrain();
  lighting();
  for (let e of targets()) if (e.life > 0) monster(e, level, !!boss);
  for (let p of players) {
    hero(p);
    if (!p.dead) {
      let x = p.x,
        y = p.y - 32,
        col = p.id ? blue : red;
      box(x - 3, y, 7, 1, col);
      box(x - 2, y + 1, 5, 1, col);
      box(x - 1, y + 2, 3, 1, col);
    }
  }
  for (let s of shots) {
    if (s.kind === "bolt") {
      box(s.x - s.r, 26, s.r * 2, 192, s.life > 0.24 ? "#ffdd7644" : "#fff893");
      continue;
    }
    glow(s.x, s.y, s.r * 3, s.color + "af");
    disc(s.x, s.y, s.r, s.color);
    disc(s.x, s.y, s.r / 2, "#fffddf");
  }
  for (let f of particles) {
    box(f.x, f.y, f.size, f.size, f.col);
    glow(f.x, f.y, 7, f.col + "75");
  }
  c.restore();
  const [a, b] = players;
  let info = (p) =>
    (p.id ? "Frost" : "Glut") +
    " <strong>" +
    (p.dead
      ? Math.ceil(p.dead) + " s"
      : "♥".repeat(p.hp) + "♡".repeat(5 - p.hp)) +
    "</strong><br>" +
    (weapons[p.weapon] || "Unbewaffnet");
  let html =
    "<b>" +
    info(a) +
    "</b><span>" +
    realms[level][0] +
    "<br>" +
    (boss
      ? realms[level][7]
      : room.end
        ? "Epilog"
        : "Raum " + (n + 1) + " / 17") +
    "</span><i>" +
    info(b) +
    "</i>";
  if (previous !== html) {
    $("hud").innerHTML = html;
    previous = html;
  }
  if (boss) {
    box(105, 245, 270, 5, "#301729");
    box(105, 245, (270 * Math.max(0, boss.life)) / boss.max, 5, red);
    if (boss.cool < 0.4) label("!", boss.x, boss.y - 55, red);
  } else {
    let tip = room.end
      ? "Zum letzten Feuer · W / ↑ halten"
      : !level && !n
        ? "A D + W   ·   ← → + ↑   ·   Beide zum Tor rechts"
        : !level && n === 1
          ? "Springt über die roten Spitzen"
          : ttl > 0
            ? notice
            : room.high && !room.open
              ? "Frost · ↑ zweimal zur hohen Rune   |   Glut · S halten"
              : room.lock && !room.open
                ? "Beide Runen halten · Glut S + Frost ↓"
                : room.foes.length
                  ? "Besiegt die Wächter · F + L"
                  : "Gemeinsam zum Tor rechts";
    label(tip, 240, 251);
  }
}
