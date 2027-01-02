"use strict";
const releaseNumber = { major: 1, minor: 4 };
const version = `${releaseNumber.major}.${String(releaseNumber.minor).padStart(3, "0")}`;
const $ = (id) => document.getElementById(id);
let freeSelection = false;
let muted = false, fx, score;
let game, mode = "menu", count = 1, last = 0, previous = "";
let options = new DebugOptions();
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
    applyMute(localStorage.getItem("dk1.muted") === "true");
}
catch {
    applyMute(false);
}
$("audio").onclick = toggle;
let filling = false;
function syncScreen() {
    const full = !!document.fullscreenElement || filling;
    document.documentElement.setAttribute?.("data-screen", full ? "full" : "window");
    const button = $("full");
    button.title = full ? "Vollbild verlassen" : "Vollbild";
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-pressed", String(full));
}
function fullscreen(on = true) {
    filling = false;
    try {
        if (on && !document.fullscreenElement) {
            const root = document.documentElement;
            if (!root.requestFullscreen || document.fullscreenEnabled === false)
                filling = true;
            else
                root.requestFullscreen()?.catch(() => {
                    filling = true;
                    syncScreen();
                });
        }
        else if (!on && document.fullscreenElement)
            document.exitFullscreen()?.catch(syncScreen);
    }
    catch {
        filling = on;
    }
    syncScreen();
}
$("full").onclick = () => fullscreen(!document.fullscreenElement && !filling);
addEventListener("fullscreenchange", syncScreen);
syncScreen();
function keyName(code) {
    const names = {
        ArrowLeft: "←",
        ArrowRight: "→",
        ArrowUp: "↑",
        ArrowDown: "↓",
        ShiftLeft: "Umschalt",
        Space: "Space",
        Tab: "Tabulator",
    };
    return names[code] ?? code.replace(/^Key/, "");
}
function panel(state, title, body, label, action, more = "") {
    mode = state;
    keys.clear();
    pressed.clear();
    $("panel").hidden = false;
    $("panel").innerHTML =
        `<h2>${title}</h2>${body}<div class="actions"><button id="resume">${label}</button>${more}</div>`;
    $("resume").onclick = action;
}
function resume() {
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
    const layout = count === 1 ? soloKeys : duoKeys;
    const row = [
        "Links",
        "Rechts",
        "Hoch",
        "Runter",
        "Angriff",
        "Waffe",
        "Spezial",
    ]
        .map((action, i) => `<span>${action}</span><b>${keyName(layout[0][i])}</b><i>${keyName(layout[1][i]) || "–"}</i>`)
        .join("");
    panel(game ? "pause" : "help", heading, `<div class="settings"><div class="bindings"><small>Tasten</small><b>Glut</b><i>Frost${count === 1 ? " · KI" : ""}</i>${row}</div><div class="levels"><button id="direct" aria-pressed="${freeSelection}">Debug · freie Levelwahl: ${freeSelection ? "An" : "Aus"}</button>${levels}</div></div><small>Schloss: in die Tore laufen · Seitenwelt: oben springen, unten blocken, unten + Richtung rutschen<br>Spezial lädt mit Zeit, Treffern und Siegen · Waffe: ${keyName(layout[0][5])}</small>`, game ? "Weiter" : "Zurück", resume, '<button id="debug">Debug</button><button id="castle">Schloss · 3D</button>' +
        (game
            ? '<button id="retry">Leuchtfeuer</button><button id="quit">Hauptmenü</button>'
            : `<button id="party">${count === 1 ? "Einzelspieler" : "Zweispieler"} ⇄</button>`));
    $("debug").onclick = debugMenu;
    $("castle").onclick = () => start(count, data, undefined, true);
    $("direct").onclick = () => {
        freeSelection = !freeSelection;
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
function debugMenu() {
    const toggles = {
        god: "Unverwundbar",
        ghost: "No Clip",
        peace: "Gegner pausieren",
        stats: "FPS & Zustand",
        boxes: "Hitboxen",
    };
    const ids = Object.keys(toggles);
    const flags = ids
        .map((id) => `<button id="${id}" aria-pressed="${options[id]}">${toggles[id]} · ${options[id] ? "An" : "Aus"}</button>`)
        .join("");
    panel(game ? "pause" : "help", "Einstellungen › Debug", `<div class="debug">${flags}<button id="speed">Tempo × ${options.speed}</button><button id="travel">Direktwahl · ${freeSelection ? "An" : "Aus"}</button>${game ? '<button id="resources">Leben & Spezial füllen</button><button id="restart">Level neu starten</button>' : ""}</div><p>Mit Debug wird dieser Lauf nicht gespeichert. Levelwahl unter Einstellungen.</p>`, "Zurück", settings, '<button id="clear">Alles zurücksetzen</button>');
    for (const id of ids)
        $(id).onclick = () => {
            options[id] = !options[id];
            debugMenu();
        };
    $("speed").onclick = () => {
        options.speed = options.speed === 2 ? 0.5 : options.speed * 2;
        debugMenu();
    };
    $("travel").onclick = () => {
        freeSelection = !freeSelection;
        settings();
    };
    $("clear").onclick = () => {
        freeSelection = false;
        options = new DebugOptions();
        if (game) {
            game.debug = options;
            game.direct = false;
        }
        debugMenu();
    };
    if (!game)
        return;
    if (options.active || freeSelection)
        game.assisted = true;
    $("resources").onclick = () => {
        const g = game;
        g.assisted = true;
        for (const p of g.players) {
            p.dead = 0;
            p.hp = g.health;
            p.recharge(3);
            p.stamina = 100;
        }
        resume();
    };
    $("restart").onclick = () => {
        const g = game;
        g.assisted = true;
        freeSelection = true;
        start(count, g.snapshot(), g.area, !!g.castle);
    };
}
function saveProgress(g) {
    if (!g.assisted)
        store("world", g.snapshot());
}
function start(size, data, travel, castle = false) {
    fullscreen();
    const assisted = !!game?.assisted || options.active || freeSelection || !!data?.direct;
    if (window.AudioContext) {
        fx ?? (fx = new AudioContext());
        score ?? (score = new Score(fx));
    }
    count = size;
    game = new Adventure(count, data, travel, travel === undefined ? data?.direct : freeSelection);
    controls = game.layout;
    game.debug = options;
    game.assisted = assisted;
    keys.clear();
    pressed.clear();
    if (castle || (travel === undefined && (!data || data.castle !== undefined)))
        game.enterCastle(castle ? 0 : data?.castle);
    if (!data && travel === undefined)
        game.film("intro", 0);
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
    saveProgress(game);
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
    return count === 2 && code === "ShiftRight" ? "ShiftLeft" : code;
}
function keyDown(e) {
    const k = mode === "play" ? playCode(e.code) : e.code;
    if (e.metaKey || !k)
        return;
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
    if (k === "Enter" && game?.films.length && !e.repeat) {
        game.films.shift();
        e.preventDefault();
        return;
    }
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
let fps = 0;
const sigils = [
    "M4 20L20 4V10L10 19M5 11L13 19",
    "M3 21L18 6M13 6L21 3L18 11",
    "M6 4L18 12L6 20M6 4V20M4 12H22",
    "M4 4Q23 12 4 20L4 4M2 12H22",
    "M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z",
    "M3 18L12 5L8 16ZM11 20L21 6L17 17Z",
    "M2 22L12 12L12 6L21 3L18 12L12 12",
    "M3 21L20 4M4 4L20 20M3 12L11 20M13 20L21 12",
    "M4 21L14 11M7 8L12 3L21 12L16 17Z",
    "M4 21Q2 3 12 4T15 15L12 11",
    "M4 20L20 4M9 10L20 4L14 15",
    "M3 21L21 3M5 4Q7 17 20 19L4 20Z",
    "M12 21L2 6Q12 0 22 6ZM12 21V4",
];
function icon(id) {
    return `<svg viewBox="0 0 24 24" aria-label="${weapons[id]}"><path d="${sigils[id]}"/></svg>`;
}
function hud(g) {
    const badges = g.players.map((p) => {
        const start = g.unlocked.indexOf(p.weapon), charge = p.charges[p.weapon], tag = p.id ? "i" : "b";
        const next = [1, 2, 3]
            .map((i) => icon(g.unlocked[(start + i) % g.unlocked.length]))
            .join("");
        return `<${tag}><strong>${p.dead ? Math.ceil(p.dead) + " s" : "♥".repeat(p.hp) + "♡".repeat(g.health - p.hp)}</strong> ${p === g.companion ? "KI" : `Angriff ${keyName(g.layout[p.id][4])} · Wechsel ${keyName(g.layout[p.id][5])}`} <div class="energy" aria-label="Ausdauer" style="--power:${floor(p.stamina)}%"></div><div class="wheel">${icon(p.weapon)} (${weapons[p.weapon]}) <small>› ${next}</small></div><div class="energy magic" aria-label="Spezial" style="--power:${floor((charge * 100) / 3)}%"></div>${"●".repeat(floor(charge))}${"○".repeat(3 - floor(charge))} ${specials[p.weapon]}${p.chargeTime > 0 ? " · " + floor((p.chargeTime / 1.55) * 100) + "%" : ""} ${p === g.companion ? "" : `<kbd>${keyName(g.layout[p.id][6])}</kbd>`}</${tag}>`;
    });
    let nearest = Infinity;
    for (const e of g.targets())
        if (e.life > 0 && !e.hidden)
            nearest = Math.min(nearest, distanceTo(g.players[0], e));
    const location = g.castle
        ? halls[g.castle.room]
        : realms[biomes[g.area]][g.boss ? 6 : 0];
    const html = badges[0] +
        `<span>${location} · ${isFinite(nearest) ? Math.ceil(nearest / 10) + " m" : "frei"}${g.assisted ? "<br>Debug · ohne Speichern" : ""}${options.stats ? `<br>${Math.round(fps)} FPS · ${g.castle ? "3D" : g.mode} · x ${floor(g.focus)}` : ""}</span>` +
        badges[1];
    if (previous !== html) {
        $("hud").innerHTML = previous = html;
    }
}
function frame(now) {
    const interval = (now - last) / 1000;
    let dt = clamp(interval, 0, 0.066);
    if (interval > 0)
        fps = fps * 0.9 + 0.1 / interval;
    last = now;
    time += dt;
    if (game) {
        const g = game;
        const film = g.films[0];
        if (mode === "play" && film) {
            film.age += dt;
            if (film.age >=
                (film.kind === "intro" ? 6 : film.kind === "boss" ? 2.9 : 2.35))
                g.films.shift();
            pressed.clear();
        }
        dt *= 1.32 * options.speed;
        while (mode === "play" && dt > 0 && !g.ended && !film && !g.films.length) {
            const step = Math.min(1 / 120, dt);
            g.update(step);
            pressed.clear();
            dt -= step;
        }
        for (const event of g.sounds)
            playEffect(fx, muted, event);
        g.sounds.length = 0;
        if (g.dirty) {
            saveProgress(g);
            g.dirty = false;
        }
        score?.pump(g.area, !!g.boss, muted || mode !== "play");
        $("hud").hidden = !!g.films.length;
        if (!g.films.length)
            hud(g);
        if (g.ended && !g.films.length && mode === "play")
            panel("end", "Doppel Klinge", `<p>${g.notice}<br>Alle ${biomes.length} Reiche befreit.</p>`, "Hauptmenü", () => location.reload());
    }
    render(game);
}
for (let i = 0; i < 7; i++) {
    const button = $("touch" + i);
    button.onpointerdown = (e) => {
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        if (mode === "play") {
            const code = controls[0][i];
            keys.add(code);
            pressed.add(code);
        }
    };
    button.onlostpointercapture = () => keys.delete(controls[0][i]);
}
showShare($("share"), version);
landscape(0, true);
const loop = new Phaser.Core.TimeStep(null, { smoothStep: false });
loop.start(frame);
