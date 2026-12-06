// The soundtrack: a 16-bar lounge loop in F major at 90 BPM with swung 16ths, written here as note
// data and played by Web Audio voices on the music bus. A look-ahead scheduler places each 16th
// step on the audio clock (step n sounds at a fixed offset from the loop's origin, so the timing
// can't drift) and skips missed steps after a stall. The stems follow the scene instead of a
// threat: the kick leaves and the piano softens as night falls, and in a shower the hats give way
// to a shaker behind a closing lowpass. A stage join plays a held dominant and lands on a section's
// first bar as the next stage opens; the chapter's end resolves through a tritone substitute into
// a rising tag over bar 1.
// Every voice is built once and re-triggered by automation, with no nodes per note: the whole
// budget is 17 oscillators (8 for the electric piano's four FM notes, 2 bass, 1 kick, 4 for two
// vibraphone voices, 2 slow modulators) and two looped noise sources (drums, and the vinyl bed).

import { weather } from "./atmosphere.ts";
import { audioOutput } from "./audio.ts";
import { clock } from "./clock.ts";

const bpm = 90;
const stepsPerBar = 16;
const stepTime = 60 / bpm / 4;
// Steps come in pairs; the second of each pair sounds this far through it instead of halfway.
const pairTime = 2 * stepTime;
const swing = 0.6;
// Steps are scheduled this far ahead of the audio clock, in seconds; the first sounds after `lead`.
const lookAhead = 0.25;
const lead = 0.1;
// The stems cross from one hour or weather to another over a bar and a half at the fastest.
const fadeTime = 1.5 * stepsPerBar * stepTime;
// The lowpass over the whole soundtrack, and how far a full shower closes it.
const toneOpen = 9000;
const toneWet = 0.4;

/** The layers of the loop, each with a level from 0 to 1. */
export type Stem = "keys" | "bass" | "kick" | "rim" | "hats" | "shaker" | "melody";
const stemNames = ["keys", "bass", "kick", "rim", "hats", "shaker", "melody"] as const;

// A chord: the piano's four notes, rootless and voiced close so each leads into the next, and the
// bass root, as MIDI notes.
interface Chord {
    keys: readonly [number, number, number, number];
    root: number;
}

const fMaj9: Chord = { keys: [52, 55, 57, 60], root: 41 };
const dm9: Chord = { keys: [52, 53, 57, 60], root: 38 };
const gm9: Chord = { keys: [53, 57, 58, 62], root: 43 };
const c13: Chord = { keys: [52, 57, 58, 62], root: 36 };
const c13sus: Chord = { keys: [53, 57, 58, 62], root: 36 };
const bbMaj9: Chord = { keys: [53, 57, 60, 62], root: 34 };
const am11: Chord = { keys: [55, 60, 62, 64], root: 33 };
const g13: Chord = { keys: [53, 57, 59, 64], root: 43 };
const d7alt: Chord = { keys: [54, 58, 60, 63], root: 38 };
// The tritone substitute for C13, falling a semitone home to F.
const gb13: Chord = { keys: [52, 56, 58, 63], root: 42 };

// The loop: an A and a B section of eight bars each; a bar holds one chord, or two changing halfway.
const bars: readonly (readonly [Chord, Chord?])[] = [
    [fMaj9], [dm9], [gm9], [c13], [fMaj9], [dm9], [bbMaj9], [c13sus, c13],
    [bbMaj9], [am11], [dm9], [g13], [gm9], [c13], [am11, d7alt], [gm9, gb13],
];
const loopSteps = bars.length * stepsPerBar;
const sectionSteps = loopSteps / 2;

// The piano's comping: [step, length in steps, velocity, whether it plays the next bar's chord
// early]. A stab must end by the next one. `push` ends on an anticipation, so `lay` (nothing on
// the downbeat) follows it.
type Stab = readonly [at: number, length: number, velocity: number, early?: boolean];
const push: readonly Stab[] = [[0, 5, 1], [6, 1, 0.5], [10, 2, 0.8], [14, 5, 0.9, true]];
const lay: readonly Stab[] = [[4, 2, 0.6], [7, 2, 0.7], [10, 3, 0.9]];
const sit: readonly Stab[] = [[0, 3, 0.9], [3, 3, 0.6], [8, 1, 0.5], [10, 4, 0.8]];
const comping = [push, lay, sit, push, lay, sit, push, lay, push, lay, push, lay, sit, sit, push, lay];

