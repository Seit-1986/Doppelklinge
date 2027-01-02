const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const base = path.join(__dirname, "../../Frontend");
const read = (name) => fs.readFileSync(path.join(base, name), "utf8");
function logic(size = 1) {
  const context = vm.createContext({ assert, size });
  const run = (source) => vm.runInContext(source, context);
  for (const name of [
    "routes",
    "combat",
    "expedition",
    "world",
    "frontier",
    "castle",
    "game",
  ])
    run(read("Runtime/" + name + ".js"));
  run(`const g=new Adventure(size), [a,b]=g.players;
  function tick(count=1){while(count--){g.update(1/120);pressed.clear()}}`);
  return run;
}
function browser() {
  const marks = [],
    sounds = [],
    nodes = new Map(),
    storage = new Map(),
    callbacks = {};
  const gradient = { addColorStop() {} };
  function canvas() {
    const surface = { width: 1440, height: 810 };
    const brush = {
      canvas: surface,
      createImageData(w, h) {
        return { data: new Uint8ClampedArray(w * h * 4) };
      },
      putImageData(pixels) {
        surface.pixels = pixels.data;
      },
      createRadialGradient() {
        return gradient;
      },
      createLinearGradient() {
        return gradient;
      },
      measureText() {
        return { width: 120 };
      },
    };
    for (const method of [
      "beginPath",
      "closePath",
      "fill",
      "stroke",
      "clip",
      "restore",
      "save",
      "scale",
      "moveTo",
      "lineTo",
      "fillText",
      "translate",
      "rotate",
      "arc",
      "drawImage",
      "rect",
      "bezierCurveTo",
      "quadraticCurveTo",
      "clearRect",
      "fillRect",
    ])
      brush[method] = (...args) => {
        if (args.some(Number.isNaN))
          throw Error("Ungültige Koordinate: " + method);
        if (
          surface.main &&
          [
            "quadraticCurveTo",
            "bezierCurveTo",
            "arc",
            "drawImage",
            "rotate",
            "lineTo",
          ].includes(method)
        )
          marks.push([method, ...args]);
      };
    surface.getContext = () => brush;
    return surface;
  }
  const world = canvas();
  world.main = true;
  const document = {
    createElement: canvas,
    querySelector: () => world,
    activeElement: { tagName: "BODY" },
    documentElement: {
      requestFullscreen() {
        document.fullscreenElement = this;
      },
    },
    exitFullscreen() {
      document.fullscreenElement = null;
    },
    getElementById(id) {
      if (!nodes.has(id))
        nodes.set(id, {
          querySelector: (sel) =>
            sel === "canvas" ? canvas() : document.getElementById("version"),
          setAttribute(key, value) {
            this[key] = value;
          },
          click() {
            this.onclick();
          },
        });
      return nodes.get(id);
    },
  };
  const param = {
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  };
  function unit() {
    return {
      frequency: param,
      gain: param,
      Q: {},
      connect(next) {
        return next;
      },
      start(t) {
        sounds.push(t);
      },
      stop(t) {
        assert.ok(t >= 0);
      },
    };
  }
  class AudioContext {
    currentTime = 0;
    sampleRate = 8000;
    createGain = unit;
    createOscillator = unit;
    createBufferSource = unit;
    createBiquadFilter = unit;
    createBuffer() {
      return {
        getChannelData() {
          return new Float32Array(8000);
        },
      };
    }
    async resume() {}
  }
  const scope = {
    AudioContext,
    location: {
      reload() {
        this.reloaded = true;
      },
    },
    TextEncoder,
    performance,
    document,
    assert,
    sounds,
    localStorage: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
    addEventListener(name, fn) {
      callbacks[name] = fn;
    },
    requestAnimationFrame(fn) {
      callbacks.frame = fn;
    },
  };
  scope.window = scope;
  const context = vm.createContext(scope);
  const run = (source) => vm.runInContext(source, context);
  for (const [, name] of read("index.html").matchAll(
    /<script src="([\w./-]+)"/g,
  ))
    run(read(name));
  return { run, callbacks, marks, sounds, nodes };
}
test("Geräusche, Stummschaltung und Browser ohne Audio", () => {
  const { run, sounds } = browser();
  run(`start(1);const sound=e=>playEffect(fx,muted,e);for(const event of ['blade','impact','seal','land','torch','gate','block','spear','shot','hurt','jump','return','defeat','pickup','enable']){
    const count=sounds.length;sound(event);assert.ok(sounds.length>count,event)
  }toggle()`);
  run(`assert.equal(localStorage.getItem('dk1.muted'),'true');
       assert.equal($('audio')['aria-pressed'],'false');`);
  const before = sounds.length;
  run('sound("shot");playEffect(undefined,false,"blade")');
  assert.equal(sounds.length, before);
  run("toggle()");
  assert.ok(sounds.length > before);
  run(`assert.equal(localStorage.getItem('dk1.muted'),'false');
       assert.equal($('audio')['aria-label'],'Ton ausschalten');`);
});
test("QR-Nutzdaten führen direkt zur Spieladresse", () => {
  const grid = vm.runInNewContext(read("Runtime/share.js") + ";pagesCode()", {
    TextEncoder,
  });
  const bits = [];
  assert.equal(grid.length, 29);
  for (const [pair, right] of [
    28, 26, 24, 22, 20, 18, 16, 14, 12, 10, 8, 5, 3, 1,
  ].entries()) {
    for (let i = 0; i < 29; i++) {
      const y = pair % 2 ? i : 28 - i;
      for (const x of [right, right - 1]) {
        if (
          x === 6 ||
          y === 6 ||
          (x < 9 && y < 9) ||
          (x >= 21 && y <= 8) ||
          (x <= 8 && y >= 21) ||
          (x >= 20 && x <= 24 && y >= 20 && y <= 24)
        )
          continue;
        bits.push(Number(grid[y][x]) ^ Number((x + y) % 2 === 0));
      }
    }
  }
  assert.equal(bits.length, 567);
  const next = (n) => parseInt(bits.splice(0, n).join(""), 2);
  assert.equal(next(4), 4);
  assert.equal(
    String.fromCharCode(...Array.from({ length: next(8) }, () => next(8))),
    "https://seit-1986.github.io/Doppelklinge/",
  );
});

test("Relief ist reproduzierbar, Wolken und Stein haben getrennte Lichtprofile", () => {
  browser().run(`const field=relief(32,rng(173));
    assert.deepEqual(field,relief(32,rng(173)));
    assert.notDeepEqual(field,relief(32,rng(174)));
    assert.equal(field.length,1024);
    const grain=texture(field,32,true), clouds=texture(field,32,false);
    assert.notDeepEqual(grain.pixels,clouds.pixels);
    for(const tile of [grain,clouds]) {
      assert.equal(tile.pixels.length,4096);
      const alpha=tile.pixels.filter((v,i)=>i%4===3);
      assert.ok(Math.max(...alpha)>64 && Math.min(...alpha)<5);
    }`);
});

