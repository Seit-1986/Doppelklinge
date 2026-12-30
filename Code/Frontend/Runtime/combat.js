"use strict";
const swingDuration = 0.26;
const contactDuration = 0.12;
function readySword(p, tap, held, dt) {
    if (p.guard || p.dash > 0 || p.weapon !== 0) {
        p.queued = 0;
        if (p.weapon === 0)
            p.swing = 0;
        return false;
    }
    p.queued = tap ? 0.12 : Math.max(0, p.queued - dt);
    return p.cool <= 0 && (held || p.queued > 0);
}
function beginSwing(p) {
    p.contacts.clear();
    p.facing = p.dir;
    p.queued = 0;
    p.swing = swingDuration;
}
function bladeContact(p, foe, guardian) {
    if (p.weapon !== 0 ||
        p.swing < swingDuration - contactDuration ||
        foe.life <= 0 ||
        p.contacts.has(foe))
        return false;
    const extra = guardian ? 18 : 0;
    const dx = (foe.x - p.x) * p.facing;
    if (dx < -9 - extra || dx >= 33 + extra || Math.abs(foe.y - p.y) >= 29 + extra)
        return false;
    p.contacts.add(foe);
    return true;
}
function bladePose(remaining) {
    // Schneller Schnitt, dann weiches Ausschwingen in die Ruhehaltung.
    const t = Math.max(0, swingDuration - remaining);
    const draw = 0.023;
    const raise = Math.min(1, t / draw);
    const stroke = Math.min(1, Math.max(0, (t - draw) / (contactDuration - draw)));
    const settle = Math.min(1, Math.max(0, (t - contactDuration) / (swingDuration - contactDuration)));
    const angle = -0.45 -
        0.97 * raise * raise * (3 - 2 * raise) +
        1.79 * stroke * stroke * (3 - 2 * stroke) -
        0.82 * settle * settle * (3 - 2 * settle);
    return {
        angle,
        trail: remaining > 0 ? (1 - settle) * Math.min(1, stroke * 4) : 0,
    };
}