// The bass: [step, semitones over the root, length in steps, velocity]; `approach` is the note a
// semitone under the next bar's root, which the next downbeat slides up from.
const approach = -100;
type BassNote = readonly [at: number, offset: number, length: number, velocity: number];
const bassLines: readonly (readonly BassNote[])[] = [
    [[0, 0, 4, 1], [7, 0, 1, 0.7], [10, 0, 3, 0.9], [14, approach, 2, 0.7]],
    [[0, 0, 3, 1], [3, 12, 1, 0.5], [6, 0, 2, 0.8], [10, 7, 2, 0.8], [13, 12, 1, 0.5], [14, approach, 2, 0.7]],
];

// Drum hits per step as velocities. The kick alternates two bars; the rim sits on 2 and 4, with a
// pickup every fourth bar and a longer fill every eighth; the hats lean on the off-beat eighths.
const kickLines = [
    [1, 0, 0, 0, 0, 0, 0, 0.55, 0, 0, 0.8, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.8, 0, 0, 0, 0, 0.4],
];
const rimLine = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
const rimPickup = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0.45];
const rimFill = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0.3, 1, 0.35, 0.5, 0.65];
const hatLine = [0.5, 0.18, 0.85, 0.25, 0.5, 0.18, 0.85, 0.25, 0.5, 0.18, 0.85, 0.25, 0.5, 0.18, 0.85, 0.3];
const openHatStep = 14;

// The vibraphone melody: for each bar, [step, MIDI note] pairs; some bars rest.
type Phrase = readonly (readonly [at: number, note: number])[];
const melody: readonly Phrase[] = [
    [[2, 72], [4, 76], [7, 79]], [[0, 77], [6, 76], [10, 72]], [[4, 74], [7, 77], [10, 81]], [[0, 79], [11, 76]],
    [], [[3, 81], [6, 79], [8, 76], [12, 72]], [[2, 74], [10, 77]], [[0, 74], [8, 76], [14, 79]],
    [[0, 81], [6, 77], [10, 74]], [[2, 76], [7, 79]], [[0, 77], [4, 76], [6, 74], [10, 69]], [[4, 71], [8, 76], [12, 74]],
    [], [[3, 70], [6, 74], [10, 76], [13, 79]], [[0, 81], [10, 82], [13, 78]], [[2, 74], [10, 75], [14, 72]],
];
// The share of the melody's bars that play in the evening and at night; which ones changes each pass.
const melodyDensity = [0.9, 0.55] as const;
// A join's pickup into bar 1 and the chapter's end, on steps counted back from the landing; then
// the tag that opens the pass after the chapter's end.
const joinRun: Phrase = [[-4, 74], [-2, 76]];
const endingRun: Phrase = [[-6, 82], [-4, 80], [-2, 75]];
const tag: Phrase = [[0, 72], [2, 76], [4, 79], [6, 81], [10, 84]];
const joinRim = [0.3, 0.45, 0.6];

// Voice levels before the stems; the music bus sets the level of the whole soundtrack.
const keysLevel = 0.2;
const bassLevel = 0.17;
const kickLevel = 0.22;
const rimLevel = 0.16;
const hatLevel = 0.06;
const shakerLevel = 0.07;
const vibeLevel = 0.11;
const bedLevel = 0.015;
// The piano's FM index at the hammer, which decays fast to a fraction of it; night halves both.
const keysIndex = 1.6;

interface Key {
    carrier: OscillatorNode;
    modulator: OscillatorNode;
    index: GainNode;
}
interface Vibe {
    tone: OscillatorNode;
    partial: OscillatorNode;
    amp: GainNode;
    partialAmp: GainNode;
}
interface Rig {
    context: AudioContext;
    tone: BiquadFilterNode;
    stems: Record<Stem, GainNode>;
    melodySend: GainNode;
    keys: Key[];
    keysAmp: GainNode;
    bass: OscillatorNode[];
    bassAmp: GainNode;
    kick: OscillatorNode;
    kickAmp: GainNode;
    rimAmp: GainNode;
    hatAmp: GainNode;
    shakerAmp: GainNode;
    vibes: Vibe[];
}