test("Klinge geht ohne Winkelsprung von der Ruhe ins Ausholen und wieder zurück", () => {
  logic()(`const idle = bladePose(0);
    assert.ok(Math.abs(bladePose(swingDuration).angle - idle.angle) < 1e-9);
    assert.ok(bladePose(swingDuration - 0.023).angle < idle.angle);
    assert.ok(bladePose(swingDuration - contactDuration).angle > idle.angle);
    for (let i=0; i<=260; i++) {
      const p=bladePose(i/1000);
      assert.ok(p.trail>=0 && p.trail<=1);
      assert.ok(abs(p.angle-bladePose((i+1)/1000).angle)<0.07);
    }`);
});

test("Stahlspitzen, Schwertfund und Blitzwarnung bleiben erkennbar", () => {
  const { run, marks } = browser();
  run("spikes(80,160)");
  for (const tip of [73, 80, 87])
    assert.ok(
      marks.some(([op, x, y]) => op === "lineTo" && x === tip && y === 148),
    );
  marks.length = 0;
  run("swordInStone(58,160)");
  assert.ok(marks.some(([op, x, y]) => op === "arc" && y === -29));
  marks.length = 0;
  run("lightning(70,6,0.6)");
  assert.deepEqual(marks, [
    ["lineTo", 64, 270],
    ["lineTo", 76, 270],
  ]);
  run("lightning(70,6,0.2)");
  assert.ok(marks.length >= 64);
});

test("Acht Bestandskämpfe mit echten Angriffen allein und zu zweit", () => {
  const { run } = browser();
  run(
    "(" +
      fs
        .readFileSync(path.join(__dirname, "scenarios.js"), "utf8")
        .trim()
        .replace(/;$/, "") +
      ")()",
  );
});
test("Phaser, Menü, Favicon, QR, Version, Tasten, freie Reise und Pause", () => {
  const { run, callbacks, nodes, marks } = browser();
  callbacks.frame(95);
  assert.ok(marks.length > 20);
  assert.equal(nodes.get("version").textContent, "1.004");
  assert.ok(read("index.html").includes('rel="icon"'));
  assert.ok(read("../../Assets/Doppelklinge/klingen.svg").includes("<svg"));
  const down = (code) => callbacks.keydown({ code, preventDefault() {} });
  run(`$('full').click();assert.ok(document.fullscreenElement);$('full').click();assert.ok(!document.fullscreenElement);
 $('help').click(); assert.equal(mode,'help');$('party').click();assert.ok($('panel').innerHTML.includes('Tabulator'))`);
  down("KeyQ");
  run(`assert.equal(duoKeys[0][4],'Tab');assert.equal(duoKeys[0][5],'KeyQ');
 $('go4').click();assert.ok(!game);$('go2').click();assert.equal(game.area,2);assert.equal(game.players.length,2)`);
  down("Tab");
  down("KeyN");
  callbacks.frame(117);
  run(
    `assert.ok(game.players.every(p=>p.swing>0));assert.ok($('hud').innerHTML.includes('Feuerschlund'));`,
  );
  callbacks.keyup({ code: "Tab" });
  callbacks.blur();
  assert.equal(run("mode"), "pause");
  run(
    `assert.equal(controls[0][4],'Tab');$('retry').click();assert.equal(mode,'play')`,
  );
  down("Escape");
  run(`$('go1').click();assert.equal(game.area,1);settings();$('quit').click();assert.ok(location.reloaded);
 game=undefined;resume();$('solo').click();assert.equal(mode,'save');$('resume').click();assert.equal(game.humans.length,1);assert.ok(game.companion);
 assert.equal(game.area,1);game=undefined;resume();$('play').click();$('fresh').click();assert.equal(game.area,0);`);
});
test("Alte dk1-Spielstände bleiben lesbar, Fortschritt überlebt Moduswechsel", () => {
  browser()
    .run(`localStorage.setItem('dk1',JSON.stringify({level:6,n:8,weapons:[1,2],elapsed:95}));
 $('play').click();$('resume').click();assert.equal(game.area,2);assert.equal(game.players[1].weapon,2);
 assert.equal(game.elapsed,95);assert.deepEqual(game.wins,[true,true,...Array(22).fill(false)]);
 assert.equal(new Adventure(1,read()).players[0].weapon,1);assert.ok(localStorage.getItem('dk1'));`);
});
test("Hintergrundmusik läuft über Taktgrenzen, Stummschaltung, Audio-Fallback", () => {
  const { run, sounds } = browser();
  run("start(1);frame(10)");
  const count = sounds.length;
  run(
    `fx.currentTime=12;score.pump(2,true,false);score.pump(0,false,true);assert.ok(score.next>12);`,
  );
  assert.ok(sounds.length > count);
  assert.ok(sounds.includes(12));
  run("fx=score=window.AudioContext=undefined;start(1);frame(33)");
});
test("Leuchtfeuer beim Überqueren, Solotod, Rückweg und Waffenerhalt", () => {
  logic()(`a.x=shrine(0);tick();assert.ok(g.sounds.includes('pickup'));assert.equal(a.weapon,0);
 pressed.add('Space');tick();assert.equal(a.weapon,1);
 const cp=fires[2];g.seals[0].open=true;a.x=cp-19;keys.add('KeyD');tick(14);keys.clear();
 assert.equal(g.checkpoint,cp);assert.ok(g.lit.has(cp));assert.ok(g.sounds.includes('torch'));
 g.hurt(a,true);tick();assert.equal(a.x,cp);assert.equal(a.hp,5);assert.equal(a.weapon,1);
 keys.add('KeyA');tick(25);assert.ok(a.x<cp);keys.clear();a.x=12;tick();assert.ok(g.heart);assert.equal(g.health,6);
 a.x=span-1;g.wins[0]=true;keys.add('KeyD');tick(10);assert.equal(g.area,1);assert.equal(a.weapon,1);`);
});
test("Kamera gleitet und hält beide Ritter trotz Abstand, Einzel- und Doppeltod", () => {
  logic(
    2,
  )(`const before=g.camera;keys.add('KeyA');keys.add('ArrowRight');tick(160);keys.clear();
 assert.ok(g.zoom<1);b.x=a.x+600;g.track(0.01);for(const p of g.players)assert.ok(abs(p.x-g.camera)*g.zoom<240);
 g.reset();keys.add('KeyD');keys.add('ArrowRight');tick(65);keys.clear();assert.ok(before<g.camera&&g.camera<g.focus);
 g.hurt(a,true);tick(230);assert.ok(a.dead>0);tick(14);assert.ok(!a.dead&&a.hp===5&&abs(a.x-b.x)<1);assert.ok(g.sounds.includes('return'));
 g.hurt(a,true);g.hurt(b,true);tick();assert.ok(!a.dead&&!b.dead);assert.equal(a.x,g.checkpoint);`);
});
test("Trefferfenster, Angriffspuffer, Halten, Schild und Spurt", () => {
  logic()(`const e=new Enemy(0,a.x+20,a.y,0);e.life=15;g.foes=[e];
 pressed.add('KeyN');tick();assert.equal(e.life,15);assert.ok(a.windup>0);tick(13);assert.equal(e.life,12);assert.ok(e.flash>0);
 keys.add('KeyA');tick();assert.equal(a.dir,-1);assert.equal(a.facing,1);keys.clear();tick(13);
 pressed.add('KeyN');tick();assert.ok(a.queued>0);tick(25);assert.equal(g.sounds.filter(x=>x==='blade').length,2);
 keys.add('KeyN');tick(85);assert.equal(g.sounds.filter(x=>x==='blade').length,4);
 keys.clear();g.foes=[];tick(90);keys.add('KeyS');tick();g.hurt(a);assert.ok(g.sounds.includes('block'));
 pressed.add('KeyN');tick();assert.ok(a.dash>0);`);
});
test("Routen ohne unüberwindbare Stufen, Biomphysik, Sprünge und Gegner", () => {
  logic()(`let last=204;const patterns=new Set();for(const path of paths){patterns.add(JSON.stringify(path));let end=0;
 for(const f of path.filter(v=>!v.ledge)){assert.ok(abs(f.y-last)<=40);assert.ok(f.x-end<=34);end=f.x+f.w;last=f.y;}assert.equal(end,480);}
 assert.ok(patterns.size>15);assert.ok(g.foes.length>50);assert.equal(new Set(g.foes.map(e=>e.kind)).size,3);
 const speeds=[];for(let i=0;i<4;i++){const world=new Adventure(1,undefined,i),p=world.players[0];p.vx=100;world.move(p,.02);
 if(i===1)assert.ok(p.vx>85);p.ground=false;p.y=120;p.vy=2;world.move(p,.02);speeds.push(p.vy);}
 assert.ok(speeds[0]>speeds[3]&&speeds[2]<speeds[0]);
 pressed.add('KeyW');tick(30);pressed.add('KeyW');tick();assert.equal(a.jumps,2);tick(190);assert.ok(g.sounds.includes('land'));
 const hide=new Enemy(1,a.x+80,a.y,2);hide.phase=0;g.elapsed=1.6;g.enemyTurn(hide,0.01);assert.ok(hide.hidden);
 const hop=new Enemy(0,a.x+80,a.y,0);hop.phase=0;g.elapsed=.4;g.enemyTurn(hop,.01);assert.ok(hop.y<a.y);`);
});
test("Ungeöffnete Kammern und Finale bleiben gesperrt", () => {
  logic()(`const s=g.seals[0];a.x=s.x+423;keys.add('KeyD');tick(40);keys.clear();assert.equal(a.x,s.x+424);
 g.wins=[false,true,true,true];a.x=4*span-18;keys.add('KeyD');tick(60);assert.ok(a.x<4*span);assert.equal(g.boss,null);
 assert.notEqual(new Adventure(1,g.snapshot(),4).area,4);`);
});
test("Alle Kulissen, Regen, Waffen, Gegner, Panorama-Ersatz und Lichtanimation", () => {
  const { run, marks } = browser();
  run(`assert.equal(painted,false);render();panorama.naturalWidth=3072;panorama.naturalHeight=864;panorama.onload();assert.ok(!painted);
 panorama.naturalHeight=1728;panorama.onload();assert.ok(painted);render();start(2,undefined,0);
 for(let b=0;b<4;b++){
  const g=new Adventure(2,undefined,b);render(g);g.camera=b*span+sector+222;render(g);
  for(const kind of [0,1,2]){const e=new Enemy(b,240,200,kind);monster(e,g);e.hidden=true;monster(e,g);}
  g.players[0].weapon=b+1;g.attack(g.players[0]);g.camera=g.focus;render(g);
 }
 assert.ok(terrainCache.size<=5);assert.equal(mist.width,512);`);
  for (const src of [
    "fire(240,197,1.55)",
    "weather(1,time)",
    "weather(8,time)",
    "weather(3,time)",
    "hero(new Rider(1))",
    'tuft(12,40,1,"#ffffff",time)',
    "flock(0,time)",
  ]) {
    marks.length = 0;
    run("time=0;" + src);
    const first = marks.splice(0);
    run("time=.42;" + src);
    assert.notDeepEqual(first, marks, src);
  }
});

