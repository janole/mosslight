// The soundtrack's instruments, each a function that plays one note on the audio clock from nodes
// made for that note and dropped when it has rung out: struck metal for the music box, a plucked
// string rendered once per pitch, a wooden flute, a soft pad, a round bass, a frame drum and a
// tambourine cut from noise. Nothing here is random at play time, so a tune sounds the same on
// every run.

/** Plays one note: on `out`, at an audio time, a MIDI note for some seconds at a velocity from 0 to 1. */
export type Voice = (context: BaseAudioContext, out: AudioNode, time: number, note: number, seconds: number, velocity: number) => void;

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

// A repeatable stream of values from 0 to 1.
function sequence(seed: number): () => number
{
    let state = seed;
    return () =>
    {
        state = state + 0x6D_2B_79_F5 | 0;
        let t = Math.imul(state ^ state >>> 15, 1 | state);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4_294_967_296;
    };
}

interface PluckedString {
    buffer: AudioBuffer;
    rate: number;
}
let noiseBuffer: AudioBuffer | null = null;
const strings = new Map<string, PluckedString>();
const waves = new Map<string, PeriodicWave>();

function noise(context: BaseAudioContext, time: number, seconds: number, to: AudioNode): void
{
    if (noiseBuffer?.sampleRate !== context.sampleRate)
    {
        noiseBuffer = new AudioBuffer({ length: context.sampleRate * 2, numberOfChannels: 1, sampleRate: context.sampleRate });
        const data = noiseBuffer.getChannelData(0);
        const next = sequence(7);
        for (let i = 0; i < data.length; i++) {data[i] = next() * 2 - 1;}
    }
    const source = new AudioBufferSourceNode(context, { buffer: noiseBuffer });
    source.connect(to);
    source.start(time, time * 0.37 % 1.5, seconds);
}

// A plucked string (Karplus-Strong): a burst of noise one period long, fed back through an
// averaging filter so the high partials die first. Rendered a little flat and played back faster
// to land on the pitch.
function pluckedString(sampleRate: number, note: number, bright: number, ring: number): PluckedString
{
    const key = `${String(sampleRate)}:${String(note)}:${String(bright)}:${String(ring)}`;
    const known = strings.get(key);
    if (known) {return known;}
    const period = Math.max(2, Math.round(sampleRate / hertz(note)));
    const length = Math.round(Math.min(3.2, ring * 1.4 + 0.2) * sampleRate);
    const buffer = new AudioBuffer({ length, numberOfChannels: 1, sampleRate });
    const data = buffer.getChannelData(0);
    const loss = 10 ** (-3 * (period / sampleRate) / ring);
    const next = sequence(note * 101 + 3);
    let smooth = 0;
    let mean = 0;
    for (let i = 0; i < period; i++)
    {
        smooth += bright * (next() * 2 - 1 - smooth);
        data[i] = smooth;
        mean += smooth / period;
    }
    for (let i = 0; i < period; i++) {data[i] = (data[i] ?? 0) - mean;}
    for (let i = period; i < length; i++) {data[i] = loss * 0.5 * ((data[i - period] ?? 0) + (data[i - period + 1] ?? 0));}
    let peak = 0;
    for (const sample of data) {peak = Math.max(peak, Math.abs(sample));}
    const fade = Math.round(0.03 * sampleRate);
    for (let i = 0; i < length; i++) {data[i] = (data[i] ?? 0) / peak * Math.min(1, (i + 1) / 24, (length - i) / fade);}
    const made = { buffer, rate: hertz(note) * (period - 0.5) / sampleRate };
    strings.set(key, made);
    return made;
}

// A waveform from the levels of its harmonics.
function wave(context: BaseAudioContext, harmonics: readonly number[]): PeriodicWave
{
    const key = harmonics.join(",");
    let made = waves.get(key);
    if (!made)
    {
        made = context.createPeriodicWave(new Float32Array(harmonics.length + 1), new Float32Array([0, ...harmonics]));
        waves.set(key, made);
    }
    return made;
}

interface Shape {
    attack: number;
    decay: number;
    sustain: number;
    release: number;
}

// A gain that rises to `peak`, settles at a share of it and lets go after `seconds`; `end` is when it is silent.
function envelope(context: BaseAudioContext, out: AudioNode, time: number, seconds: number, peak: number, shape: Shape): { gain: GainNode; end: number }
{
    const gain = new GainNode(context, { gain: 0 });
    gain.connect(out);
    const held = Math.max(seconds, shape.attack + 0.01);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + shape.attack);
    gain.gain.setTargetAtTime(peak * shape.sustain, time + shape.attack, shape.decay);
    gain.gain.setTargetAtTime(0, time + held, shape.release);
    return { gain, end: time + held + shape.release * 7 };
}

function tone(context: BaseAudioContext, shape: OscillatorType | PeriodicWave, frequency: number, time: number, end: number, to: AudioNode, detune = 0): OscillatorNode
{
    const oscillator = new OscillatorNode(context, { frequency, detune });
    if (shape instanceof PeriodicWave) {oscillator.setPeriodicWave(shape);}
    else {oscillator.type = shape;}
    oscillator.connect(to);
    oscillator.start(time);
    oscillator.stop(end);
    return oscillator;
}

