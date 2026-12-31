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

test("Acht Siegel und fünf Bosskämpfe mit echten Angriffen allein und zu zweit", () => {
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
  assert.equal(nodes.get("version").textContent, "Version 1.1");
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
 assert.equal(game.elapsed,95);assert.deepEqual(game.wins,[true,true,false,false]);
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
 pressed.add('ShiftLeft');tick();assert.equal(e.life,12);assert.ok(e.flash>0);
 keys.add('KeyA');tick();assert.equal(a.dir,-1);assert.equal(a.facing,1);keys.clear();tick(24);
 pressed.add('ShiftLeft');tick();assert.ok(a.queued>0);tick(14);assert.equal(g.sounds.filter(x=>x==='blade').length,2);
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
 g.foes=[];g.traps=[];
 const steps=paths.flatMap((fs,i)=>fs.filter(f=>!f.ledge).map(f=>i*sector+f.x+f.w/2));
 for(const dir of [-1,1,-1]){
  const path=(dir<0?[...steps].reverse():steps).filter(x=>x<4*span+260&&(x-a.x)*dir>0);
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
 assert.equal(g.lit.size,fires.length-1);assert.equal(g.unlocked.length,5);`);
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