test("Physik: kompletter Hin- und Rückweg über offene Wege nur mit Lauftasten und Sprüngen", () => {
  logic()(`g.seals.forEach(s=>s.open=true);g.wins.fill(true);
 // Isolierter Routentest: Die Kämpfe werden in scenarios.js separat durchgespielt.
 g.foes=[];g.traps=[];g.barriers=[];
 const steps=paths.slice(0,realmStart(8)/sector).flatMap((fs,i)=>fs.filter(f=>!f.ledge).map(f=>i*sector+f.x+f.w/2));
 for(const dir of [-1,1,-1]){
  const path=(dir<0?[...steps].reverse():steps).filter(x=>(x-a.x)*dir>0);
  for(const x of path){
   for(let j=0;j<1500;j++){
    const distance=abs(x-a.x);
    if(distance<6&&a.ground)break;
    keys.clear();if(distance>3)keys.add(x>a.x?'KeyD':'KeyA');
    if(a.ground||a.jumps===1&&a.vy>20&&distance>44)pressed.add('KeyW');
    g.move(a,1/120);g.elapsed+=1/120;pressed.clear();
    assert.ok(!a.dead,[x,a.x,a.y,g.area,g.elapsed]);
   }
   assert.ok(abs(x-a.x)<6&&a.ground,'Landung bei '+x);
  }
 }
 assert.equal(g.lit.size,fires.filter(x=>region(x)<8).length);assert.equal(g.unlocked.length,13);`);
});
test("Höhenpfad heilt, benachbarte Leuchtfeuer lösen keine Aktivierungsschleife aus", () => {
  logic(
    2,
  )(`const drop=g.dew[0];a.hp=3;a.x=drop.x;a.y=drop.y;g.move(a,1/120);assert.equal(a.hp,4);
 a.x=fires[4]+1;b.x=fires[5]-1;g.wins[0]=true;g.seals.slice(0,2).forEach(s=>s.open=true);
 tick();const count=g.sounds.filter(s=>s==='torch').length;tick(15);
 assert.equal(count,g.sounds.filter(s=>s==='torch').length);`);
});
test("Umschalt auf beiden Seiten, Menü per Tastatur, alter Epilog erreicht den Nachtchor", () => {
  const { run, callbacks } = browser();
  callbacks.keydown({ code: "Enter" });
  run(
    `assert.ok(game.films.length);start(2,undefined,0);game.players[0].recharge(3)`,
  );
  callbacks.keydown({ code: "ShiftRight", preventDefault() {} });
  callbacks.frame(15);
  run(`assert.ok(game.players[0].spin>0);assert.equal(playCode('ShiftRight'),'ShiftLeft');
 const epilogue=migrate({level:12,n:0,weapons:[2,1],elapsed:125});
 assert.ok(epilogue.wins.every(Boolean));assert.ok(epilogue.opened.every(Boolean));
 assert.equal(region(epilogue.checkpoint),4);`);
});

