"use strict";
const pagesUrl = "https://seit-1986.github.io/Doppelklinge/";
// QR 3-L, Byte-Modus: ein Block, 55 Daten- und 15 Prüfbytes, Maske 0.
function pagesCode() {
    const data = new TextEncoder().encode(pagesUrl);
    if (data.length > 53)
        throw new RangeError("Adresse zu lang");
    const bytes = [0x40 | (data.length >> 4), (data.length << 4) & 255];
    for (const byte of data) {
        bytes[bytes.length - 1] |= byte >> 4;
        bytes.push((byte << 4) & 255);
    }
    for (let i = 0; bytes.length < 55; i++)
        bytes.push(i % 2 ? 17 : 236);
    function product(a, b) {
        let value = 0;
        while (b) {
            if (b & 1)
                value ^= a;
            b >>= 1;
            a = a & 128 ? (a << 1) ^ 0x11d : a << 1;
        }
        return value;
    }
    const polynomial = [1];
    for (let k = 0, root = 1; k < 15; k++, root = product(root, 2)) {
        polynomial.push(0);
        for (let i = k + 1; i > 0; i--)
            polynomial[i] ^= product(polynomial[i - 1], root);
    }
    const parity = Array(15).fill(0);
    for (const byte of bytes) {
        const factor = byte ^ parity.shift();
        parity.push(0);
        for (let i = 0; i < 15; i++)
            parity[i] ^= product(polynomial[i + 1], factor);
    }
    bytes.push(...parity);
    const grid = Array.from({ length: 29 }, () => Array(29));
    for (let i = 0; i < 29; i++)
        grid[i][6] = grid[6][i] = i % 2 === 0;
    for (const [cx, cy, r] of [
        [3, 3, 4],
        [25, 3, 4],
        [3, 25, 4],
        [22, 22, 2],
    ]) {
        for (let x = Math.max(0, cx - r); x <= Math.min(28, cx + r); x++)
            for (let y = Math.max(0, cy - r); y <= Math.min(28, cy + r); y++) {
                const d = Math.max(Math.abs(x - cx), Math.abs(y - cy));
                grid[y][x] = r === 2 ? d !== 1 : d === 3 || d < 2;
            }
    }
    for (let i = 0; i < 15; i++) {
        const bit = !!(0x77c4 & (1 << i));
        if (i < 8)
            grid[i < 6 ? i : i + 1][8] = grid[8][28 - i] = bit;
        else
            grid[8][i === 8 ? 7 : 14 - i] = grid[14 + i][8] = bit;
    }
    grid[21][8] = true;
    let index = 0, up = true;
    for (let col = 28; col > 0; col -= 2) {
        if (col === 6)
            col--;
        for (let row = 0; row < 29; row++) {
            const y = up ? 28 - row : row;
            for (let x = col; x >= col - 1; x--) {
                if (grid[y][x] !== undefined)
                    continue;
                grid[y][x] =
                    !!(bytes[index >> 3] & (128 >> (index % 8))) !== ((x + y) % 2 === 0);
                index++;
            }
        }
        up = !up;
    }
    return grid;
}
function showShare(link, version) {
    const surface = link.querySelector("canvas").getContext("2d");
    link.href = pagesUrl;
    link.querySelector("span").textContent = "Version " + version;
    surface.fillStyle = "#fff9e6";
    surface.fillRect(0, 0, 148, 148);
    surface.fillStyle = "#091322";
    pagesCode().forEach((row, y) => row.forEach((dark, x) => {
        if (dark)
            surface.fillRect((x + 4) * 4, (y + 4) * 4, 4, 4);
    }));
}
