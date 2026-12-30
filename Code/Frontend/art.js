function sky(l, title) {
  if (view !== (title ? "title" : `${l}/${n}`)) landscape(l, title);
  c.drawImage(backdrop.canvas, 0, 0, 480, 270);
  flock(l, time);
  if (title)
    for (let x = 0; x < 480; x += 9)
      if (x < 165 || x > 315) tuft(x, 197, 1.25 + sin(x) * 0.45, realms[l][4], time);
  weather(l, time);
  if (title) box(0, 205, 480, 65, "#04061766");
}
function monster(e, l, big) {
  const focus =
    players[0].dead || (!players[1].dead && abs(players[1].x - e.x) < abs(players[0].x - e.x))
      ? players[1]
      : players[0];
  creature(e, l, big, focus.x < e.x ? -1 : 1);
  c.save();
  c.translate(e.x, e.y);
  if (big) c.scale(2, 2);
  if (e.flash > 0) {
    const radius = 3 + (0.1 - e.flash) * 124;
    ring(0, -10, radius, "#fffce7", 0.9);
    for (let i = 0; i < 7; i++) {
      let a = (i * PI * 2) / 7 + 0.12;
      line(
        radius * cos(a),
        -10 + radius * sin(a),
        (radius + 5) * cos(a),
        -10 + (radius + 5) * sin(a),
        gold,
        1.2,
      );
    }
  }
  c.restore();
}
const shade = document.createElement("canvas");
shade.width = 480;
shade.height = 270;
function lighting() {
  c = shade.getContext("2d");
  c.clearRect(0, 0, 480, 270);
  box(0, 0, 480, 270, "#02051b58");
  c.globalCompositeOperation = "destination-out";
  for (let p of players)
    if (!p.dead)
      glow(p.x + p.dir * 18, p.y - 18, level === 10 ? 105 + 42 * sin(age * 3) : 156, "#ffffffff");
  if (room.rest || !n || n === 8) glow(44, room.platforms[0].y, 81, "#ffffffff");
  c.globalCompositeOperation = "source-over";
  c = ctx;
  c.drawImage(shade, 0, 0);
}
function terrain() {
  stonework(room.platforms, level, n);
  for (const a of room.traps) spikes(a.x, a.y);
  if (!n || room.rest || n === 8) fire(42, room.platforms[0].y - 2);
  if (!level && n === 2 && players[0].weapon < 0) {
    swordInStone(58, room.platforms[0].y);
  }
  if (!boss) {
    const y = room.platforms[4].y,
      locked = room.foes.length || (room.lock && !room.open);
    doorway(444, y, locked, time);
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
  c.font = "600 7.3px system-ui, sans-serif";
  c.textAlign = "center";
  let w = c.measureText(msg).width + 14;
  polygon(
    "#040a20ed",
    x - w / 2 - 5,
    y - 3,
    x - w / 2,
    y - 10,
    x + w / 2,
    y - 10,
    x + w / 2 + 5,
    y - 3,
    x + w / 2,
    y + 4,
    x - w / 2,
    y + 4,
  );
  line(x - w / 2, y + 4, x + w / 2, y + 4, color + "75", 0.5);
  c.fillStyle = color;
  c.fillText(msg, x, y);
}
function render() {
  if (mode === "menu" || mode === "help" || mode === "save") {
    sky(0, true);
    fire(240, 197, 1.55);
    for (let id of [0, 1]) {
      let x = 175 + 130 * id;
      glow(x, 166, 43, (id ? blue : red) + "4b");
      hero({ x, y: 197, id, dir: id ? -1 : 1, ground: true, vx: 0 }, 3.55, true);
    }
    return;
  }
  c.save();
  c.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));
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
      polygon(col, x - 3, y - 1, x, y - 4, x + 3, y - 1, x, y + 2);
    }
  }
  for (let s of shots) {
    if (s.kind === "bolt") {
      lightning(s.x, s.r, s.life);
      continue;
    }
    glow(s.x, s.y, s.r * 3, s.color + "af");
    disc(s.x, s.y, s.r, s.color);
    disc(s.x, s.y, s.r / 2, "#fffddf");
  }
  for (let f of particles) {
    const size = f.size * Math.min(1, f.t * 6);
    line(f.x, f.y, f.x - f.vx * 0.032, f.y - f.vy * 0.032, f.col, size * 0.6);
    glow(f.x, f.y, size * 2.3, f.col + "83");
  }
  c.restore();
  const [a, b] = players;
  let info = (p) =>
    (p.id ? "Frost" : "Glut") +
    " <strong>" +
    (p.dead ? Math.ceil(p.dead) + " s" : "♥".repeat(p.hp) + "♡".repeat(5 - p.hp)) +
    "</strong><br>" +
    (weapons[p.weapon] || "Unbewaffnet");
  let html =
    "<b>" +
    info(a) +
    "</b><span>" +
    realms[level][0] +
    "<br>" +
    (boss ? realms[level][7] : room.end ? "Epilog" : "Raum " + (n + 1) + " / 17") +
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