test("60 stationierte Gegner mit eigenen Programmen, wirksamen Affinitäten und Kampfpflicht", () => {
  logic()(`const army=g.foes.filter(e=>e.b>=5&&e.b<8);
    assert.equal(army.length,60);
    for(const key of [0,3])assert.equal(new Set(army.map(e=>e.profile[key])).size,60);
    for(const b of [5,6,7]) {
      const units=army.filter(e=>e.b===b);
      assert.equal(units.length,20);assert.ok(units.some(e=>e.shielding));
      for(const e of units){
        const [name,,,program,weak,strong]=e.profile;
        assert.notEqual(weak,strong);assert.ok(weapons[weak]&&weapons[strong]);
        assert.equal(region(e.x),b);assert.ok(g.barriers.some(v=>v.guards.includes(e)));
        assert.match(program,/^[SHDFZBRWAKT]+$/);
        a.x=e.x-69;a.y=e.y;
        for(const [j,action] of [...program].entries()) {
          e.cool=0;e.lunge=0;g.shots=[];g.enemyTurn(e,.01);
          assert.equal(e.turn,j+1,name);
          if('DHS'.includes(action))assert.ok(e.lunge>0);
          else if(action!=='T')assert.ok(g.shots.length>0,name);
        }
        e.stagger=1;g.hit(e,5,strong,e.y-25);const resisted=e.max-e.life;
        e.life=e.max;g.hit(e,5,weak,e.y-25);assert.ok(e.max-e.life>resisted,name);
      }
    }
    g.wins.fill(true);const gate=g.barriers[4];a.x=gate.x-10;a.y=204;a.vx=100;
    keys.add('KeyD');tick(20);assert.equal(a.x,gate.x-9);
    for(const e of gate.guards)g.hit(e,500,6);
    tick(20);assert.ok(a.x>gate.x);
  `);
});

test("Block, Parade und höhenabhängige Entwaffnung mit weiterkämpfendem Speerträger", () => {
  logic()(`const e=new Enemy(5,a.x+10,a.y,0,false,0);g.foes=[e];
    g.hit(e,3,5);assert.equal(e.life,e.max);assert.ok(e.deflect>0);
    keys.add('KeyS');tick();g.hurt(a,false,e);assert.equal(a.stamina,88);assert.ok(e.stagger<=0);
    keys.clear();tick(40);keys.add('KeyS');pressed.add('KeyS');tick();g.hurt(a,false,e);
    assert.ok(e.stagger>0 && a.riposte>0 && !e.shielding);
    g.hit(e,1,6,e.y-25);assert.equal(e.severed,false);
    keys.clear();pressed.add('KeyN');tick(17);
    assert.ok(e.severed && e.life>0);assert.equal(g.limbs.length,1);
    assert.equal(g.limbs[0].arm,'Speer');assert.ok(g.particles.filter(f=>f.col==='#b30823').length>=25);
    tick(220);assert.ok(e.turn>0);assert.equal(g.shots.length,0);assert.equal(g.limbs.length,0);
    assert.ok(a.hp<5 && !e.shielding);
  `);
});

test("Pfützen benetzen nur am Boden, Fußabdrücke enden nach kurzer Wegstrecke und verblassen", () => {
  logic()(`g.foes=[];g.hit(new Enemy(0,a.x,a.y,0),1);
    assert.ok(g.stains[0].pool);a.ground=false;g.footprints(a,10);assert.equal(a.stain,0);
    a.ground=true;keys.add('KeyD');tick(65);assert.ok(a.stain>0 && a.stain<112);
    assert.ok(g.stains.filter(s=>!s.pool).length>=4);tick(85);assert.ok(a.stain<=0);
    const n=g.stains.length;tick(30);assert.equal(g.stains.length,n);
    keys.clear();tick(240);assert.ok(g.stains.every(s=>s.pool));tick(500);assert.equal(g.stains.length,0);`);
});

test("Ausholen, Folgeglieder und Erschöpfung unterscheiden schwere und schnelle Klinge", () => {
  logic()(`assert.deepEqual(g.unlocked,[0,7,8,9,10,11,12]);assert.ok(!g.dashUnlocked);
    assert.ok(styles[5].cost<styles[6].cost && styles[5].rest<styles[6].rest);
    for(const w of [5,6]){
      g.reset();a.weapon=w;const e=new Enemy(0,a.x+18,a.y,0);e.life=100;e.phase=-g.elapsed*2.6;g.foes=[e];
      keys.add('KeyN');tick();assert.equal(a.stamina,100-styles[w].cost);
      tick(10);assert.equal(e.life<100,w===5);assert.equal(a.windup>0,w===6);
      tick(Math.ceil(styles[w].rest*120)-14);pressed.add("KeyN");tick(14);assert.equal(a.combo,1);
      keys.clear();tick(160);a.stamina=0;a.regen=1;g.attack(a);assert.ok(!a.windup);
      tick(190);assert.ok(a.stamina>10);
    }`);
});

test("Doppelspurt benötigt Freischaltung, Leuchtfeuer und Siege bleiben erhalten", () => {
  logic()(`function tap(code){pressed.add(code);tick(3)}
 tap('KeyD');tap('KeyD');assert.equal(a.double,false);
 g.wins[4]=true;tick(50);tap('KeyD');tap('KeyA');assert.equal(a.double,false);tick(41);tap('KeyA');assert.equal(a.double,false);tap('KeyA');assert.ok(a.double);
 g.wins[4]=false;
 for(let b=5;b<=7;b++) {
    assert.equal(available(b,g.wins),false);g.wins[b-1]=true;
    const w=new Adventure(1,g.snapshot(),b),p=w.players[0];assert.equal(w.area,b);
    const seals=w.seals.filter(s=>s.b===b);assert.equal(seals.length,3);
    for(const s of seals)s.open=true;
    const cp=fires.filter(x=>region(x)===b).pop();w.light(cp);
    w.boss=new Enemy(b,arenaX(b)+155,204,3);w.boss.life=0;w.encounters();
    w.hurt(p,true);w.update(.01);assert.equal(p.x,cp);
    const saved=new Adventure(2,JSON.parse(JSON.stringify(w.snapshot())));
    assert.ok(saved.wins[b] && saved.seals.filter(s=>s.b===b).every(s=>s.open));
    assert.equal(saved.checkpoint,cp);assert.equal(saved.area,b);
    for(const r of saved.players)r.x=arenaX(b)-40;saved.encounters();assert.equal(saved.boss,null);
  }`);
});