let rig: Rig | null = null;
// The hour and the weather as the music hears them: the scene's, eased so neither can jump.
let night = 0;
let rain = 0;
// The audio time of step 0 of the loop, the next step to schedule, the audio time of the last one
// scheduled, and the step the loop last landed on (a pickup plays on the steps before it).
let origin = 0;
let nextStep = 0;
let scheduledUntil = 0;
let landStep = 0;
// Stage joins since the run's music began on bar 1; they land on the B and the A section in turn.
let joins = 0;
// Counts passes of the loop across landings, to vary the melody and the hats from one to the next.
let pass = 0;
// The pickup under way, the vibraphone voice to strike next and whether the next pass opens with the tag.
let pickup: { ending: boolean; struck: boolean } | null = null;
let vibeTurn = 0;
let tagDue = false;

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

// A fixed pseudo-random value from 0 to 1 for a step or bar number.
function chance(n: number): number
{
    const x = Math.sin(n * 127.1 + 11.7) * 43_758.5453;
    return x - Math.floor(x);
}

function stemLevels(): Record<Stem, number>
{
    return {
        keys: 1 - 0.25 * night,
        bass: 1 - 0.1 * night,
        kick: 1 - night,
        rim: 1 - 0.35 * night,
        hats: (1 - 0.35 * night) * (1 - rain),
        shaker: rain * (1 - 0.2 * night),
        melody: 1 - 0.2 * night,
    };
}

// Sets the stems, the melody's reverb and the lowpass for the eased hour and weather.
function applyScene(voices: Rig, glide: number): void
{
    const now = voices.context.currentTime;
    const levels = stemLevels();
    for (const stem of stemNames) {voices.stems[stem].gain.setTargetAtTime(levels[stem], now, glide);}
    voices.melodySend.gain.setTargetAtTime(0.45 + 0.5 * night, now, glide);
    voices.tone.frequency.setTargetAtTime(toneOpen * (1 - (1 - toneWet) * rain), now, glide);
}

function noiseBuffer(context: AudioContext, seconds: number, sample: () => number): AudioBuffer
{
    const length = Math.round(seconds * context.sampleRate);
    const buffer = new AudioBuffer({ length, numberOfChannels: 1, sampleRate: context.sampleRate });
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {data[i] = sample();}
    return buffer;
}

// Builds every voice, silent, and wires them through the stems and the lowpass into the music bus.
function build(context: AudioContext, bus: AudioNode, reverb: AudioNode): Rig
{
    const gain = (value: number, ...to: AudioNode[]): GainNode =>
    {
        const node = new GainNode(context, { gain: value });
        for (const next of to) {node.connect(next);}
        return node;
    };
    const filter = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode): BiquadFilterNode =>
    {
        const node = new BiquadFilterNode(context, { type, frequency, Q: q });
        node.connect(to);
        return node;
    };
    const osc = (type: OscillatorType, frequency: number, to: AudioNode): OscillatorNode =>
    {
        const node = new OscillatorNode(context, { type, frequency });
        node.connect(to);
        node.start();
        return node;
    };
    const pan = (value: number, to: AudioNode): StereoPannerNode =>
    {
        const node = new StereoPannerNode(context, { pan: value });
        node.connect(to);
        return node;
    };
    const loop = (buffer: AudioBuffer, ...to: AudioNode[]): void =>
    {
        const node = new AudioBufferSourceNode(context, { buffer, loop: true });
        for (const next of to) {node.connect(next);}
        node.start();
    };

    const tone = filter("lowpass", toneOpen, 0.5, bus);
    const stem = (send: number): GainNode => gain(0, tone, gain(send, reverb));
    const melodySend = gain(0.45, reverb);
    const stems = { keys: stem(0.16), bass: stem(0), kick: stem(0), rim: stem(0.12), hats: stem(0.04), shaker: stem(0.08), melody: gain(0, tone, melodySend) };

    // Electric piano: four FM notes, each a sine carrier with a sine modulator at the same pitch,
    // through a slow stereo tremolo; a slower oscillator leans on every pitch by a few cents.
    const tremolo = pan(0, stems.keys);
    const sway = gain(0.45);
    sway.connect(tremolo.pan);
    osc("sine", 1.7, sway);
    const keysAmp = gain(0, tremolo);
    const wobble = new OscillatorNode(context, { frequency: 0.31 });
    wobble.start();
    const keys = [0, 1, 2, 3].map(() =>
    {
        const carrier = osc("sine", 220, gain(0.25, keysAmp));
        const index = gain(0);
        index.connect(carrier.frequency);
        const modulator = osc("sine", 220, index);
        const lean = wobble.connect(gain(4));
        lean.connect(carrier.detune);
        lean.connect(modulator.detune);
        return { carrier, modulator, index };
    });

    // Bass: a sine with a little low-passed triangle over it.
    const bassAmp = gain(0, stems.bass);
    const bass = [osc("sine", 87, bassAmp), osc("triangle", 87, filter("lowpass", 420, 0.7, gain(0.45, bassAmp)))];

    // Drums: a sine kick; rim, hats and shaker cut from one noise source.
    const kickAmp = gain(0, stems.kick);
    const kick = osc("sine", 46, kickAmp);
    const rimAmp = gain(0, pan(-0.15, stems.rim));
    const hatAmp = gain(0, pan(0.25, stems.hats));
    const shakerAmp = gain(0, pan(-0.25, stems.shaker));
    loop(
        noiseBuffer(context, 2, () => Math.random() * 2 - 1),
        filter("bandpass", 1900, 3, rimAmp),
        filter("highpass", 7000, 0.7, hatAmp),
        filter("bandpass", 4600, 1.2, shakerAmp),
    );

    // Vibraphone: two voices taking turns so notes ring over each other, each a sine with a soft
    // partial two octaves up that dies sooner.
    const vibes = [-0.3, 0.3].map(side =>
    {
        const amp = gain(0, pan(side, stems.melody));
        const partialAmp = gain(0, amp);
        return { tone: osc("sine", 440, amp), partial: osc("sine", 1760, partialAmp), amp, partialAmp };
    });

    // The vinyl bed: quiet noise with the odd crackle, rounded off, under everything.
    loop(
        noiseBuffer(context, 5, () => Math.random() < 0.000_05 ? Math.sign(Math.random() - 0.5) : (Math.random() * 2 - 1) * 0.2),
        filter("highpass", 250, 0.5, filter("lowpass", 2600, 0.5, gain(bedLevel, tone))),
    );

    return { context, tone, stems, melodySend, keys, keysAmp, bass, bassAmp, kick, kickAmp, rimAmp, hatAmp, shakerAmp, vibes };
}