// A short burst of filtered noise.
function burst(context: BaseAudioContext, out: AudioNode, time: number, peak: number, filter: BiquadFilterOptions, attack: number, decay: number): void
{
    const gain = new GainNode(context, { gain: 0 });
    gain.connect(out);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.setTargetAtTime(0, time + attack + 0.004, decay);
    const band = new BiquadFilterNode(context, filter);
    band.connect(gain);
    noise(context, time, attack + decay * 8 + 0.05, band);
}

/** Struck metal, as a music box's comb: sine partials `[ratio, level, decay]` that die at different speeds and ring on past the note's end. */
export function struck(level: number, partials: readonly (readonly [ratio: number, level: number, decay: number])[]): Voice
{
    return (context, out, time, note, _seconds, velocity) =>
    {
        for (const [ratio, amount, decay] of partials)
        {
            const gain = new GainNode(context, { gain: 0 });
            gain.connect(out);
            gain.gain.setValueAtTime(0, time);
            gain.gain.linearRampToValueAtTime(level * velocity * amount, time + 0.002);
            gain.gain.setTargetAtTime(0, time + 0.004, decay);
            tone(context, "sine", hertz(note) * ratio, time, time + decay * 8 + 0.05, gain);
        }
    };
}

/** A plucked string that rings on past the note's end, as a lute's. */
export function pluck(level: number, bright: number, ring: number): Voice
{
    return (context, out, time, note, _seconds, velocity) =>
    {
        const { buffer, rate } = pluckedString(context.sampleRate, note, bright, ring);
        const gain = new GainNode(context, { gain: level * velocity });
        gain.connect(out);
        const source = new AudioBufferSourceNode(context, { buffer, playbackRate: rate });
        source.connect(gain);
        source.start(time);
    };
}

/** A wooden flute: a few harmonics with a soft front, a puff of breath and a vibrato that comes in late. */
export function flute(level: number): Voice
{
    const harmonics = [1, 0.32, 0.1, 0.04];
    return (context, out, time, note, seconds, velocity) =>
    {
        const { gain, end } = envelope(context, out, time, seconds, level * velocity, { attack: 0.05, decay: 0.25, sustain: 0.85, release: 0.06 });
        const oscillator = tone(context, wave(context, harmonics), hertz(note), time, end, gain);
        const depth = new GainNode(context, { gain: 0 });
        depth.gain.setValueAtTime(0, time + 0.25);
        depth.gain.linearRampToValueAtTime(9, time + 0.45);
        depth.connect(oscillator.detune);
        tone(context, "sine", 5, time, end, depth);
        const puff = envelope(context, out, time, 0.05, level * velocity * 0.2, { attack: 0.02, decay: 0.05, sustain: 0.25, release: 0.05 });
        const band = new BiquadFilterNode(context, { type: "bandpass", frequency: Math.min(6000, hertz(note) * 2.5), Q: 1.2 });
        band.connect(puff.gain);
        noise(context, time, Math.min(seconds, 0.5) + 0.3, band);
    };
}

/** A soft pad: two detuned saws behind a lowpass, swelling in over `attack` seconds. */
export function pad(level: number, cutoff: number, attack: number, release: number): Voice
{
    return (context, out, time, note, seconds, velocity) =>
    {
        const { gain, end } = envelope(context, out, time, seconds, level * velocity, { attack, decay: 0.3, sustain: 1, release });
        const lowpass = new BiquadFilterNode(context, { type: "lowpass", frequency: cutoff, Q: 0.5 });
        lowpass.connect(gain);
        tone(context, "sawtooth", hertz(note), time, end, lowpass, -7);
        tone(context, "sawtooth", hertz(note), time, end, lowpass, 7);
    };
}

/** A round bass: a sine with a little triangle over it. */
export function sub(level: number): Voice
{
    return (context, out, time, note, seconds, velocity) =>
    {
        const { gain, end } = envelope(context, out, time, seconds, level * velocity, { attack: 0.012, decay: 0.3, sustain: 0.75, release: 0.07 });
        tone(context, "sine", hertz(note), time, end, gain);
        const soft = new GainNode(context, { gain: 0.3 });
        soft.connect(gain);
        tone(context, "triangle", hertz(note), time, end, soft);
    };
}

/** A frame drum: a sine falling from one pitch to another, with a little skin noise on the front. */
export function frameDrum(level: number, from: number, to: number, decay: number, skin: number): Voice
{
    return (context, out, time, _note, _seconds, velocity) =>
    {
        const gain = new GainNode(context, { gain: 0 });
        gain.connect(out);
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(level * velocity, time + 0.003);
        gain.gain.setTargetAtTime(0, time + 0.05, decay);
        const oscillator = tone(context, "sine", from, time, time + decay * 8 + 0.1, gain);
        oscillator.frequency.setValueAtTime(from, time);
        oscillator.frequency.exponentialRampToValueAtTime(to, time + 0.09);
        burst(context, out, time, level * skin * velocity, { type: "lowpass", frequency: 900, Q: 0.7 }, 0.001, 0.03);
    };
}

/** A tambourine: a short burst of high noise. */
export function tambourine(level: number): Voice
{
    return (context, out, time, _note, _seconds, velocity) =>
    {
        burst(context, out, time, level * velocity, { type: "highpass", frequency: 6000, Q: 0.7 }, 0.004, 0.03);
    };
}
