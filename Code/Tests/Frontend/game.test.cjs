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
  for (const name of ["routes", "combat", "world", "game"])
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

test("Vierzehn Siegel und acht Bosskämpfe mit echten Angriffen allein und zu zweit", () => {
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
  assert.equal(nodes.get("version").textContent, "Version 1.2");
  assert.ok(read("index.html").includes('rel="icon"'));
  assert.ok(read("../../Assets/Doppelklinge/klingen.svg").includes("<svg"));
  const down = (code) => callbacks.keydown({ code, preventDefault() {} });
  run(`$('full').click();assert.ok(document.fullscreenElement);$('full').click();assert.ok(!document.fullscreenElement);
 $('help').click(); assert.equal(mode,'help');$('party').click();$('k04').click()`);
  down("KeyQ");
  run(`assert.equal(controls[0][4],'KeyQ');assert.equal(controls[0][5],'ShiftLeft');
 $('go4').click();assert.ok(!game);$('go2').click();assert.equal(game.area,2);assert.equal(game.players.length,2)`);
  down("KeyQ");
  down("Enter");
  callbacks.frame(117);
  run(
    `assert.ok(game.players.every(p=>p.swing>0));assert.ok($('hud').innerHTML.includes('Feuerschlund'));`,
  );
  callbacks.keyup({ code: "KeyQ" });
  callbacks.blur();
  assert.equal(run("mode"), "pause");
  run(
    `$('default').click();assert.equal(controls[0][4],'ShiftLeft');$('retry').click();assert.equal(mode,'play')`,
  );
  down("Escape");
  run(`$('go1').click();assert.equal(game.area,1);settings();$('quit').click();assert.ok(location.reloaded);
 game=undefined;resume();$('solo').click();assert.equal(mode,'save');$('resume').click();assert.equal(game.players.length,1);
 assert.equal(game.area,1);game=undefined;resume();$('play').click();$('fresh').click();assert.equal(game.area,0);`);
});
test("Alte dk1-Spielstände bleiben lesbar, Fortschritt überlebt Moduswechsel", () => {
  browser()
    .run(`localStorage.setItem('dk1',JSON.stringify({level:6,n:8,weapons:[1,2],elapsed:95}));
 $('play').click();$('resume').click();assert.equal(game.area,2);assert.equal(game.players[1].weapon,2);
 assert.equal(game.elapsed,95);assert.deepEqual(game.wins,[true,true,false,false,false,false,false,false]);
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
 pressed.add('KeyQ');tick();assert.equal(a.weapon,1);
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
 pressed.add('ShiftLeft');tick();assert.equal(e.life,15);assert.ok(a.windup>0);tick(13);assert.equal(e.life,12);assert.ok(e.flash>0);
 keys.add('KeyA');tick();assert.equal(a.dir,-1);assert.equal(a.facing,1);keys.clear();tick(13);
 pressed.add('ShiftLeft');tick();assert.ok(a.queued>0);tick(25);assert.equal(g.sounds.filter(x=>x==='blade').length,2);
 keys.add('ShiftLeft');tick(85);assert.equal(g.sounds.filter(x=>x==='blade').length,4);
 keys.clear();g.foes=[];tick(90);keys.add('KeyS');tick();g.hurt(a);assert.ok(g.sounds.includes('block'));
 pressed.add('ShiftLeft');tick();assert.ok(a.dash>0);`);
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
test("Falsche Waffen, Sequenzfehler, Gedächtnis und Finale bleiben gesperrt", () => {
  logic()(`const s=g.seals[0];a.x=runeX(s,2);pressed.add('ShiftLeft');tick();assert.equal(s.step,0);
 a.x=s.x+423;keys.add('KeyD');tick(40);keys.clear();assert.equal(a.x,s.x+424);
 activate(s,2);activate(s,2);assert.equal(s.step,0);
 const memory=g.seals[6];activate(memory,0);activate(memory,1);assert.ok(memory.wait>0);tick(150);assert.equal(memory.first,-1);
 g.wins=[false,true,true,true];a.x=4*span-18;keys.add('KeyD');tick(60);assert.ok(a.x<4*span);assert.equal(g.boss,null);
 assert.notEqual(new Adventure(1,g.snapshot(),4).area,4);`);
});
test("Alle Kulissen, Regen, Waffen, Gegner, Panorama-Ersatz und Lichtanimation", () => {
  const { run, marks } = browser();
  run(`assert.equal(painted,false);render();panorama.naturalWidth=3072;panorama.naturalHeight=864;panorama.onload();assert.ok(!painted);
 panorama.naturalHeight=1728;panorama.onload();assert.ok(painted);render();start(2);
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
 const steps=paths.flatMap((fs,i)=>fs.filter(f=>!f.ledge).map(f=>i*sector+f.x+f.w/2));
 for(const dir of [-1,1,-1]){
  const path=(dir<0?[...steps].reverse():steps).filter(x=>(x-a.x)*dir>0);
  for(const x of path){
   for(let j=0;j<1500;j++){
    const distance=abs(x-a.x);
    if(distance<6&&a.ground)break;
    keys.clear();if(distance>3)keys.add(x>a.x?'KeyD':'KeyA');
    if(a.ground||a.jumps===1&&a.vy>20&&distance>44)pressed.add('KeyW');
    g.move(a,1/120);g.elapsed+=1/120;pressed.clear();
    assert.ok(!a.dead);
   }
   assert.ok(abs(x-a.x)<6&&a.ground,'Landung bei '+x);
  }
 }
 assert.equal(g.lit.size,fires.length);assert.equal(g.unlocked.length,7);`);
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
  callbacks.keydown({ code: "ShiftRight", preventDefault() {} });
  callbacks.frame(15);
  run(`assert.ok(game.players[0].swing>0);assert.equal(playCode('ShiftRight'),'ShiftLeft');
 const epilogue=migrate({level:12,n:0,weapons:[2,1],elapsed:125});
 assert.ok(epilogue.wins.every(Boolean));assert.ok(epilogue.opened.every(Boolean));
 assert.equal(region(epilogue.checkpoint),4);`);
});

test("60 stationierte Gegner mit eigenen Programmen, wirksamen Affinitäten und Kampfpflicht", () => {
  logic()(`const army=g.foes.filter(e=>e.b>=5);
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
    keys.clear();pressed.add('ShiftLeft');tick(17);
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
  logic()(`assert.deepEqual(g.unlocked,[0]);assert.ok(!g.dashUnlocked);
    assert.ok(styles[5].cost<styles[6].cost && styles[5].rest<styles[6].rest);
    for(const w of [5,6]){
      g.reset();a.weapon=w;const e=new Enemy(0,a.x+18,a.y,0);e.life=100;e.phase=-g.elapsed*2.6;g.foes=[e];
      keys.add('ShiftLeft');tick();assert.equal(a.stamina,100-styles[w].cost);
      tick(10);assert.equal(e.life<100,w===5);assert.equal(a.windup>0,w===6);
      tick(Math.ceil(styles[w].rest*120)-14);pressed.add("ShiftLeft");tick(14);assert.equal(a.combo,1);
      keys.clear();tick(160);a.stamina=0;a.regen=1;g.attack(a);assert.ok(!a.windup);
      tick(190);assert.ok(a.stamina>10);
    }`);
});

test("Nur zweimal dieselbe Richtung nach Freischaltung bricht eine geladene Schleuse", () => {
  logic()(`function tap(code){pressed.add(code);tick(3)}
    tap('KeyD');tap('KeyD');assert.equal(a.double,false);
    g.wins.fill(true);g.foes=[];g.barriers=[];tick(50);
    tap('KeyD');tap('KeyA');assert.equal(a.double,false);tick(41);tap('KeyA');assert.equal(a.double,false);
    const s=g.seals[8];a.x=s.x+423;a.weapon=5;a.y=204;
    keys.add('KeyD');tap('KeyD');tap('KeyD');assert.ok(a.double);tick(150);assert.equal(a.x,s.x+424);
    for(const j of s.order)activate(s,j);assert.ok(s.charge>0);tick(620);assert.equal(s.step,0);
    for(const j of s.order)activate(s,j);keys.add('KeyS');tap('ShiftLeft');tick(125);
    assert.ok(!s.open && a.x===s.x+424);keys.delete('KeyS');tap('KeyD');tap('KeyD');assert.ok(s.open && a.x>s.x+424);
  `);
});

test("Höhenpfade, Hochwasser, Pendel, Schatten und persistenter Fortschritt aller neuen Gebiete", () => {
  logic()(`for(let b=5;b<=7;b++) {
    assert.equal(available(b,g.wins),false);g.wins[b-1]=true;
    const w=new Adventure(1,g.snapshot(),b),p=w.players[0];assert.equal(w.area,b);
    const seals=w.seals.filter(s=>s.b===b);assert.equal(seals.length,2);
    for(const s of seals){
      p.weapon=sealWeapon(s);
      for(let j=0;j<4;j++) {
        const x=runeX(s,j);const y=runeY(s,j);
        assert.ok(paths[s.x/sector].some(f=>x>=s.x+f.x&&x<=s.x+f.x+f.w&&y===f.y));
        p.x=x;p.y=y-12;assert.equal(w.strikeRune(p),false);
        for(let i=0;i<100;i++)if(obstruction(s,j,i*.1)){
          p.y=y;w.elapsed=i*.1;assert.ok(w.strikeRune(p));assert.equal(s.step,0);break;
        }
      }
      s.open=true;
    }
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
  run(`start(1);const g=game,p=g.players[0];g.wins.fill(true);g.ttl=0;
    for(const b of [5,6,7]){
      p.x=g.camera=entry(b);render(g);hud(g);
      assert.ok($('hud').innerHTML.includes(realms[biomes[b]][0]));
      assert.ok($('hud').innerHTML.includes('Ausdauer'));
      for(const e of g.foes.filter(e=>e.b===b)) {warrior(e);e.deflect=.1;warrior(e);}
      for(const s of g.seals.filter(s=>s.b===b)) {
        g.camera=p.x=runeX(s,1);p.y=runeY(s,1);render(g);assert.ok(hint(g).includes('Rot'));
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