test("Tiefenkulissen, Käfer, Bloom, Körperteile, Waffen, Schild und HUD werden gezeichnet", () => {
  const { run, marks } = browser();
  run(`start(1,undefined,0);const g=game,p=g.players[0];g.wins.fill(true);g.ttl=0;
    for(const b of [5,6,7]){
      p.x=g.camera=entry(b);render(g);hud(g);
      assert.ok($('hud').innerHTML.includes(realms[biomes[b]][0]));
      assert.ok($('hud').innerHTML.includes('Ausdauer'));
      for(const e of g.foes.filter(e=>e.b===b)) {warrior(e);e.deflect=.1;warrior(e);}
      for(const s of g.seals.filter(s=>s.b===b)) {
        g.camera=p.x=s.x+155;p.y=150;render(g);assert.ok(hint(g).includes(clues[s.task]));
      }
    }
    const e=g.foes.find(v=>v.b===5);p.x=g.camera=e.x;p.y=e.y;
    g.hit(e,4,6,e.y-12);assert.ok(e.severed);render(g);
    p.guard=true;p.parry=.1;hero(p);p.guard=false;p.dash=.2;hero(p);p.dash=0;
    for(const w of [5,6]) {p.weapon=w;p.windup=.03;render(g);p.windup=0;p.combo=1;p.swing=.2;hero(p);}
    settings();$('go7').click();assert.equal(game.area,7);
    deepPanorama.naturalWidth=3072;deepPanorama.naturalHeight=1728;deepPanorama.onload();
    assert.ok(deepPainted);for(const l of biomes.slice(4))sky(l);bloom();
  `);
  assert.ok(marks.some(([op, c]) => op === "drawImage" && c.width === 320));
  for (const src of [
    "beetle(10,44,90,gold,time)",
    "cascade(35,40,44,time)",
    "foreground(11,333)",
    "ruins(12,10)",
  ]) {
    marks.length = 0;
    run("time=0;" + src);
    const before = marks.splice(0);
    run("time=1;" + src);
    assert.notDeepEqual(before, marks);
  }
});

test("Direktwahl startet jede der 24 Welten, feste Tasten, Spezial-HUD und Wetterklang", () => {
  const { run, marks } = browser();
  run(`settings();$('direct').click();assert.equal(freeSelection,true);assert.ok(!localStorage.getItem('dk1.direct'));
 for(let j=0;j<24;j++){
   $('go'+j).click();assert.equal(game.area,j);assert.equal(game.wins[j],false);
   const p=game.players[0];p.weapon=7+j%6;p.charges[p.weapon]=3;p.stain=32;p.swing=.2;
   p.airborne=j===10?'Schwimmen':j===11?'Fliegen':'';
   game.elapsed=22;game.update(.01);render(game);hud(game);
   assert.ok($('hud').innerHTML.includes(weapons[p.weapon]));assert.ok($('hud').innerHTML.includes('●●●'));
   settings();
 }
 for(const name of ['rain','tide','view','hammer','chain','gust','art','bell']){const n=sounds.length;playEffect(fx,false,name);assert.ok(sounds.length>n)}
 $('direct').click();assert.equal(freeSelection,false);`);
  assert.ok(marks.length > 2000);
});
test("Nässe, Eis, Windrichtung, Sprung, Slide, Strömung und Gleiten", () => {
  logic()(`function slide(b,t,d){const w=new Adventure(1,undefined,b,true),p=w.players[0];w.elapsed=t;p.x=realmStart(b)+3*sector+240;
 keys.clear();keys.add('KeyS');keys.add(d===1?'KeyD':'KeyA');w.move(p,.01);assert.ok(p.slide>0&&p.dir===d);return p.slide}
 assert.ok(slide(0,8,-1)>slide(0,8,1));assert.ok(slide(1,1,1)>slide(0,1,1));assert.ok(slide(9,1,1)>slide(0,1,1));
 keys.clear();keys.add('KeyD');function jump(t){g.reset();g.elapsed=t;pressed.add('KeyW');for(let j=0;j<60;j++){g.move(a,1/120);pressed.clear()}return a.x}
 assert.ok(jump(22)>jump(8));keys.clear();
 for(const b of [10,11]){const w=new Adventure(1,undefined,b,true),p=w.players[0];keys.add('KeyW');for(let j=0;j<60;j++)w.move(p,.01);assert.ok(p.y<160&&(b===10?p.x<entry(b):p.x>entry(b)));keys.clear();keys.add('KeyS');for(let j=0;j<60;j++)w.move(p,.01);assert.ok(p.y>160);keys.clear()}
 assert.ok(climate(9,22).snow&&climate(8,9).sand&&climate(12,22).storm);
 `);
});
test("Sechs Spezialtechniken: Treffer, Ladungsverbrauch, Zug, Markierung, Reflexion und Luftstich", () => {
  logic()(`for(let w=7;w<=12;w++){
 g.reset();a.weapon=w;const e=new Enemy(8,a.x+21,a.y,1);e.life=200;g.foes=[e];
 g.special(a);assert.equal(a.spin,0);
 for(let j=0;j<3;j++)g.strike(a,e,1);assert.equal(a.charges[w],3);const hp=e.life;
 g.shoot(a.x+20,a.y-15,-80,0,gold,5,'normal',0,e);
 g.special(a);assert.equal(a.charges[w],0);assert.ok(a.spin>0);
 if(w===7)assert.ok(e.mark>0&&a.thrust>0);if(w===9)assert.ok(e.stagger>1);if(w===10)assert.equal(e.x,a.x+96);if(w===12)assert.equal(g.shots[0].weapon,12);
 for(const s of g.shots)for(let j=0;j<66&&g.project(s,.01);j++);
 assert.ok(e.life<hp,w);
 }
 g.reset();a.weapon=10;keys.add('KeyW');a.ground=false;a.y=148;const foe=new Enemy(8,a.x,80,1);g.foes=[foe];pressed.add('KeyN');for(let i=0;i<17;i++){g.move(a,.01);pressed.clear()}assert.ok(foe.life<foe.max);
 keys.clear();g.reset();a.weapon=11;keys.add('KeyN');g.foes=[];tick(200);assert.equal(a.charges[11],3);
 `);
});
test("Alle Kammern sind lösbar, Öffnungen bleiben erhalten, Teilzustände werden zurückgesetzt", () => {
  logic()(`assert.equal(g.seals.length,70);assert.equal(new Set(g.seals.map(s=>s.task)).size,15);
 for(const s of g.seals){
  g.elapsed=0;g.foes=[];g.traps=[];g.barriers=[];g.shots=[];keys.clear();
  const pts=fixtures(s);function place(i=0,shift=0){a.x=s.x+pts[i][0]+shift;a.y=pts[i][1];a.ground=true;a.dir=1;a.vx=a.vy=0}
  place();g.interact(a,s,false,.01);s.timer=2;g.reset();if(!s.open)assert.ok(s.timer===0&&s.step===0);
  place();
  switch(s.task){
   case 'bubble':case 'flight':case 'core':case 'timed':for(let i=0;i<pts.length;i++){place(i);g.interact(a,s,true,.01)}break;
   case 'prism':g.interact(a,s,true,.01);place(1);for(let n=0;n<3;n++)g.interact(a,s,true,.01);break;
   case 'bell':g.interact(a,s,true,.01);g.elapsed=PI/2;g.prepare(1);g.interact(a,s,true,.01);break;
   case 'crack':case 'hook':a.weapon=s.task==='hook'?9:8;place(0,a.weapon===9?-125:-31);a.y=204;
    for(let n=0;n<3;n++)g.release(a);g.special(a);break;
   case 'push':place(0,-17);a.vx=120;for(let n=0;n<180;n++){a.x++;g.interact(a,s,false,.01)}break;
   case 'shot':a.weapon=11;a.x=s.x+110;a.y=204;for(let n=0;n<2;n++){g.release(a);const shot=g.shots.pop();for(let j=0;j<130&&g.project(shot,.01);j++);}break;
   default:a.weapon=8;g.interact(a,s,true,1.5);
  }
  assert.ok(s.open,s.b+' '+s.task);
 }
 assert.ok(new Adventure(1,g.snapshot()).seals.every(s=>s.open));
 `);
});
test("Alle Archetypen, Gefahren, Spezialräume und Bossphasen mit Rückkehr zur Seite", () => {
  const { run, marks } = browser();
  run(`start(1,undefined,0);const g=game,p=g.players[0];g.direct=true;
 const army=g.foes.filter(e=>e.b>=8);assert.equal(new Set(army.map(e=>e.breed)).size,10);
 for(let r=0;r<10;r++){
  const e=army.find(e=>e.breed===r);p.x=e.x+42;p.y=e.y;e.life=e.max*.4;e.cool=.4;g.wildlife(e,p,.02);apparition(e);e.cool=0;g.wildlife(e,p,.01);
 }
 for(const s of g.seals){
  p.x=g.camera=s.x+180;p.y=180;g.prepare(.1);if(g.curtain>0)render(g);g.prepare(1);render(g);s.open=true;g.prepare(1);assert.equal(g.mode,'Seite');
 }
 for(let b=8;b<24;b++){
  g.reset();p.x=arenaX(b)-40;g.encounters();g.camera=arenaX(b)+240;
  const e=g.boss;assert.equal(e.b,b);assert.equal(g.notice,tales[b][0]);
  for(let stage=1;stage<=(b===23?3:2);stage++){
   g.guardian(e,p,.01);assert.equal(e.stage,stage);
   g.prepare(1);e.cool=.3;render(g);e.cool=0;g.guardian(e,p,.01);assert.ok(g.shots.length>0);assert.ok(bossHint(e));
   if(b===9){p.x=arenaX(b)+110;p.slide=.24;g.environment(p,.01);assert.ok(!e.shield)}
   if(b===23){if(stage===1){p.slide=.2;g.environment(p,.01)}else if(stage===2)g.strike(p,e,2,11);else{g.strike(p,e,2,11,true);g.reflect(p,600)}}
   g.hit(e,999,8);render(g);
  }
  g.encounters();assert.ok(g.wins[b],b);assert.equal(g.notice,tales[b][1]);g.prepare(1);assert.equal(g.mode,'Seite');
 }
 g.wins.fill(true);g.ended=true;frame(500);assert.equal(mode,'play');assert.equal(g.films.filter(f=>f.kind==='boss').length,16);g.films=[];frame(520);assert.equal(mode,'end');`);
  assert.ok(marks.length > 10000);
});

