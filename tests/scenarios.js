() => {
  function check(ok, msg) {
    if (!ok) throw new Error(msg);
  }
  const tick = (count) => {
    for (let i = 0; i < count; i++) {
      update(1 / 120);
      pressed.clear();
    }
  };
  loadRoom(0);
  const [a, b] = players;
  check(!room.foes.length && !room.traps.length && a.weapon === -1, "intro");
  loadRoom(1);
  check(room.traps.length && b.weapon === -1, "traps first");
  loadRoom(2);
  a.x = 55;
  tick(1);
  check(a.weapon === 0 && b.weapon === 0, "swords");
  a.x = 124;
  a.y = room.platforms[1].y;
  const e = room.foes[0];
  if (e) {
    a.x = e.x - 18;
    a.y = e.y;
    keys.add("KeyF");
    tick(1);
    keys.clear();
    check(e.life <= 0 && particles.length >= 70, "melee burst");
  }
  loadRoom(8);
  hurt(a, true);
  tick(350);
  check(a.dead > 0, "delay");
  tick(15);
  check(!a.dead && a.hp === 5 && a.x === b.x && a.vy < 0, "partner revival");
  loadRoom(10);
  hurt(b, true);
  hurt(a, true);
  tick(1);
  check(n === 8 && a.hp === 5 && b.hp === 5, "checkpoint");
  for (level = 0; level < 12; level++) {
    landscape(level);
    for (let i = 0; i < arena; i++) {
      loadRoom(i);
      tick(1);
      if (room.high) {
        let mid = room.platforms[2];
        spawn(b, mid.x + 65, mid.y);
        keys.add("ArrowRight");
        pressed.add("ArrowUp");
        tick(55);
        pressed.add("ArrowUp");
        tick(33);
        keys.clear();
        tick(210);
        check(
          b.ground && b.y === room.platforms[3].y,
          "high seal jump " + level + " " + i + " " + b.x + " " + b.y,
        );
      }
      if (room.lock) {
        for (let p of players) {
          let f = room.platforms[p.id ? 3 : 1];
          spawn(p, f.x + 18, f.y);
        }
        keys.add("KeyS");
        tick(1);
        check(!room.open, "single seal");
        keys.add("ArrowDown");
        tick(1);
        keys.clear();
        check(room.open, "both seals");
      }
    }
    check(room.rest && checkpoint === 15 && read().n === 15, "pre-arena save");
    a.x = 430;
    b.x = 456;
    tick(1);
    check(boss && n === 16, "enter arena");
    tick(220);
    render();
    check(boss.turn === 1 && shots.length > 0, "boss pattern " + level);
    hurt(a, true);
    hurt(b, true);
    tick(1);
    check(n === 15 && !boss, "boss reset");
    loadRoom(16);
    muted = true;
    for (let i = 0; i < 7200 && mode === "play" && boss; i++) {
      keys.clear();
      for (let p of players) {
        let [left, right, up, down, attack] = controls[p.id];
        if (!p.id && (b.dead || a.hp <= 2)) {
          keys.add(down);
          continue;
        }
        keys.add(attack);
        let dx = boss.x - p.x;
        if (
          abs(dx) > (p.weapon === 2 ? 156 : p.weapon === 1 ? 64 : 44) ||
          dx * p.dir < 0
        )
          keys.add(dx > 0 ? right : left);
        if ((p.id && i % 180 === 0) || (!p.id && level >= 3 && i % 160 === 53))
          pressed.add(up);
      }
      tick(1);
    }
    keys.clear();
    check(mode === "victory", "fight " + level + " " + boss?.life);
    check(mode === "victory", "reward");
    $("resume").click();
    check(read().level === level && n === 0, "passage");
    check(a.weapon === (level < 3 ? 1 : 2), "weapon progression");
    level--;
  }
  check(room.end, "epilogue");
  a.x = 420;
  b.x = 440;
  tick(1);
  check(mode === "end" && !read(), "end");
};
