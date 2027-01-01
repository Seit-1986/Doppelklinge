const terrainCache = new Map<string, CanvasRenderingContext2D>();
function stonework(floors: Landing[], l: number, roomNumber: number) {
  const key = `${l}/${roomNumber}/${floors.length}`;
  const [, sky, haze, rock, light] = realms[l];
  let terrainLayer = terrainCache.get(key);
  if (!terrainLayer) {
    if (terrainCache.size >= 5) {
      const first = terrainCache.keys().next().value!;
      terrainLayer = terrainCache.get(first)!;
      terrainCache.delete(first);
    } else terrainLayer = surface();
    terrainCache.set(key, terrainLayer);
    const r = rng(77 + roomNumber * 71 + l * 59);

    c = terrainLayer;
    c.clearRect(0, 0, 480, 270);
    for (const { x, y, w, ledge } of floors) {
      const depth = ledge ? 14 : 270 - y;
      const ink = "#050b1b";
      c.save();
      c.beginPath();
      const radius = ledge ? 6 : 11;
      c.moveTo(x, y + radius);
      c.quadraticCurveTo(x, y, x + radius, y);
      c.lineTo(x + w - radius, y);
      c.quadraticCurveTo(x + w, y, x + w, y + radius);
      c.lineTo(x + w, y + depth - radius);
      c.quadraticCurveTo(x + w, y + depth, x + w - radius, y + depth);
      c.lineTo(x + radius, y + depth);
      c.quadraticCurveTo(x, y + depth, x, y + depth - radius);
      c.closePath();
      c.clip();
      box(x, y, w, depth, ink);
      // Unregelmäßige Schieferfacetten mit feinen hellen Bruchkanten.
      for (let j = 0; j < depth; j += 10) {
        for (let i = -r() * 13; i < w;) {
          const width = 10 + r() * 16,
            a = x + i,
            b = y + j + r() * 2.4 - 1.2;
          polygon(
            r() > 0.55 ? rock : sky,
            a + 2,
            b,
            a + width,
            b,
            a + width - 1,
            b + 7,
            a + width * 0.47,
            b + 10,
            a,
            b + 9,
          );
          polygon(
            haze + "39",
            a + 2,
            b,
            a + width - 1,
            b,
            a + width * 0.6,
            b + 1.6,
            a,
            b + 7,
          );
          polygon(
            ink + "86",
            a + width - 1,
            b + 1,
            a + width,
            b + 8,
            a,
            b + 10,
            a + width * 0.62,
            b + 6,
          );
          i += width;
        }
      }
      for (let j = 0; j < 3; j++) {
        const a = x + r() * w;
        polygon(
          "#020611ac",
          a,
          y + 1,
          a + 6,
          y + 14,
          a - 2,
          y + 24,
          a + 5,
          y + 46,
          a - 1,
          y + 61,
          a - 5,
          y + 22,
          a + 3,
          y + 14,
        );
      }
      box(
        x,
        y,
        w,
        depth,
        wash(y, y + 40, "#050a1820", "#050a18a6", "#050a18f3"),
      );
      // Seitlicher Lichteinfall auf Bruchstein, Feuchte und raues Relief.
      const side = c.createLinearGradient(x, y, x + w, y);
      side.addColorStop(0, ink + "ef");
      side.addColorStop(0.08, ink + "20");
      side.addColorStop(0.86, ink + "00");
      side.addColorStop(1, haze + "48");
      box(x, y, w, depth, side);
      const ice = l === 6 || l === 9 || l === 15 || l === 23;
      const moss = [0, 1, 5, 7, 12].includes(l);
      const lip = moss ? "#799178" : ice ? "#bde7f5" : rock;
      box(x, y, w, 4.8, wash(y, y + 5, light, lip, ink));
      for (let i = 0; i < w; i += 0.66) {
        const h = 1.6 + r() ** 2 * (ice ? 10 : 4);
        polygon(
          ice ? "#cffbffa2" : lip + "87",
          x + i - 1,
          y + 1,
          x + i + 1,
          y + 1,
          x + i + 0.6,
          y + h,
        );
      }
      if (moss && !ledge) {
        for (let j = 0; j < 11; j++) {
          const a = x + w * r(),
            length = 4 + r() ** 2 * 29;
          for (let k = 1; k < length; k += 1.45) {
            const d = a + sin(k * 0.34 + j) * 0.89;
            const b = y + k;
            line(d, b, d + 0.3, b + 1.8, "#5e7768", 0.4);
            polygon(
              k < 5 ? "#9ea46d" : "#446858",
              d,
              b,
              d + r() * 5 - 2.5,
              b + 0.85,
              d,
              b + 2.3,
            );
          }
        }
      }
      c.globalAlpha = 0.52;
      c.drawImage(
        granite,
        x * 0.84,
        y * 0.96,
        w * 1.14,
        depth * 2,
        x,
        y,
        w,
        depth,
      );
      c.globalAlpha = 1;
      box(
        x,
        y,
        w,
        depth,
        wash(y, y + 52, "#02071100", "#0207114a", "#020711f2"),
      );
      box(x, y, w, 0.74, light);
      c.restore();
      terrace(x + 2, y, w - 4, light, rock, r);
      lens(
        x + w * 0.5,
        y - 1,
        w * 0.5,
        4,
        wash(y - 5, y + 4, light + "95", rock + "ac", sky + "a0"),
      );
      for (let i = 0; i < w - 2; i += 1 + r() * 2) {
        const h = r() ** 2 * (moss ? 2 : 1);
        polygon(lip, x + i, y, x + i + 0.7, y - h, x + i + 2, y + 0.7);
        line(x + i, y, x + i + 0.7, y - h, light + "a4", 0.32);
      }
    }
    c = ctx;
  }
  c.drawImage(terrainLayer.canvas, 0, 0, 480.15, 270);
  for (const { x, y, w } of floors) {
    if (w > 58) beetle(x, y, w, light, time + roomNumber);
    if (l === 2) {
      const sign = Math.floor(x / 98) % 2 ? 1 : -1;
      for (let i = 0; i < w - 10; i += 12) {
        const dx = x + i + 5 + sign * (((time * 20) % 8) - 4);
        line(dx, y + 3, dx + sign * 3, y + 5, gold);
        line(dx, y + 7, dx + sign * 3, y + 5, gold);
      }
    } else if (l === 8) {
      for (let j = 0; j < 6; j++) {
        const dy = (time * 36 + j * 12) % 72;
        glow(x + w + 8 + sin(j * 3 + time) * 4, y - dy, 4, "#ffb2357a");
      }
    }
    if (l !== 2) {
      for (let i = 7; i < w; i += 19)
        tuft(x + i, y, 0.75 + sin(i + x) * 0.28, light, time);
    }
  }
}
function doorway(x: number, y: number, locked: boolean, t: number) {
  const edge = locked ? "#abacbb" : gold;
  const ink = "#0b1021";
  c.save();
  c.translate(x, y);
  glow(0, -24, 46, edge + (locked ? "45" : "9e"));
  ring(0, -23, 22, edge + "77");
  ring(0, -23, 20, edge + "9f");
  for (let i = 0; i < 13; i++) {
    const a = (PI * i) / 12;
    disc(21 * cos(a), -23 - 21 * sin(a), 0.8, edge);
  }
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(-16, 0);
  c.lineTo(-16, -23);
  c.quadraticCurveTo(-16, -35, 0, -43);
  c.quadraticCurveTo(16, -35, 16, -23);
  c.lineTo(16, 0);
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = 1.2;
  c.stroke();
  for (const d of [-1, 1]) {
    const a = d * 16;
    box(a - 2, -26, 4, 26, ink);
    line(a, -26, a, 0, edge, 0.74);
    for (const b of [-26, -24, -4, -1]) box(a - 3, b, 6, 1, edge);
    polygon(edge, a - 2, -26, a, -35, a + 2, -26);
  }
  polygon(edge, 0, -48, 3, -42, 0, -37, -3, -42);
  if (locked) {
    for (let i = -2; i <= 2; i++)
      box(i * 5 - 1, -35 + abs(i) * 2, 1.3, 35 - abs(i) * 2, edge + "77");
    ring(0, -18, 6, edge, 1);
    disc(0, -18, 5, ink);
    disc(0, -19, 1.7, edge);
    box(-0.8, -19, 1.6, 4, edge);
  } else {
    glow(0, -12, 28, "#ffbe57bd");
    for (let j = 0; j < 11; j++)
      disc(11 * sin(j * 13 + t), -((j * 7 + t * 11) % 29), 0.65, "#fff6bc");
    const dx = sin(t * 3) * 1.6;
    line(dx - 3, -24, dx + 4, -17, "#ffffe1", 1.8);
    line(dx + 4, -17, dx - 3, -10, "#ffffe1", 1.8);
  }
  c.restore();
}