test("16 zusätzliche Arenen mit Spielereingaben bis zum Sieg", () => {
  logic()(`g.direct=true;
 for(let b=8;b<24;b++){
  keys.clear();pressed.clear();g.checkpoint=arenaX(b)-85;g.reset();a.x=arenaX(b)-35;a.weapon=11;g.encounters();
  const phases=new Set();let status='';
  for(let n=0;n<5700&&g.boss;n++){
    const e=g.boss;phases.add(e.stage);keys.clear();
    const dx=e.x-a.x;const local=a.x-arenaX(b);
    if(g.curtain<=0){
     if(e.shield||b===23&&!e.unlocked){
       if(!a.dash||a.dash<=0){keys.add('KeyS');keys.add(local<260?'KeyD':'KeyA')}
     }else{
       if(dx*a.dir<0||abs(dx)>93)keys.add(dx>0?'KeyD':'KeyA');
       if(b===23&&e.unlocked>=3&&e.unlocked<4){
         if(a.weapon!==12)pressed.add('Space');else keys.add('KeyN');
       }else{
        if(a.weapon!==11)pressed.add('Space');
        if(!a.windup&&a.spin<=0&&a.charges[11]>=3)pressed.add('KeyM');
        else if(a.stamina>16||b===23&&e.unlocked===2)keys.add('KeyN');
       }
       if(b===12&&local<150)keys.add("KeyS");
       if(b===8&&e.cool<.55){if(g.mode!=="Seite")keys.add(a.y>125?"KeyW":"KeyS");else if(a.ground)pressed.add("KeyW")}
       if((b===13||b===14)&&a.y>e.y+22&&(a.ground||a.vy>0&&a.jumps<2))pressed.add('KeyW');
     }
    }
    status=[b,e.life,e.stage,e.unlocked,a.hp,n,a.x-arenaX(b),a.y].join(' / ');tick();
  }
  assert.ok(g.wins[b],status);assert.equal(phases.size,b===23?3:2);
 }
 `);
});

test("Atlas-Ersatz, bewegte Sockel, Geheimkammer, Duellhöhe und wiederholbare Direktwahl", () => {
  browser()
    .run(`ringAtlas.naturalWidth=4096;ringAtlas.naturalHeight=1200;ringAtlas.onload();assert.ok(!ringPainted);
 ringAtlas.naturalHeight=1152;ringAtlas.onload();assert.ok(ringPainted);sky(15);sky(26);
 settings();$('direct').click();$('go15').click();const g=game,p=g.players[0];g.wins[15]=true;
 const tile=paths[realmStart(15)/sector].find(t=>t.ledge);assert.ok(floating(15,0,tile));
 assert.notEqual(platformLift(15,0,tile,0),platformLift(15,0,tile,1));
 const tower=realmStart(15)+8*sector;p.x=tower+62;p.y=paths[tower/sector].find(t=>t.x===38).y;
 g.environment(p,.01);assert.ok(g.secrets.has(15));assert.equal(p.charges[12],3);settings();$('go15').click();
 assert.equal(game.wins[15],false);assert.equal(game.snapshot().wins[15],true);
 $('pause').click();$('go23').click();const r=game.players[0];r.x=arenaX(23)-34;game.encounters();game.boss.stage=3;game.prepare(1);
 assert.equal(game.mode,'Schwebeduell');keys.add('KeyM');for(let j=0;j<40;j++)game.move(r,.01);assert.ok(r.altitude>35);
 game.shoot(r.x,r.y-10,0,0,gold);r.inv=0;game.project(game.shots[0],.001);assert.equal(r.hp,5);game.shots[0].altitude=40;render(game);game.project(game.shots[0],.001);assert.equal(r.hp,4);`);
});