// Re-triggers a voice: its level heads for `peak` at `time`, then dies away after `hold`. Targets
// start from wherever the level is, so a note cutting the last one off doesn't click.
function strike(amp: GainNode, time: number, peak: number, hold: number, decay: number, attack = 0.003): void
{
    amp.gain.setTargetAtTime(peak, time, attack);
    amp.gain.setTargetAtTime(0, time + hold, decay);
}

// Strikes a chord on the piano: the index flashes for the tine's bell and falls back, and the
// level sinks slowly while held, then lets go.
function strikeKeys(voices: Rig, time: number, chord: Chord, velocity: number, seconds: number): void
{
    const index = keysIndex * (1 - 0.5 * night) * (0.6 + 0.4 * velocity);
    for (const [i, key] of voices.keys.entries())
    {
        const pitch = hertz(chord.keys[i] ?? chord.root);
        key.carrier.frequency.setValueAtTime(pitch, time);
        key.modulator.frequency.setValueAtTime(pitch, time);
        key.index.gain.setTargetAtTime(pitch * index, time, 0.002);
        key.index.gain.setTargetAtTime(pitch * index * 0.12, time + 0.012, 0.14);
    }
    const peak = keysLevel * velocity;
    voices.keysAmp.gain.setTargetAtTime(peak, time, 0.004);
    voices.keysAmp.gain.setTargetAtTime(peak * 0.45, time + 0.03, 0.5);
    voices.keysAmp.gain.setTargetAtTime(0, time + seconds, 0.08);
}

function pluckBass(voices: Rig, time: number, note: number, velocity: number, seconds: number, slide: boolean): void
{
    for (const voice of voices.bass)
    {
        if (slide) {voice.frequency.setTargetAtTime(hertz(note), time, 0.03);}
        else {voice.frequency.setValueAtTime(hertz(note), time);}
    }
    strike(voices.bassAmp, time, bassLevel * velocity, seconds * 0.9, 0.05, 0.008);
}

function strikeVibe(voices: Rig, time: number, note: number, velocity: number): void
{
    const vibe = voices.vibes[vibeTurn++ % voices.vibes.length];
    if (!vibe) {return;}
    vibe.tone.frequency.setValueAtTime(hertz(note), time);
    vibe.partial.frequency.setValueAtTime(hertz(note + 24), time);
    strike(vibe.amp, time, vibeLevel * velocity, 0.04, 0.5, 0.004);
    strike(vibe.partialAmp, time, 0.22, 0.01, 0.09, 0.002);
}