function spikes(x: number, y: number) {
  glow(x, y - 4, 17, "#ff45327a");
  box(
    x - 12,
    y - 1.5,
    24,
    2.4,
    wash(y - 1.5, y + 1, "#e89979", "#382633", "#0a0a11"),
  );
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 7;
    const side = c.createLinearGradient(a - 3.5, y, a + 3.5, y);
    for (const [j, col] of [
      "#652632",
      "#ff6948",
      "#ffbc87",
      "#891621",
      "#1d111d",
    ].entries())
      side.addColorStop(j / 4, col);
    polygon(side, a - 3.7, y, a, y - 12, a + 3.7, y);
    polygon("#53092077", a, y - 12, a + 3.4, y, a + 0.6, y - 1.4);
    line(a - 3.4, y, a, y - 12, "#ffe2cb", 0.64);
    line(a - 1.1, y - 1, a + 0.45, y - 1.4, "#ffd2ae", 0.32);
  }
}
function swordInStone(x: number, y: number) {
  c.save();
  c.translate(x, y);
  glow(0, -16, 25, "#ffbf49bb");
  polygon("#687c86", -1.7, -21, 1.7, -21, 1.1, -1, 0, 0, -1, -2);
  polygon("#f9fffc", -1.7, -21, 0, -21, 0, 0, -1.1, -1);
  line(0, -28, 0, -20, "#55262b", 1.85);
  disc(0, -29, 1.56, gold);
  for (const d of [-1, 1]) {
    polygon(gold, 0, -21, d * 6.4, -23, d * 5, -20.6, 0, -19.3);
    polygon("#1a2331", 0, 0, d * 1.35, -3.1, d * 5, -2.4, d * 7, 0);
  }
  disc(0, -20, 1.6, gold);
  disc(0, -20, 0.98, red);
  const b = -12 + 6 * sin(time * 3);
  glow(-1, b, 5, "#fffedebe");
  line(-4, b + 1.2, 2, b - 1.2, "#fffdd9", 0.5);
  c.restore();
}
