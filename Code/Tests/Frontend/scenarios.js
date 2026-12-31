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
    for (let b = 0; b < biomes.length; b++) {
      if (b < 4) {
        for (const p of g.players) {
          p.x = shrine(b);
          p.y = 204;
        }
        tick(61);
        check(g.unlocked.includes(b + 1), "Fund");
        for (const p of g.players) pressed.add(controls[p.id][5]);
        tick();
        check(
          g.players.every((p) => p.weapon === b + 1),
          "Wahl " +
            [b, size, g.players.map((p) => [p.weapon, p.windup, p.dead])],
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
      if (b >= 5) {
        for (const p of g.players) p.x = entry(b);
        tick(340);
        check(g.dashUnlocked && g.unlocked.includes(6), "Doppelspurt & Waffen");
        for (const s of g.seals.filter((s) => s.b === b)) {
          const p = g.players[0];
          for (const j of s.order) {
            for (const r of g.players) {
              r.x = runeX(s, j);
              r.y = runeY(s, j);
              r.ground = true;
              r.vy = r.vx = 0;
            }
            for (
              let wait = 0;
              wait < 360 && obstruction(s, j, g.elapsed + 1 / 120);
              wait++
            )
              tick();
            p.weapon = sealWeapon(s);
            pressed.add(controls[0][4]);
            tick();
          }
          check(s.charge > 0 && !s.open, "Schleuse geladen");
          for (const r of g.players) {
            r.x = s.x + 400;
            r.y = 204;
          }
          pressed.add(controls[0][1]);
          tick(5);
          pressed.add(controls[0][1]);
          tick(45);
          check(
            s.open,
            "Schleuse durchbrochen " +
              [
                b,
                p.x - s.x,
                p.y,
                p.dash,
                p.double,
                p.stamina,
                s.charge,
                p.windup,
                p.dead,
                g.area,
              ],
          );
          tick(110);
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
      if (b >= 5) for (const p of g.players) p.weapon = generals[b - 5][4];
      let life;
      const stages = new Set(),
        resting = new Set();
      for (let j = 0; j < 12000 && g.boss; j++) {
        keys.clear();
        for (const p of g.players) {
          stages.add(g.boss.stage);
          life = g.boss.life;
          const dx = g.boss.x - p.x;
          const [left, right, up, down, fire] = controls[p.id];
          const range = [52, 180, 49, 180, 260, 32, 49, 225][b];
          if (dx * p.dir < 0 || abs(dx) > range)
            keys.add(dx > 0 ? right : left);
          if (p.stamina < 31) resting.add(p);
          else if (p.stamina > 80) resting.delete(p);
          const threat = g.shots.some(
            (s) =>
              !s.weapon &&
              abs(p.x - s.x) < s.r + 11 &&
              (s.kind === "bolt"
                ? s.life < 0.31
                : abs(p.y - 10 - s.y) < s.r + 16),
          );
          if (b >= 4 && p.inv <= 0 && p.ground && threat && p.stamina >= 12) {
            keys.add(down);
            pressed.add(down);
          } else if (
            (b <= 4 || !resting.has(p)) &&
            abs(dx) <
              (b === 0 ? 70 : b === 2 ? 65 : b === 5 ? 42 : b === 6 ? 63 : 300)
          ) {
            keys.add(fire);
            if (p.weapon >= 5 && p.cool <= 0.05 && !p.windup) pressed.add(fire);
          }
          if (
            (b === 1 && j % 173 === 0) ||
            (b === 4 && abs(dx) < 94 && p.ground)
          )
            pressed.add(up);
        }
        tick();
      }
      keys.clear();
      if (b >= 5)
        check(
          stages.size === 3,
          "Phasen " + b + " / " + size + " Rest " + life,
        );
      check(g.wins[b], "Kampf " + b + " / " + size + " Rest " + life);
    }
    frame(300);
    check(mode === "end", "Abschluss");
  }
};