// A hat, or in the rain a shaker with a softer front; `n` varies the velocity from step to step.
function tick(voices: Rig, time: number, n: number, velocity: number, open: boolean): void
{
    const level = velocity * (0.75 + 0.5 * chance(n));
    const levels = stemLevels();
    if (levels.hats > 0) {strike(voices.hatAmp, time, hatLevel * level, 0.006, open ? 0.08 : 0.016, 0.001);}
    if (levels.shaker > 0) {strike(voices.shakerAmp, time, shakerLevel * level, 0.02, 0.035, 0.012);}
}

// The chord sounding at a step of a bar (bars wrap round the loop).
function chordAt(barIndex: number, beat: number): Chord
{
    const [first, second] = bars[barIndex % bars.length] ?? [fMaj9];
    return beat >= stepsPerBar / 2 && second ? second : first;
}

// A step before the landing: the held chord (struck on the first step, then changed four steps
// out), ticks, a run on the vibraphone and, at a stage join, a rim pickup.
function schedulePickup(voices: Rig, turn: { ending: boolean; struck: boolean }, n: number, time: number): void
{
    const late = n >= -4;
    if (!turn.struck || n === -4)
    {
        const chord = turn.ending ? late ? gb13 : gm9 : late ? c13 : c13sus;
        const seconds = -n * stepTime;
        strikeKeys(voices, time, chord, turn.struck ? 0.6 : 0.85, seconds);
        pluckBass(voices, time, chord.root, 0.8, seconds, turn.struck);
        turn.struck = true;
    }
    tick(voices, time, n, 0.6 * (hatLine[n & 15] ?? 0), false);
    const note = (turn.ending ? endingRun : joinRun).find(([at]) => at === n);
    if (note) {strikeVibe(voices, time, note[1], 1);}
    const rim = turn.ending ? 0 : joinRim[n + joinRim.length] ?? 0;
    if (rim) {strike(voices.rimAmp, time, rimLevel * rim, 0.012, 0.03, 0.001);}
}

// The piano's stab and the bass's note on a step of the loop, if any.
function scheduleHarmony(voices: Rig, barIndex: number, beat: number, varied: number, time: number): void
{
    const stab = comping[barIndex]?.find(([at]) => at === beat);
    if (stab)
    {
        const chord = stab[3] ? chordAt(barIndex + 1, 0) : chordAt(barIndex, beat);
        strikeKeys(voices, time, chord, stab[2] * (0.85 + 0.25 * chance(varied)), stab[1] * stepTime);
    }
    const pluck = bassLines[barIndex % bassLines.length]?.find(([at]) => at === beat);
    if (pluck)
    {
        const note = pluck[1] === approach ? chordAt(barIndex + 1, 0).root - 1 : chordAt(barIndex, beat).root + pluck[1];
        pluckBass(voices, time, note, pluck[3], pluck[2] * stepTime, beat === 0);
    }
}

function scheduleDrums(voices: Rig, barIndex: number, beat: number, varied: number, time: number): void
{
    const kick = night < 1 ? kickLines[barIndex % kickLines.length]?.[beat] ?? 0 : 0;
    if (kick)
    {
        voices.kick.frequency.setValueAtTime(105, time);
        voices.kick.frequency.exponentialRampToValueAtTime(46, time + 0.1);
        strike(voices.kickAmp, time, kickLevel * kick, 0.08, 0.06, 0.004);
    }
    const rim = (barIndex % 8 === 7 ? rimFill : barIndex % 4 === 3 ? rimPickup : rimLine)[beat] ?? 0;
    if (rim) {strike(voices.rimAmp, time, rimLevel * rim, 0.012, 0.03, 0.001);}
    // Now and then a hat is left out; the open one closes every second bar.
    if (chance(varied + 0.5) > 0.06) {tick(voices, time, varied, hatLine[beat] ?? 0, beat === openHatStep && barIndex % 2 === 1);}
}

