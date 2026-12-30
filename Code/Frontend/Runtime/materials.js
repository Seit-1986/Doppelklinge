"use strict";
// Nahtlose Höhenkarte: dieselben Frequenzen erzeugen großflächige Wolken
// oder, über ihre Oberflächennormalen beleuchtet, feine Gesteinskörnung.
function relief(size, random) {
    const field = new Float32Array(size * size);
    for (let cells = 4, weight = 1; cells <= size; cells *= 2, weight *= 0.62) {
        const lattice = Float32Array.from({ length: cells * cells }, random);
        const scale = cells / size;
        for (let y = 0; y < size; y++) {
            const a = (y * scale) | 0;
            const b = (a + 1) % cells;
            const v = y * scale - a;
            const fy = v * v * (3 - 2 * v);
            for (let x = 0; x < size; x++) {
                const i = (x * scale) | 0;
                const j = (i + 1) % cells;
                const u = x * scale - i;
                const fx = u * u * (3 - 2 * u);
                const top = lattice[a * cells + i] * (1 - fx) + lattice[a * cells + j] * fx;
                const bottom = lattice[b * cells + i] * (1 - fx) + lattice[b * cells + j] * fx;
                field[y * size + x] += (top * (1 - fy) + bottom * fy - 0.5) * weight;
            }
        }
    }
    return field;
}
function texture(field, size, stone) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const brush = tile.getContext("2d");
    const pixels = brush.createImageData(size, size);
    const rgba = pixels.data;
    for (let i = 0; i < field.length; i++) {
        const h = field[i];
        const slope = field[(i + size) % field.length] - h;
        const value = stone ? h * 92 + slope * 1960 : h * 176 + slope * 212;
        const lit = value > 0;
        rgba[i * 4] = lit ? 242 : 4;
        rgba[i * 4 + 1] = lit ? 245 : 10;
        rgba[i * 4 + 2] = lit ? 233 : 20;
        rgba[i * 4 + 3] = lit ? value : -value;
    }
    brush.putImageData(pixels, 0, 0);
    return tile;
}
const strata = relief(512, rng(173));
const granite = texture(strata, 512, true);
const vapor = texture(strata, 512, false);
