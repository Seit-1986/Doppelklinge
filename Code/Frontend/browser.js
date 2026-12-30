let muted = false,
  track,
  fx,
  previous = "";
const $ = (id) => document.getElementById(id);
function save(data) {
  try {
    localStorage.setItem("dk1", JSON.stringify(data));
  } catch {}
}
function read() {
  try {
    return JSON.parse(localStorage.getItem("dk1"));
  } catch {
    return null;
  }
}
function sound(event) {
  playEffect(fx, muted, event);
}
function music() {
  track?.pause();
  track = null;
  const src = realms[level][10];
  if (!src) return;
  track = new Audio(src);
  track.volume = 0.35;
  track.loop = true;
  track.muted = muted;
  track.play().catch(() => {});
}
function applyMute(state) {
  muted = state;
  $("audio").setAttribute("aria-pressed", String(!muted));
  $("audio").setAttribute("aria-label", muted ? "Ton einschalten" : "Ton ausschalten");
  if (track) track.muted = muted;
  $("waves").setAttribute("d", muted ? "M16 9l6 6m0-6-6 6" : "M15 8q4 4 0 8M18 5q7 7 0 14");
}
function toggle() {
  applyMute(!muted);
  try {
    localStorage.setItem("dk1.muted", String(muted));
  } catch {}
  if (!muted) sound("enable");
}
try {
  applyMute(localStorage.getItem("dk1.muted") === "true");
} catch {
  applyMute(false);
}
$("audio").onclick = toggle;
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
function panel(state, title, body, label, action, more = "") {
  mode = state;
  keys.clear();
  pressed.clear();
  $("panel").hidden = false;
  $("panel").innerHTML =
    "<h2>" + title + "</h2>" + body + '<button id="resume">' + label + "</button>" + more;
  $("resume").onclick = action;
}
function resume() {
  mode = "play";
  $("panel").hidden = true;
  track?.play().catch(() => {});
}
function duration() {
  return Math.floor(elapsed / 60) + " min " + Math.floor(elapsed % 60) + " s";
}
function pause() {
  let menu = mode === "menu";
  track?.pause();
  panel(
    menu ? "help" : "pause",
    menu ? "Steuerung" : "Pause · " + duration(),
    "<p><b>Glut · A / D laufen · W springen · S Schild · F Angriff · Q Waffe</b><br><i>Frost · ← / → laufen · ↑ Doppelsprung · ↓ schnell fallen · L Angriff · K Waffe</i></p><p>Beide zum Tor rechts. Auf gleichfarbigen Runen gleichzeitig unten halten. Leuchtfeuer speichern automatisch. Ab dem zweiten Sieg löst unten + Angriff einen Spurt aus.</p><p>Esc Pause · M Ton · Angriffe können gehalten werden</p>",
    menu ? "Zurück" : "Weiter",
    menu
      ? () => {
          mode = "menu";
          $("panel").hidden = true;
        }
      : resume,
    menu ? "" : '<button id="retry">Zum Leuchtfeuer</button><button id="quit">Hauptmenü</button>',
  );
  if (!menu) {
    $("retry").onclick = () => {
      reset();
      resume();
    };
    $("quit").onclick = () => location.reload();
  }
}
$("help").onclick = pause;
function victory() {
  const r = realms[level];
  players.forEach((p) => {
    if (level === 0) p.weapon = 1;
    if (level === 2) p.weapon = 2;
  });
  panel(
    "victory",
    r[7] + " besiegt",
    "<p>◆ Gemeinsam erhalten · " + r[8] + "</p><p>" + r[9] + "</p>",
    "Weiter · " + realms[level + 1][0],
    () => {
      level++;
      music();
      loadRoom(0);
      resume();
    },
  );
}
function endGame() {
  panel(
    "end",
    "Doppelklinge",
    "<p>Zwölf Reiche befreit. Zwei Klingen im Morgenlicht.<br>Spielzeit · " + duration() + "</p>",
    "Hauptmenü",
    () => location.reload(),
  );
}
function start(data) {
  if (window.AudioContext) {
    fx ??= new AudioContext();
    fx.resume().catch(() => {});
  }
  elapsed = data?.elapsed ?? 0;
  level = data?.level ?? 0;
  checkpoint = data?.n ?? 0;
  players = [0, 1].map((id) => ({
    id,
    hp: 5,
    weapon: data?.weapons[id] ?? -1,
  }));
  $("menu").hidden = true;
  $("hud").hidden = false;
  music();
  loadRoom(checkpoint);
  resume();
}
$("play").onclick = () => {
  const data = read();
  if (!data) return start();
  panel(
    "save",
    "Leuchtfeuer",
    "<p>" + realms[data.level][0] + " · Raum " + (data.n + 1) + "</p>",
    "Fortsetzen",
    () => start(data),
    '<button id="fresh">Neues Spiel</button>',
  );
  $("fresh").onclick = () => {
    save(null);
    start();
  };
};
addEventListener("keydown", (e) => {
  const k = e.code;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (
    k === "Enter" &&
    !e.repeat &&
    mode !== "play" &&
    !["BUTTON", "A"].includes(document.activeElement.tagName)
  ) {
    (mode === "menu" ? $("play") : $("resume"))?.click();
    return;
  }
  if (k === "Escape" && !e.repeat) {
    if (mode === "play") pause();
    else if (["help", "pause"].includes(mode)) $("resume").click();
  }
  if (k === "KeyM" && !e.repeat) toggle();
  if (!controls.flat().includes(k)) return;
  e.preventDefault();
  if (mode === "play" && !e.repeat) {
    keys.add(k);
    pressed.add(k);
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  keys.clear();
  pressed.clear();
  if (mode === "play") pause();
});
const version = "1.0";
showShare($("share"), version);
landscape(0, true);
let last = 0;
function frame(now) {
  let dt = Math.min(0.066, (now - last) / 1000);
  last = now;
  time += dt;
  while (mode === "play" && dt > 0) {
    let step = Math.min(1 / 120, dt);
    update(step);
    pressed.clear();
    dt -= step;
  }
  render();
}
const loop = new Phaser.Core.TimeStep(null, { smoothStep: false });
loop.start(frame);