// Schedules everything that sounds on one 16th step, at its audio time.
function scheduleStep(voices: Rig, n: number, time: number): void
{
    if (n < landStep)
    {
        if (pickup) {schedulePickup(voices, pickup, n - landStep, time);}
        return;
    }
    pickup = null;
    if (n >= landStep + stepsPerBar) {tagDue = false;}
    const barIndex = Math.floor(n / stepsPerBar) % bars.length;
    const beat = n % stepsPerBar;
    const round = pass + Math.floor(n / loopSteps);
    const varied = n + round * 37;
    scheduleHarmony(voices, barIndex, beat, varied, time);
    scheduleDrums(voices, barIndex, beat, varied, time);

    const tagged = tagDue && n < stepsPerBar;
    const density = melodyDensity[0] + (melodyDensity[1] - melodyDensity[0]) * night;
    if (tagged || chance(round * bars.length + barIndex + 0.25) < density)
    {
        const note = (tagged ? tag : melody[barIndex] ?? []).find(([at]) => at === beat);
        if (note) {strikeVibe(voices, time, note[1], 0.8 + 0.2 * chance(varied + 0.75));}
    }
}

// The audio time of a step: pairs of steps on an even grid, the second of each pair swung late.
function timeOf(n: number): number
{
    return origin + Math.floor(n / 2) * pairTime + (n & 1 ? swing * pairTime : 0);
}

// The first on-beat step at or after an audio time.
function stepFrom(time: number): number
{
    return 2 * Math.ceil((time - origin) / pairTime);
}

/**
 * Keeps the soundtrack scheduled a moment ahead of the audio clock; call it with every drawn frame.
 * It starts with the audio, on the first key or pointer press. After a stall it skips the missed
 * steps and carries on in time.
 */
export function scheduleMusic(): void
{
    if (!rig)
    {
        const output = audioOutput();
        if (!output) {return;}
        rig = build(output.context, output.music, output.reverb);
        night = clock.nightfall;
        rain = weather();
        applyScene(rig, 0.01);
        origin = output.context.currentTime + lead;
    }
    const now = rig.context.currentTime;
    if (timeOf(nextStep) < now) {nextStep = stepFrom(now);}
    while (timeOf(nextStep) < now + lookAhead)
    {
        scheduledUntil = timeOf(nextStep);
        scheduleStep(rig, nextStep, scheduledUntil);
        nextStep++;
    }
}

/**
 * Eases the music after the scene's hour and weather, one simulation step at a time, so that
 * neither a slow nightfall nor a fresh run's sudden dry sky makes a step in level.
 */
export function followScene(dt: number): void
{
    const ease = (from: number, to: number): number => from + Math.max(-dt / fadeTime, Math.min(dt / fadeTime, to - from));
    const hour = ease(night, clock.nightfall);
    const wet = ease(rain, weather());
    if (hour === night && wet === rain) {return;}
    night = hour;
    rain = wet;
    if (rig) {applyScene(rig, 0.03);}
}

/**
 * Leaves the loop for a pickup that lands on a downbeat `seconds` from now, as the next stage
 * opens. A stage join holds a dominant and lands on the first bar of the B and the A section in
 * turn, so that stages shorter than the loop still hear both; the chapter's end plays a resolving
 * turn and lands on bar 1 under a tag.
 */
export function playTurnaround(seconds: number, ending: boolean): void
{
    if (!rig) {return;}
    const now = rig.context.currentTime;
    const from = Math.max(now + lead, scheduledUntil + stepTime / 2);
    // Releases already scheduled past the pickup's start would cut its held chord short.
    rig.keysAmp.gain.cancelScheduledValues(from);
    rig.bassAmp.gain.cancelScheduledValues(from);
    pass += 1 + Math.max(0, Math.floor(nextStep / loopSteps));
    joins = ending ? 0 : joins + 1;
    landStep = joins % 2 ? sectionSteps : 0;
    origin = now + seconds - landStep * stepTime;
    nextStep = stepFrom(from);
    pickup = { ending, struck: false };
    tagDue = ending;
}

/** The loop bar now sounding, the 16th step the loop has reached since it last landed (on step 0 or a section's first), and each stem's level. */
export function musicState(): { bar: number; step: number; stems: Readonly<Record<Stem, number>> }
{
    const since = rig ? Math.max(0, rig.context.currentTime - origin) : 0;
    const step = Math.max(landStep, 2 * Math.floor(since / pairTime) + (since % pairTime >= swing * pairTime ? 1 : 0));
    return { bar: Math.floor(step / stepsPerBar) % bars.length, step, stems: stemLevels() };
}