test("Vertikalwege aller 24 Kapitel vom Boden bis zum Kern mit Bewegung und Sprüngen", () => {
  logic()(`g.direct=true;g.traps=[];g.foes=[];g.barriers=[];
 for(const s of g.seals.filter(s=>s.task==='climb')){
   g.checkpoint=s.x+(s.b===4?390:25);g.reset();keys.clear();pressed.clear();
   const free=[10,11].includes(biomeKind(s.b));
   const path=paths[s.x/sector].filter(f=>f.ledge&&f.x!==38);
   for(const tile of path){
    const x=s.x+tile.x+tile.w/2;
    for(let n=0;n<600&&!(a.ground&&abs(a.y-tile.y)<1)&&!s.open;n++){
     keys.clear();const dx=x-a.x;
     if(abs(dx)>4)keys.add(dx>0?'KeyD':'KeyA');
     if(free)keys.add('KeyW');else if(a.ground&&(abs(dx)<70||a.y!==204))pressed.add('KeyW');
     g.elapsed+=1/120;g.move(a,1/120);pressed.clear();
     if(free&&a.y<=tile.y&&tile!==path[path.length-1])break;
    }
   }
   assert.ok(s.open,[s.b,a.x-s.x,a.y]);
 }
 `);
});

test("Eidritter hält Anschluss, sucht Ziele, kämpft und kehrt zurück", () => {
  logic()(`assert.equal(g.companion,b);g.foes=[];a.x+=900;tick();assert.ok(distanceTo(a,b)<=118);
 const foe=new Enemy(0,a.x+55,a.y,1);g.foes=[foe];foe.life=15;tick(80);
 assert.ok(foe.life<15&&b.x>a.x&&b.swing<.26);g.hurt(b,true);tick(260);assert.equal(b.hp,g.health);assert.ok(distanceTo(a,b)<118);
 g.foes=[];const x=b.x;tick(100);assert.notEqual(b.x,x);assert.ok(g.zoom<=.78);`);
  logic(2)(
    `assert.ok(!g.companion);const x=b.x;keys.add('KeyD');tick(30);assert.equal(b.x,x)`,
  );
});
test("Spezial: Zeit, gemeinsamer Siegbonus, Obergrenze und alle Starttechniken", () => {
  logic()(`g.foes=[];a.recharge(3);g.special(a);assert.equal(a.charges[0],0);tick(120);
 assert.ok(abs(a.charges[0]-.32)<.001);const e=new Enemy(0,a.x+30,a.y,1);g.hit(e,99);g.hit(e,99);
 assert.ok(abs(a.charges[0]-1.32)<.001&&b.charges[1]>1);tick(700);assert.equal(a.charges[0],3);
 for(let w=0;w<7;w++){
  const target=new Enemy(0,a.x+32,a.y,0);target.life=150;g.foes=[target];a.spin=0;a.weapon=w;a.hp=3;g.special(a);
  assert.equal(a.charges[w],0);assert.ok(target.life<150);if(w===5)assert.equal(a.hp,5);if(w===1)assert.equal(a.inv,1.6);if(w===6)assert.ok(target.stagger>0);
 }
 const dummy=g.foes[0];dummy.x=a.x+48;g.strike(a,dummy,1,1);assert.ok(dummy.stagger>.5);a.hp=3;g.strike(a,dummy,1,5,false,true);assert.equal(a.hp,4);`);
});
test("Drei Siegel in freier Reihenfolge, Wellen, räumlicher Sprung, Rückwege und Osttor", () => {
  const { run, marks } = browser();
  run(`start(1);const g=game,h=g.castle,p=g.players[0];assert.equal(h.room,0);g.films=[];
 const move=(code,n)=>{keys.clear();keys.add(code);for(let i=0;i<n;i++){g.update(1/120);pressed.clear()}keys.clear()};
 const portal=i=>{const [x,z]=doors[i];p.x=clamp(x,9,391);p.y=clamp(z,9,231);move(['KeyA','KeyW','KeyS','KeyD'][i],1);render(g)};
 portal(3);assert.equal(h.room,0);assert.match(g.notice,/versperren/);
 portal(1);assert.equal(h.room,2);move('KeyW',122);assert.ok(p.altitude>34);assert.equal(h.seals,2);render(g);
 portal(2);assert.equal(h.room,0);portal(0);assert.equal(h.room,1);
 for(let i=0;i<3;i++){[p.x,p.y]=h.cheese[i];g.update(.005)}assert.equal(h.picked,7);assert.equal(h.seals,3);
 portal(3);assert.equal(h.room,0);saveProgress(g);start(1,read());assert.equal(game.castle.seals,3);assert.equal(game.castle.room,0);
 portal(2);assert.equal(h.wave,1);p.weapon=11;
 for(let n=0;n<1600&&h.seals!==7;n++){
  keys.add('KeyN');if(p.charges[11]===3)pressed.add('KeyM');g.update(1/120);pressed.clear();
  if(n%120===0)render(g);
 }
 keys.clear();assert.equal(h.wave,2);assert.equal(h.seals,7);portal(1);assert.equal(h.room,0);portal(3);assert.equal(h.room,4);portal(3);
 assert.ok(!g.castle);assert.equal(p.x,entry(0));assert.equal(g.area,0);assert.equal(g.snapshot().castle,undefined);`);
  assert.ok(marks.length > 5000);
});
test("Three-Matrizen: Tiefenverkürzung, Höhe, Kamerafahrt und sichtbare Flächen", () => {
  browser()
    .run(`const view3=new VaultView(200,120),at=(x,y,z)=>view3.project(new THREE.Vector3(x,y,z));
 assert.ok(at(240,0,215).x>at(240,0,10).x);assert.ok(at(240,60,120).y<at(240,0,120).y);
 assert.notEqual(new VaultView(248,90).project(new THREE.Vector3(300,10,200)).x,at(300,10,200).x);
 view3.block(120,1,80,10,10,10,'#607080');assert.equal(view3.faces.length,3);view3.flush();assert.equal(view3.faces.length,0);
 start(2);game.films=[];game.debug.boxes=true;game.castle.enter(game,3);game.shoot(170,120,1,2,red);game.players[1].spin=.4;
 for(const w of [5,6,7,8,11]){game.players[0].weapon=w;render(game)}
 game.players[0].dead=game.players[1].dead=2;game.update(.01);assert.equal(game.castle.room,0);assert.ok(game.players.every(p=>!p.dead));`);
});
test("Szenen sperren Physik und Endmenü, jeder Boss und jeder Fund wird inszeniert", () => {
  const { run, callbacks } = browser();
  run(`start(1);assert.equal(game.films[0].kind,'intro');keys.add('KeyD');frame(61);assert.equal(game.players[0].x,200);assert.ok($('hud').hidden);
 game.films[0].age=3.5;render(game);game.films[0].age=5.99;frame(123);frame(145);assert.ok(game.players[0].x>200);keys.clear();
 start(1,undefined,0);const g=game,p=g.players[0];p.x=shrine(0);frame(162);assert.equal(g.films[0].kind,'gift');assert.equal(g.films[0].id,1);`);
  callbacks.keydown({ code: "Enter", preventDefault() {} });
  run(`assert.equal(g.films.length,0);g.direct=true;
 for(let i=0;i<24;i++){
  g.boss=new Enemy(i,arenaX(i)+180,204,3);g.boss.life=0;g.encounters();const f=g.films[0];assert.equal(f.kind,'boss');assert.equal(f.id,i);
  for(const t of [.5,1.04,1.6,2.4]){f.age=t;render(g)}
  if(i===4)assert.equal(g.films[1].id,13);g.films=[];
 }
 for(const id of [1,2,3,4,5,6,13,14])cinema(g,{kind:'gift',id,age:1.2});
 g.film('gift',14);g.films[0].age=2.34;frame(190);assert.equal(mode,'end');`);
});
test("Modusspezifische Eingabe inklusive Tabulator, Spezial, HUD-Reihenfolge und Touch", () => {
  const { run, callbacks, nodes } = browser();
  const key = (code) => {
    let prevented = false;
    callbacks.keydown({
      code,
      preventDefault() {
        prevented = true;
      },
    });
    callbacks.keyup({ code });
    return prevented;
  };
  run(
    `start(1,undefined,0);assert.deepEqual(controls[0],['KeyA','KeyD','KeyW','KeyS','KeyN','Space','KeyM']);hud(game);assert.match($('hud').innerHTML,/\(Schwert\).*Doppelklingen.*Kriegshammer/);`,
  );
  assert.equal(key("Tab"), false);
  assert.equal(key("KeyQ"), false);
  assert.ok(key("Space"));
  run(
    `frame(30);assert.equal(game.players[0].weapon,7);assert.match($('hud').innerHTML,/\(Doppelklingen\).*Kriegshammer.*Kettenpeitsche/);game.players[0].recharge(3)`,
  );
  assert.ok(key("KeyM"));
  run(
    `frame(50);assert.ok(game.players[0].spin>0);assert.ok(!muted);start(2,undefined,0);assert.deepEqual(controls,[['KeyA','KeyD','KeyW','KeyS','Tab','KeyQ','ShiftLeft'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyN','Space','KeyM']])`,
  );
  for (const code of ["KeyQ", "Space"]) assert.ok(key(code));
  run(
    "frame(72);assert.ok(game.players.every(p=>p.weapon===7));for(const p of game.players)p.recharge(3)",
  );
  for (const code of ["ShiftRight", "KeyM"]) assert.ok(key(code));
  run(
    "frame(94);assert.ok(game.players.every(p=>p.spin>0));start(1,undefined,0)",
  );
  const touch = nodes.get("touch1");
  touch.setPointerCapture = () => {};
  touch.onpointerdown({ pointerId: 1, preventDefault() {} });
  run(`frame(120);assert.ok(game.players[0].vx>0)`);
  touch.onlostpointercapture();
  run(`assert.ok(!keys.has('KeyD'))`);
});
test("Vollbild mit Ablehnung, Versionsquelle, Debug-Effekte und Schreibschutz", () => {
  const { run, callbacks } = browser();
  run(
    `start(1,undefined,0);assert.ok(document.fullscreenElement);assert.equal($('full')['aria-pressed'],'true');document.exitFullscreen()`,
  );
  callbacks.fullscreenchange();
  run(`assert.equal($('full')['aria-pressed'],'false');document.documentElement.requestFullscreen=()=>{throw Error('Verweigert')};fullscreen();assert.ok(filling);$('full').click();assert.ok(!filling);
 document.fullscreenEnabled=false;fullscreen();assert.ok(filling);assert.equal(version,'1.004');assert.ok(!options.active);const old=localStorage.getItem('dk1.world');
 settings();$('debug').click();for(const id of ['god','ghost','peace','boxes','stats','speed'])$(id).click();assert.equal(options.speed,2);assert.ok(game.assisted&&options.active);
 const p=game.players[0];p.inv=0;game.hurt(p);assert.equal(p.hp,5);p.hp=2;$('resources').click();assert.equal(p.hp,5);assert.equal(p.charges[0],3);
 keys.add('KeyW');game.dirty=true;frame(60);assert.ok(p.y<204);assert.match($('hud').innerHTML,/FPS/);assert.equal(localStorage.getItem('dk1.world'),old);
 settings();$('debug').click();$('clear').click();assert.ok(!options.active&&!game.debug.active&&!freeSelection);p.inv=0;game.hurt(p);assert.equal(p.hp,4);$('restart').click();assert.equal(game.players[0].hp,5);
 settings();$('debug').click();$('travel').click();assert.ok(!freeSelection);game.players[0].weapon=9;saveProgress(game);assert.equal(localStorage.getItem('dk1.world'),old);`);
});

