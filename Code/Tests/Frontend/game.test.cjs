const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const base = path.join(__dirname, "../../Frontend");
const read = (name) => fs.readFileSync(path.join(base, name), "utf8");
function logic() {
  const context = vm.createContext({
    assert,
    events: [],
    save() {},
    sound(effect) {
      context.events.push(effect);
    },
  });
  const run = (source) => vm.runInContext(source, context);
  for (const name of ["Runtime/routes", "Runtime/combat", "world", "game"]) run(read(name + ".js"));
  run(`players=[0,1].map(id=>({id,hp:5,weapon:0}));loadRoom(0);
    const [a,b]=players;
    function tick(count=1){while(count--){update(1/120);pressed.clear()}}`);
  return run;
}
test("Kurze Tastendrücke, Trefferfenster, Blickrichtung und Abklingzeit", () => {
  const run = logic();
  run(`const foe={x:170,y:a.y,base:a.y,life:18,vx:0,home:170,phase:0};
    room.foes.push(foe);pressed.add('KeyF');tick();
    assert.ok(a.swing>0);assert.equal(foe.life,18);
    foe.x=a.x+22;keys.add('KeyA');tick();keys.clear();
    assert.equal(a.dir,-1);assert.equal(a.facing,1);assert.equal(foe.life,15);
    assert.ok(foe.flash>0);foe.x=a.x+9;tick();assert.equal(foe.life,15);
    tick(25);pressed.add('KeyF');tick();assert.ok(a.queued>0);tick(12);
    assert.equal(events.filter(x=>x==='blade').length,2);
    assert.equal(a.facing,-1);assert.equal(a.queued,0);
    assert.equal(bladePose(0).trail,0);assert.ok(bladePose(.19).trail>0);
    assert.ok(bladePose(.18).angle>bladePose(.23).angle);
    tick(100);assert.equal(events.filter(x=>x==='blade').length,2);`);
});
test("Halten, Pufferablauf, Schild, Spurt, Wechsel und Tod", () => {
  logic()(`events.length=0;level=3;loadRoom(15);keys.add('KeyL');tick(85);keys.clear();
    assert.equal(events.filter(x=>x==='blade').length,3);
    pressed.add('KeyL');tick(50);assert.equal(events.filter(x=>x==='blade').length,3);
    pressed.add('KeyF');keys.add('KeyS');tick();assert.ok(a.dash>0);assert.equal(a.queued,0);
    tick(28);assert.ok(a.guard);hurt(a);assert.ok(events.includes('block'));
    keys.clear();a.queued=.1;pressed.add('KeyQ');tick();assert.equal(a.weapon,1);assert.equal(a.queued,0);
    keys.add('KeyF');tick();assert.ok(events.includes('spear'));keys.clear();
    a.queued=.1;hurt(a,true);assert.ok(a.dead>0);tick(365);assert.equal(a.queued,0);assert.ok(events.includes('return'));
    assert.ok(events.includes('hurt'));assert.ok(events.includes('torch'))`);
});
test("Zwölf unterschiedliche Routen, sichere Hauptlandungen, Zusatzwege und freie Arenen", () => {
  logic()(`const shapes=new Set();for(level=0;level<12;level++) {
    shapes.add(buildRoom(level,0).platforms.map(f=>f.y).join(','));
    let detours=0, lookouts=0;const layouts=new Set();
    for(let i=0;i<17;i++) {
      const r=buildRoom(level,i), fs=r.platforms;
      if(i<15) layouts.add(JSON.stringify(fs));
      if(i>=10 && fs.length>5 && r.foes.some(e=>fs.slice(5).some(f=>e.home===f.x+f.w/2 && e.base===f.y)))lookouts++;
      if(fs.length>5){detours++;assert.ok(fs[5].ledge);assert.ok(fs[5].y>=76)}
      assert.equal(fs[4].x+fs[4].w>=480,true);
      if(i>=15)assert.ok(fs.every(f=>f.y===216 && f.w===98));
      for(let j=1;j<=4;j++){
        const gap=fs[j].x-fs[j-1].x-fs[j-1].w;
        assert.ok(gap>=0 && gap<=32);
        if(r.high && j===3)assert.equal(fs[j-1].y-fs[j].y,78);
        else assert.ok(fs[j-1].y-fs[j].y<=40);
      }
    }
    assert.equal(layouts.size,15);assert.equal(detours,5);assert.ok(lookouts>0);
  }assert.equal(shapes.size,12);`);
});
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
        if (args.some(Number.isNaN)) throw Error("Ungültige Koordinate: " + method);
        if (
          surface.main &&
          ["quadraticCurveTo", "bezierCurveTo", "arc", "drawImage", "rotate", "lineTo"].includes(
            method,
          )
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
  for (const [, name] of read("index.html").matchAll(/<script src="([\w./-]+)"/g)) run(read(name));
  return { run, callbacks, marks, sounds, nodes };
}
test("Phaser-Start, Teilen, Steuerung, Speicherdaten und Pause", () => {
  const { run, callbacks, marks, nodes } = browser();
  callbacks.frame(100);
  assert.ok(marks.length > 20);
  assert.equal(nodes.get("version").textContent, "Version 1.0");
  assert.equal(nodes.get("share").href, "https://seit-1986.github.io/Doppelklinge/");
  run(`$('help').click();assert.equal(mode,'help');$('resume').click();
    save({level:6,n:8,weapons:[1,2],elapsed:95});$('play').click();$('resume').click();
    assert.equal(level,6);assert.equal(n,8);assert.equal(players[1].weapon,2);assert.equal(duration(),'1 min 35 s');`);
  callbacks.keydown({ code: "KeyW", preventDefault() {} });
  callbacks.frame(115);
  assert.ok(run("players[0].vy<0"));
  callbacks.keyup({ code: "KeyW" });
  callbacks.blur();
  assert.equal(run("mode"), "pause");
  run(`$('resume').click();assert.equal(mode,'play')`);
});
test("Animation, alle Reiche, Varianten der Tore, Waffen und Siegel", () => {
  const { run, marks } = browser();
  run('time=0;flock(0,time);tuft(12,40,1,"#ffffff",time)');
  const first = marks.splice(0);
  run('time=.42;flock(0,time);tuft(12,40,1,"#ffffff",time)');
  assert.notDeepEqual(marks, first);
  run(`start(); for(level=0;level<=12;level++) {
    players[0].weapon=level?0:-1;
    for(const i of level===12?[0]:[2,4,6,16]){
      loadRoom(i);players[1].weapon=level%3;attack(players[1]);
      if(room.foes.length)hit(room.foes[0],1);
      render();if(room.high){room.open=true;render()}
      assert.equal(view,level+'/'+i);
    }
  }`);
});
test("Geräusche, Stummschaltung und Browser ohne Audio", () => {
  const { run, sounds } = browser();
  run(`start();for(const event of ['blade','impact','seal','land','torch','gate','block','spear','shot','hurt','jump','return','defeat','pickup','enable']){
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
test("Bestehender Koop-Durchlauf mit allen Bossen und Epilog", () => {
  const { run } = browser();
  run("start()");
  run(
    fs
      .readFileSync(path.join(__dirname, "scenarios.js"), "utf8")
      .trim()
      .replace(/;$/, "")
      .replace(/^/, "(") + ")()",
  );
});
test("Geräusche folgen Sprung, Landung, Fund, Treffer, Siegel und Tor", () => {
  logic()(`pressed.add('KeyW'); tick(150);
    assert.ok(events.includes('jump'));assert.ok(events.includes('land'));
    loadRoom(2);a.weapon=b.weapon=-1;a.x=54;tick();assert.ok(events.includes('pickup'));
    hit(room.foes[0],1);assert.ok(events.includes('impact'));
    hit(room.foes[0],5);assert.ok(events.includes('defeat'));
    loadRoom(6);for(const p of players){const f=room.platforms[p.id?3:1];spawn(p,f.x+18,f.y)}
    keys.add('KeyS');tick();assert.ok(!events.includes('seal'));
    keys.add('ArrowDown');tick();assert.ok(events.includes('seal'));
    assert.equal(room.platforms.length,6);assert.ok(room.platforms[3].ledge);
    assert.equal(room.platforms[5].y,room.platforms[2].y);
    loadRoom(15);a.x=430;b.x=456;tick();assert.ok(events.includes('gate'));`);
});
test("QR-Nutzdaten führen direkt zur Spieladresse", () => {
  const grid = vm.runInNewContext(read("Runtime/share.js") + ";pagesCode()", {
    TextEncoder,
  });
  const bits = [];
  assert.equal(grid.length, 29);
  for (const [pair, right] of [28, 26, 24, 22, 20, 18, 16, 14, 12, 10, 8, 5, 3, 1].entries()) {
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

test("Feuer, Nebel, Niederschlag und Figuren bewegen sich mit der Zeit", () => {
  const { run, marks } = browser();
  run(`assert.equal(mist.width,512); assert.equal(mist.height,112);`);
  const draw = (t, source) => {
    marks.length = 0;
    run(`time=${t};${source}`);
    return JSON.stringify(marks);
  };
  for (const source of [
    "fire(240,197,1.55)",
    "weather(1,time)",
    "weather(5,time)",
    "weather(6,time)",
    "weather(8,time)",
    "beast(true,true,time,gold,blue)",
    "wings(7,time,blue,gold)",
    "shell(4,time,gold,red)",
    "creature({x:180,y:170,phase:1,vx:0},5,true,-1)",
    "hero({id:0,x:45,y:200,vx:100,dir:1,ground:true,swing:0.19,weapon:0,facing:1})",
  ]) {
    const first = draw(0, source);
    assert.notEqual(first, draw(0.33, source), source);
  }
  run(`start();players[0].guard=true;render();players[0].guard=false;
    for (const weapon of [1,2]) {players[0].weapon=weapon;attack(players[0]);render()}`);
});

test("Panorama: Ersatzbild bis zum vollständigen Laden, kein Übergriff auf Nachbarmotive", () => {
  browser().run(`assert.equal(painted,false);
    assert.equal(view,'title');
    panorama.naturalWidth=3840;panorama.naturalHeight=720;panorama.onload();
    assert.equal(painted,false);assert.equal(view,'title');
    panorama.naturalHeight=2880;panorama.onload();assert.equal(view,'');
    const cuts=[];
    const draw=backdrop.drawImage;
    backdrop.drawImage=(img,...coords)=>{if(img===panorama)cuts.push(coords);draw(img,...coords)};
    render();render();assert.equal(cuts.length,1);
    for(let i=0;i<12;i++){
      for(n of [0,5,12,16]){
        landscape(i);
        const [u,v,w,h]=cuts.at(-1);
        const left=i%3*1280, top=Math.floor(i/3)*720;
        assert.ok(u>left && u+w<left+1280 && v>top && v+h<top+720);
        assert.equal(w*9,h*16);
      }
    }
    landscape(12); assert.equal(cuts.length,49);`);
});

test("Stahlspitzen, Schwertfund und Blitzwarnung bleiben erkennbar", () => {
  const { run, marks } = browser();
  run("spikes(80,160)");
  for (const tip of [73, 80, 87])
    assert.ok(marks.some(([op, x, y]) => op === "lineTo" && x === tip && y === 148));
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

test("Menüaktionen: Vollbild, neues Spiel, Neustart und Rückkehr", () => {
  const { run, callbacks } = browser();
  run(`$('full').click();assert.ok(document.fullscreenElement);
    $('full').click();assert.equal(document.fullscreenElement,null);
    save({level:6,n:8,weapons:[1,2],elapsed:95})`);
  callbacks.keydown({ code: "Enter" });
  run(`assert.equal(mode,'save');$('fresh').click();assert.equal(level,0);
    loadRoom(8);loadRoom(10);pause();$('retry').click();assert.equal(n,8);
    assert.equal(mode,'play');pause();$('quit').click();assert.ok(location.reloaded);
    location.reloaded=false;endGame();$('resume').click();assert.ok(location.reloaded)`);
});
