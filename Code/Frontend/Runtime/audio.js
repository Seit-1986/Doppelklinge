"use strict";
// Kurze, nicht-musikalische Geräusche. Rauschen pro Audiokontext nur einmal erzeugen.
const noises = new WeakMap();
function playEffect(audio, silent, event) {
    if (!audio || silent || audio.state === "closed")
        return;
    const context = audio;
    const now = context.currentTime;
    function layer(start, end, duration, gain, noise = false, delay = 0) {
        const t = now + delay;
        const envelope = context.createGain();
        envelope.gain.setValueAtTime(0, t);
        envelope.gain.linearRampToValueAtTime(gain, t + Math.min(0.018, duration / 9));
        envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        envelope.connect(context.destination);
        let source;
        let pitch;
        if (noise) {
            let buffer = noises.get(context);
            if (!buffer) {
                buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
                const channel = buffer.getChannelData(0);
                for (let i = 0; i < channel.length; i++)
                    channel[i] = Math.random() * 2 - 1;
                noises.set(context, buffer);
            }
            const hiss = context.createBufferSource();
            hiss.buffer = buffer;
            const filter = context.createBiquadFilter();
            filter.type = "bandpass";
            filter.Q.value = 0.85;
            pitch = filter.frequency;
            hiss.connect(filter).connect(envelope);
            source = hiss;
        }
        else {
            const tone = context.createOscillator();
            pitch = tone.frequency;
            tone.connect(envelope);
            source = tone;
        }
        pitch.setValueAtTime(start, t);
        pitch.exponentialRampToValueAtTime(end, t + duration);
        source.start(t);
        source.stop(t + duration);
    }
    switch (event) {
        case "hammer":
            layer(135, 33, 0.52, 0.32);
            layer(490, 76, 0.32, 0.5, true);
            break;
        case "chain":
            layer(2800, 4700, 0.35, 0.3, true);
            layer(1160, 810, 0.25, 0.04);
            break;
        case "gust":
            layer(700, 150, 0.95, 0.32, true);
            break;
        case "rain":
            layer(3000, 2160, 0.95, 0.16, true);
            break;
        case "tide":
            layer(290, 880, 0.88, 0.25, true);
            break;
        case "view":
            layer(132, 622, 0.6, 0.06);
            break;
        case "art":
            layer(900, 70, 0.85, 0.3, true);
            layer(88, 620, 0.55, 0.09);
            break;
        case "bell":
            layer(764, 760, 0.89, 0.13);
            break;
        case "blade":
            layer(4100, 240, 0.19, 0.45, true);
            layer(1030, 550, 0.12, 0.034);
            break;
        case "impact":
            layer(210, 46, 0.18, 0.19);
            layer(4800, 1250, 0.11, 0.34, true);
            layer(1357, 1230, 0.25, 0.042);
            break;
        case "seal":
            layer(145, 76, 0.55, 0.13);
            layer(520, 3120, 0.7, 0.31, true);
            break;
        case "land":
            layer(490, 120, 0.14, 0.28, true);
            layer(95, 63, 0.12, 0.051);
            break;
        case "torch":
            layer(270, 1620, 0.52, 0.38, true);
            layer(3280, 690, 0.09, 0.2, true, 0.135);
            break;
        case "gate":
            layer(250, 88, 0.37, 0.4, true);
            layer(112, 60, 0.23, 0.09, false, 0.11);
            break;
        case "block":
            layer(735, 696, 0.32, 0.09);
            layer(2116, 2080, 0.18, 0.047);
            break;
        case "spear":
            layer(1880, 195, 0.17, 0.42, true);
            break;
        case "shot":
            layer(4200, 134, 0.29, 0.65, true);
            layer(175, 38, 0.15, 0.18);
            break;
        case "hurt":
            layer(174, 35, 0.34, 0.18);
            layer(810, 273, 0.26, 0.31, true);
            break;
        case "jump":
            layer(212, 615, 0.16, 0.067);
            layer(460, 2050, 0.21, 0.12, true);
            break;
        case "return":
            layer(140, 920, 0.43, 0.081);
            break;
        case "defeat":
            layer(155, 30, 0.47, 0.21);
            layer(1220, 85, 0.48, 0.48, true);
            break;
        case "pickup":
            layer(1020, 2200, 0.32, 0.063);
            layer(5100, 1600, 0.38, 0.28, true);
            break;
        case "enable":
            layer(430, 375, 0.13, 0.07);
            break;
    }
}
// Eigene Partitur: atmende Bordunflächen und versetzte, ausklingende Glocken.
// Die Audio-Uhr taktet die Stimmen unabhängig von der Bildrate.
class Score {
    constructor(audio) {
        this.audio = audio;
        this.beat = 0;
        this.bus = audio.createGain();
        this.bus.connect(audio.destination);
        this.next = audio.currentTime;
    }
    voice(note, length, volume, rise) {
        const tone = this.audio.createOscillator(), env = this.audio.createGain();
        tone.frequency.setValueAtTime(110 * 2 ** (note / 12), this.next);
        env.gain.setValueAtTime(0, this.next);
        env.gain.linearRampToValueAtTime(volume, this.next + rise);
        env.gain.exponentialRampToValueAtTime(0.0001, this.next + length);
        tone.connect(env).connect(this.bus);
        tone.start(this.next);
        tone.stop(this.next + length);
    }
    pump(b, fight, silent) {
        const now = this.audio.currentTime;
        if (this.silent !== silent) {
            this.bus.gain.setValueAtTime(silent ? 0 : 0.72, now);
            this.silent = silent;
        }
        this.next = Math.max(this.next, now);
        while (this.next < now + 0.4) {
            const bar = Math.floor(this.beat / 8) % 8;
            const root = [0, 5, -2, 3][b % 4] + [0, -4, 3, -2, 5, 0, -4, -2][bar];
            const pulse = fight ? 0.235 : 0.36;
            if (this.beat % 8 === 0) {
                for (const n of [0, 7, bar % 3 === 0 ? 15 : 14, 19])
                    this.voice(root + n, pulse * 14, 0.07, 0.48);
            }
            if (fight && this.beat % 2 === 0)
                this.voice(root - 5, 0.48, 0.11, 0.016);
            const bell = [
                19, -1, 26, 22, -1, 15, -1, 19, 24, 31, -1, 26, 19, -1, 14, -1,
            ][this.beat % 16];
            if (bell > 0) {
                this.voice(root + bell, 2.4, 0.045, 0.04);
                this.voice(root + bell + 12.05, 1.1, 0.012, 0.015);
            }
            this.beat++;
            this.next += pulse;
        }
    }
}