test("Statische Einstiegspunkte laden dasselbe Spielsymbol und alle Skripte lokal", () => {
  for (const file of ["index.html", "../../index.html"]) {
    const html = read(file);
    const icon = html.match(/<link rel="icon" href="([^"]+)"/)[1];
    assert.equal(
      path.resolve(base, path.dirname(file), icon),
      path.resolve(base, "../../Assets/Doppelklinge/klingen.svg"),
    );
    for (const [, script] of html.matchAll(/<script src="([^"]+)"/g))
      assert.ok(read(script).length > 0);
  }
  assert.match(read("index.html"), /width="1920"\s+height="1080"/);
});
test("Verweigerte Vollbild-Promise wechselt in den Fenstermodus mit voller Fläche", async () => {
  const { run } = browser();
  run(
    `document.documentElement.requestFullscreen=()=>Promise.reject(Error('Nein'));start(1)`,
  );
  await Promise.resolve();
  run(
    `assert.ok(filling);assert.equal($('full').title,'Vollbild verlassen');$('full').click();assert.ok(!filling)`,
  );
});
test("Zweiter Ritter steuert durchs Tor und trifft in der Tiefe; Waffenrollen und Wendung", () => {
  const { run } = browser();
  run(`start(2);game.films=[];const [p,q]=game.players;
 keys.add('ArrowDown');for(let i=0;i<100;i++)game.update(1/120);keys.clear();assert.equal(game.castle.room,3);
 const foe=game.castle.guards[0];foe.x=q.x;foe.y=q.y+65;q.weapon=7;q.recharge(3);pressed.add('KeyM');game.update(1/120);pressed.clear();assert.ok(foe.life<foe.max);
 const z=q.y;game.update(1/120);assert.ok(q.y>z);render(game);
 start(1,undefined,0);const a=game.players[0];keys.add('KeyA');game.update(.06);assert.ok(a.tilt>0&&a.tilt<1);render(game);game.update(.06);assert.ok(a.tilt<0);render(game);
 a.stamina=10;a.riposte=1;foe.life=100;game.strike(a,foe,1,0);assert.equal(a.stamina,32);game.strike(a,foe,1,7,false,true);assert.ok(foe.mark>0);`);
});
