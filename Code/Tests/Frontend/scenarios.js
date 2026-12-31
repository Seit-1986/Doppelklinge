() => {
  function check(ok, msg) {
    if (!ok) throw new Error(msg);
  }
  const tick = (count = 1) => {
    for (let i = 0; i < count; i++) {
      game.update(1 / 120);
      pressed.clear();
    }
  };
  keys.clear();
  pressed.clear();
  for (const size of [1, 2]) {
    start(size);
    const g = game;
    check(g.players.length === size, "Gruppengröße");
    for (let b = 0; b <= 4; b++) {
      if (b < 4) {
        for (const p of g.players) {
          p.x = shrine(b);
          p.y = 204;
        }
        tick();
        check(g.unlocked.includes(b + 1), "Fund");
        for (const p of g.players) pressed.add(controls[p.id][5]);
        tick();
        check(
          g.players.every((p) => p.weapon === b + 1),
          "Wahl",
        );
        for (const s of g.seals.filter((s) => s.b === b)) {
          const hard = s.x % span === 4800;
          const solutions = [
            s.order,
            hard ? [1, 2, 3] : [0, 3],
            hard ? [0, 0, 0, 2, 2, 3] : [0, 2, 2, 3, 3, 3],
            hard ? [0, 5, 1, 3, 2, 4] : [0, 2, 1, 3],
          ];
          for (const i of solutions[b]) {
            for (const p of g.players) {
              p.x = runeX(s, i);
              p.y = 204;
            }
            pressed.add(controls[0][4]);
            tick();
            g.camera = g.focus;
            render(g);
          }
          check(s.open, "Siegel " + b + " " + hard + " " + s.cells);
        }
      }
      for (const p of g.players) {
        p.x = arenaX(b) - 85;
        p.y = 204;
      }
      tick();
      for (const p of g.players) p.x += 36;
      tick();
      check(g.boss?.b === b, "Arena " + b);
      tick(160);
      check(g.boss.turn === 1 && g.shots.length, "Muster " + b);
      render(g);
      for (const p of g.players) g.hurt(p, true);
      tick();
      check(!g.boss && g.players.every((p) => p.hp === 5), "Rückkehr");
      for (const p of g.players) p.x = arenaX(b) - 42;
      tick();
      check(g.boss, "Neustart");
      for (let j = 0; j < 6000 && g.boss; j++) {
        keys.clear();
        for (const p of g.players) {
          const dx = g.boss.x - p.x;
          const [left, right, up, , fire] = controls[p.id];
          if (
            dx * p.dir < 0 ||
            Math.abs(dx) > (p.weapon === 1 ? 52 : b === 4 ? 290 : 180)
          )
            keys.add(dx > 0 ? right : left);
          keys.add(fire);
          if (b > 0 && b !== 3 && j % 173 === 0) pressed.add(up);
        }
        tick();
      }
      keys.clear();
      check(b === 4 ? g.ended : g.wins[b], "Kampf " + b + " / " + size);
    }
    frame(300);
    check(mode === "end", "Abschluss");
  }
};
