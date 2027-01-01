"use strict";
const version = "1.3";
const $ = (id) => document.getElementById(id);
let freeSelection = false;
let muted = false, fx, score;
let game, mode = "menu", count = 1, last = 0, previous = "";
let binding;
function store(key, value) {
    try {
        localStorage.setItem("dk1." + key, JSON.stringify(value));
    }
    catch { }
}
function read() {
    try {
        const data = JSON.parse(localStorage.getItem("dk1.world") || "null");
        if (data && fires.includes(data.checkpoint) && Array.isArray(data.opened))
            return data;
        const legacy = JSON.parse(localStorage.getItem("dk1") || "null");
        if (legacy?.weapons)
            return migrate(legacy);
    }
    catch { }
}
function applyMute(state) {
    muted = state;
    $("audio").setAttribute("aria-pressed", String(!muted));
    $("audio").setAttribute("aria-label", muted ? "Ton einschalten" : "Ton ausschalten");
    $("waves").setAttribute("d", muted ? "M16 9l6 6m0-6-6 6" : "M15 8q4 4 0 8M18 5q7 7 0 14");
}
function toggle() {
    applyMute(!muted);
    store("muted", muted);
    playEffect(fx, muted, "enable");
}
try {
    freeSelection = localStorage.getItem("dk1.direct") === "true";
    const saved = JSON.parse(localStorage.getItem("dk1.keys") || "null");
    if (saved?.length === 2 &&
        saved.every((row) => [6, 7].includes(row.length) &&
            row.every((k) => /^[A-Za-z0-9]+$/.test(k)))) {
        controls = saved;
        for (const [id, row] of controls.entries())
            if (row.length === 6)
                row.push([defaults[id][6], "KeyE", "KeyL", "Space", "KeyF", "KeyR"].find((k) => !controls.flat().includes(k)) ?? "KeyX");
    }
    applyMute(localStorage.getItem("dk1.muted") === "true");
}
catch {
    applyMute(false);
}
$("audio").onclick = toggle;
$("full").onclick = () => document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
function keyName(code) {
    const names = {
        ArrowLeft: "←",
        ArrowRight: "→",
        ArrowUp: "↑",
        ArrowDown: "↓",
        ShiftLeft: "Umschalt L",
        ShiftRight: "Umschalt R",
        Space: "Leertaste",
        ControlLeft: "Strg L",
        ControlRight: "Strg R",
        Backspace: "Rücktaste",
        CapsLock: "Feststell",
        Delete: "Entf",
        Insert: "Einfg",
        PageUp: "Bild ↑",
        PageDown: "Bild ↓",
        Home: "Pos 1",
        End: "Ende",
        KeyZ: "Y",
        KeyY: "Z",
        AltLeft: "Alt L",
        AltRight: "Alt Gr",
        Tab: "Tabulator",
        ScrollLock: "Rollen",
        NumLock: "Num",
        Pause: "Pause",
        Minus: "ß",
        Equal: "´",
        Backslash: "#",
        Semicolon: "Ö",
        Quote: "Ä",
        BracketLeft: "Ü",
        BracketRight: "+",
        Slash: "–",
        Comma: ",",
        Period: ".",
        Backquote: "^",
        IntlBackslash: "<",
    };
    return (names[code] ?? code.replace(/^(Key|Digit)/, "").replace("Numpad", "Num "));
}
function panel(state, title, body, label, action, more = "") {
    mode = state;
    keys.clear();
    pressed.clear();
    binding = undefined;
    $("panel").hidden = false;
    $("panel").innerHTML =
        `<h2>${title}</h2>${body}<div class="actions"><button id="resume">${label}</button>${more}</div>`;
    $("resume").onclick = action;
}
function resume() {
    binding = undefined;
    mode = game ? "play" : "menu";
    $("panel").hidden = true;
    if (game)
        fx?.resume().catch(() => { });
}
function settings() {
    const data = game?.snapshot() ?? read();
    const heading = game ? "Pause" : "Einstellungen";
    const levels = biomes
        .map((l, i) => `<button id="go${i}" style="--tint:${realms[l][4]}" ${!freeSelection && !available(i, data?.wins) ? "disabled" : ""}>${data?.wins[i] ? "◆ " : ""}${realms[l][0]}</button>`)
        .join("");
    const row = [
        "Links",
        "Rechts",
        "Doppelsprung",
        "Schild",
        "Angriff",
        "Waffe",
        "Spezial",
    ]
        .map((action, i) => `<span>${action}</span><button id="k0${i}">${keyName(controls[0][i])}</button><button id="k1${i}">${keyName(controls[1][i])}</button>`)
        .join("");
    panel(game ? "pause" : "help", heading, `<div class="settings"><div class="bindings"><small>Tasten</small><b>Glut</b><i>Frost</i>${row}</div><div class="levels"><button id="direct" aria-pressed="${freeSelection}">Alle Level direkt wählen · ${freeSelection ? "An" : "Aus"}</button>${levels}</div></div><small>Slide: unten + Richtung · Block: unten · Parade: kurz vor Treffer · Spurt: unten + Angriff<br>Neue Waffen: 3 Treffer → Spezial · Armbrust auch durch Halten · Doppelspurt ab Nachtchor</small>`, game ? "Weiter" : "Zurück", resume, '<button id="default">Standardtasten</button>' +
        (game
            ? '<button id="retry">Leuchtfeuer</button><button id="quit">Hauptmenü</button>'
            : `<button id="party">${count === 1 ? "Einzelspieler" : "Zweispieler"} ⇄</button>`));
    for (let id = 0; id < 2; id++)
        for (let i = 0; i < 7; i++) {
            const button = $("k" + id + i);
            button.onclick = () => {
                if (binding)
                    $("k" + binding[0] + binding[1]).textContent = keyName(controls[binding[0]][binding[1]]);
                binding = [id, i];
                button.textContent = "Taste …";
            };
        }
    $("direct").onclick = () => {
        freeSelection = !freeSelection;
        store("direct", freeSelection);
        settings();
    };
    $("default").onclick = () => {
        controls = defaults.map((row) => row.slice());
        store("keys", controls);
        settings();
    };
    for (let b = 0; b < biomes.length; b++)
        $("go" + b).onclick = () => {
            if (freeSelection || available(b, data?.wins))
                start(count, data, b);
        };
    if (game) {
        $("retry").onclick = () => {
            game.reset();
            resume();
        };
        $("quit").onclick = () => location.reload();
    }
    else
        $("party").onclick = () => {
            count = 3 - count;
            settings();
        };
}
function start(size, data, travel) {
    if (window.AudioContext) {
        fx ?? (fx = new AudioContext());
        score ?? (score = new Score(fx));
    }
    count = size;
    game = new Adventure(count, data, travel, travel === undefined ? data?.direct : freeSelection);
    if (travel !== undefined && freeSelection) {
        if (game.wins[travel])
            game.replay = travel;
        game.wins[travel] = false;
        for (const s of game.seals)
            if (s.b === travel)
                s.open = false;
        for (const e of game.foes)
            if (e.b === travel)
                e.life = e.max;
    }
    $("menu").hidden = true;
    $("hud").hidden = false;
    $("pause").hidden = false;
    previous = "";
    resume();
    store("world", game.snapshot());
}
function choose(size) {
    const data = read();
    count = size;
    if (!data)
        return start(size);
    panel("save", realms[biomes[region(data.checkpoint)]][0], `<p>${data.wins.filter(Boolean).length} / ${biomes.length} ◆</p>`, "Fortsetzen", () => start(size, data), '<button id="fresh">Neues Spiel</button><button id="back">Zurück</button>');
    $("fresh").onclick = () => start(size);
    $("back").onclick = resume;
}
$("play").onclick = () => choose(2);
$("solo").onclick = () => choose(1);
$("help").onclick = settings;
$("pause").onclick = settings;
function playCode(code) {
    return code === "ShiftRight" &&
        controls[0][4] === "ShiftLeft" &&
        !controls.flat().includes(code)
        ? "ShiftLeft"
        : code;
}
function keyDown(e) {
    const k = mode === "play" ? playCode(e.code) : e.code;
    if (e.metaKey || !k)
        return;
    if (binding) {
        e.preventDefault();
        if (e.repeat)
            return;
        if (k !== "Escape" && /^[A-Za-z0-9]+$/.test(k)) {
            bind(...binding, k);
            store("keys", controls);
        }
        settings();
        return;
    }
    if (k === "Escape" && !e.repeat) {
        if (mode === "play")
            settings();
        else if (["help", "pause", "save"].includes(mode))
            resume();
        return;
    }
    if (mode !== "play") {
        if (k === "Enter" &&
            !e.repeat &&
            !["BUTTON", "A"].includes(document.activeElement?.tagName ?? ""))
            (mode === "menu" ? $("solo") : $("resume")).click();
        return;
    }
    if (k === "KeyM" && !controls.flat().includes(k) && !e.repeat)
        toggle();
    if (!controls.flat().includes(k))
        return;
    e.preventDefault();
    if (!e.repeat) {
        keys.add(k);
        pressed.add(k);
    }
}
addEventListener("keydown", keyDown);
addEventListener("keyup", (e) => keys.delete(playCode(e.code)));
addEventListener("blur", () => {
    keys.clear();
    pressed.clear();
    if (mode === "play")
        settings();
});
function hud(g) {
    const badges = g.players.map((p) => `<${p.id ? "i" : "b"}><strong>${p.dead ? Math.ceil(p.dead) + " s" : "♥".repeat(p.hp) + "♡".repeat(g.health - p.hp)}</strong><div class="energy" style="--power:${Math.floor(p.stamina)}%" aria-label="Ausdauer"></div>${weapons[p.weapon]} <kbd>${keyName(controls[p.id][5])}</kbd><br>${p.weapon >= 7 ? `${"●".repeat(p.charges[p.weapon])}${"○".repeat(3 - p.charges[p.weapon])} ${arts[p.weapon - 7]} <kbd>${keyName(controls[p.id][6])}</kbd>${p.chargeTime > 0 ? " " + Math.floor((100 * p.chargeTime) / 1.55) + "%" : ""}` : p.chain > 0 ? "Kombo " + (p.combo + 1) + "/" + styles[p.weapon].damage.length : "Waffe wechseln"}</${p.id ? "i" : "b"}>`);
    const l = biomes[g.area], progress = floor(((g.focus - realmStart(g.area)) / (g.area === 4 ? sector * 2 : span)) *
        100);
    const html = badges[0] +
        `<span>${realms[l][g.boss ? 6 : 0]}<em style="--at:${progress}%;--tint:${realms[l][4]}"></em>${g.area + 1} / ${biomes.length} · ${g.air.name} ${g.air.wind > 0 ? "→" : "←"}</span>` +
        (badges[1] ?? "");
    if (previous !== html) {
        $("hud").innerHTML = html;
        previous = html;
    }
}
function frame(now) {
    let dt = clamp((now - last) / 1000, 0, 0.066);
    last = now;
    time += dt;
    if (game) {
        const g = game;
        while (mode === "play" && dt > 0 && !g.ended) {
            const step = Math.min(1 / 120, dt);
            g.update(step);
            pressed.clear();
            dt -= step;
        }
        for (const event of g.sounds)
            playEffect(fx, muted, event);
        g.sounds.length = 0;
        if (g.dirty) {
            store("world", g.snapshot());
            g.dirty = false;
        }
        score?.pump(g.area, !!g.boss, muted || mode !== "play");
        hud(g);
        if (g.ended && mode === "play")
            panel("end", "Doppel Klinge", `<p>${g.notice}<br>Alle ${biomes.length} Reiche befreit.</p>`, "Hauptmenü", () => location.reload());
    }
    render(game);
}
showShare($("share"), version);
landscape(0, true);
const loop = new Phaser.Core.TimeStep(null, { smoothStep: false });
loop.start(frame);
