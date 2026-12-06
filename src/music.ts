// The soundtrack: two 16-bar tunes written here as note data and played by the voices in
// voices.ts on the music bus. "Mothlight", a music-box waltz in E minor (3/4 at 84 BPM: a music
// box over a soft pad and a round bass, no drums), plays in the forest and the mountains; "Over
// the Log Bridge", medieval folk in D dorian (6/8 at 72 BPM: a wooden flute over a plucked lute, a
// drone, a frame drum and a tambourine), plays in the walled town. Both count twelve 16ths to the
// bar. A look-ahead scheduler places each step on the audio clock (step n sounds at a fixed offset
// from the loop's origin, so the timing can't drift) and skips missed steps after a stall. The
// stems follow the scene: as night falls the accompaniment thins and the lead gets wetter, and in a
// shower a lowpass closes over everything. A stage join holds a chord under a short run and lands
// on a section's first bar as the next stage opens, in the next stage's tune; the chapter's end
// lands on bar 1 under a rising tag.
// A note is made of its own few nodes, which are dropped when it has rung out; each tune keeps its
// stems, its room and its echo for good.

import { required } from "./assert.ts";
import { weather } from "./atmosphere.ts";
import { audioOutput } from "./audio.ts";
import { clock } from "./clock.ts";
import type { SceneName } from "./types.ts";
import { flute, frameDrum, pad, pluck, struck, sub, tambourine, type Voice } from "./voices.ts";

const stepsPerBar = 12;
const loopBars = 16;
const loopSteps = loopBars * stepsPerBar;
const sectionSteps = loopSteps / 2;
// Steps are scheduled this far ahead of the audio clock, in seconds; the first sounds after `lead`.
const lookAhead = 0.25;
const lead = 0.1;
// The stems cross from one hour or weather to another over these seconds at the fastest.
const fadeTime = 4;
// The lowpass over the whole soundtrack, and how far a full shower closes it.
const toneOpen = 14_000;
const toneWet = 0.25;

/** The layers of the two tunes, each with a level from 0 to 1. */
export type Stem = "box" | "boxLow" | "pad" | "bass" | "flute" | "lute" | "drone" | "drum" | "tambourine";
type TuneName = "mothlight" | "logBridge";

// A stem's notes: bars split by "|". A bar is "<note>:<steps>", "[<note> <note>]:<steps>" (a chord)
// and "_:<steps>" (a rest), adding up to twelve steps; a drum's bar is twelve characters, a digit
// for a hit of that strength and a dot for none. Fewer bars than the loop repeat.
interface Track {
    stem: Stem;
    voice: Voice;
    line: string;
    drum?: boolean;
    pan?: number;
    /** How much goes to the room and to the echo. */
    room?: number;
    echo?: number;
    /** The share of its length a note sounds for. */
    gate?: number;
}
interface Note {
    track: number;
    length: number;
    notes: readonly number[];
    velocity: number;
}
// What plays before a landing: chords held from the start, and a run on the lead counted in steps
// back from the landing.
interface Pickup {
    held: readonly (readonly [track: number, notes: string])[];
    run: readonly (readonly [before: number, note: string])[];
}
interface Tune {
    name: TuneName;
    stepTime: number;
    level: number;
    roomSeconds: number;
    /** The echo's delay in steps and its feedback; none without. */
    echo?: readonly [steps: number, feedback: number];
    /** The tracks, the lead first. */
    tracks: readonly Track[];
    levels(night: number, rain: number): Partial<Record<Stem, number>>;
    join: Pickup;
    ending: Pickup;
    /** The lead's first bar after the chapter's end: [step, note]. */
    tag: readonly (readonly [at: number, note: string])[];
}

const semitones: Partial<Record<string, number>> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

// The MIDI note of a name such as "f#3" or "bb4".
function midi(name: string): number
{
    const [, letter, accidental, octave] = /^([a-g])([#b]?)(\d)$/.exec(name) ?? [];
    const semitone = required(semitones[letter ?? ""], `the note "${name}"`);
    return 12 * (Number(octave) + 1) + semitone + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0);
}

const chord = (names: string): number[] => names.split(" ").map(midi);
// One bar for each chord of a progression, from a table of bars by chord name.
const bars = (progression: string, table: Partial<Record<string, string>>): string =>
    progression.split(" ").map(name => required(table[name], `a bar for ${name}`)).join("|");
// A bar of six eighths walking through a chord.
const eighths = (notes: string): string => notes.split(" ").map(note => `${note}:2`).join(" ");
const walks = (table: Record<string, string>): Record<string, string> =>
    Object.fromEntries(Object.entries(table).map(([name, notes]) => [name, eighths(notes)]));

const comb = [[1, 1, 0.38], [2, 0.3, 0.16], [5.43, 0.16, 0.04]] as const;
const waltz = "Em C G D Em C D Bm Am D G Em C D Em Em";
const mothlight: Tune = {
    name: "mothlight",
    stepTime: 60 / 84 / 4,
    level: 1.26,
    roomSeconds: 2.6,
    echo: [4, 0.25],
    tracks: [
        {
            stem: "box", voice: struck(0.2, comb), room: 0.45, echo: 0.12, pan: 0.15,
            line: [
                "b5:4 e6:4 d6:4", "c6:8 g5:4", "b5:4 d6:4 b5:4", "a5:8 f#5:4",
                "g5:4 b5:4 e6:4", "g6:8 e6:4", "f#6:4 d6:4 a5:4", "b5:12",
                "c6:4 e6:4 c6:4", "d6:4 f#6:4 d6:4", "b5:8 d6:4", "e6:8 b5:4",
                "c6:4 e6:4 g6:4", "f#6:8 d6:4", "e6:12", "_:4 e5:4 g5:4",
            ].join("|"),
        },
        {
            stem: "boxLow", voice: struck(0.075, comb), room: 0.35, pan: -0.2,
            line: bars(waltz, walks({ Em: "e3 b3 e4 g4 e4 b3", C: "c3 g3 c4 e4 c4 g3", G: "g3 b3 d4 g4 d4 b3", D: "d3 a3 d4 f#4 d4 a3", Bm: "b2 f#3 b3 d4 b3 f#3", Am: "a2 e3 a3 c4 a3 e3" })),
        },
        {
            stem: "pad", voice: pad(0.035, 800, 0.8, 0.6), room: 0.4, gate: 1,
            line: bars(waltz, { Em: "[e3 g3 b3]:12", C: "[e3 g3 c4]:12", G: "[d3 g3 b3]:12", D: "[d3 f#3 a3]:12", Bm: "[d3 f#3 b3]:12", Am: "[e3 a3 c4]:12" }),
        },
        {
            stem: "bass", voice: sub(0.07), gate: 0.95,
            line: bars(waltz, { Em: "e2:12", C: "c2:12", G: "g2:12", D: "d2:12", Bm: "b2:12", Am: "a2:12" }),
        },
    ],
    // Night thins the low comb and the bass; a shower hushes the low comb.
    levels: (night, rain) => ({ box: 1 - 0.1 * night, boxLow: (1 - 0.45 * night) * (1 - 0.4 * rain), pad: 1, bass: 1 - 0.3 * night }),
    join: { held: [[2, "d3 f#3 a3"], [3, "d2"]], run: [[4, "f#5"], [2, "a5"]] },
    ending: { held: [[2, "d3 f#3 b3"], [3, "b2"]], run: [[6, "f#5"], [3, "d5"]] },
    tag: [[0, "e5"], [2, "g5"], [4, "b5"], [8, "e6"]],
};

const jig = "Dm C Dm Am Dm C G Dm F C Dm Am F G Am Dm";
const logBridge: Tune = {
    name: "logBridge",
    stepTime: 60 / 72 / 6,
    level: 1,
    roomSeconds: 2,
    tracks: [
        {
            stem: "flute", voice: flute(0.2), room: 0.35, pan: 0.1, gate: 0.92,
            line: [
                "d5:4 e5:2 f5:4 a5:2", "g5:6 e5:4 c5:2", "d5:4 f5:2 a5:4 g5:2", "e5:8 _:2 a4:2",
                "d5:4 e5:2 f5:4 a5:2", "c6:6 g5:4 e5:2", "d5:2 g5:2 b5:2 a5:4 g5:2", "f5:2 e5:2 d5:8",
                "a5:4 c6:2 a5:4 f5:2", "g5:4 e5:2 g5:6", "f5:4 a5:2 d6:4 c6:2", "a5:6 e5:6",
                "a5:4 c6:2 a5:4 f5:2", "b5:4 d6:2 b5:4 g5:2", "a5:2 g5:2 e5:2 c5:2 e5:2 g5:2", "d5:10 _:2",
            ].join("|"),
        },
        {
            stem: "lute", voice: pluck(0.26, 0.55, 1.3), room: 0.18, pan: -0.25,
            line: bars(jig, walks({ Dm: "d3 a3 d4 f4 d4 a3", C: "c3 g3 c4 e4 c4 g3", Am: "a2 e3 a3 c4 a3 e3", G: "g2 d3 g3 b3 g3 d3", F: "f2 c3 f3 a3 f3 c3" })),
        },
        {
            stem: "drone", voice: pad(0.035, 600, 0.3, 0.4), room: 0.2, gate: 1,
            line: bars(jig, { Dm: "[d2 a2]:12", C: "[c2 g2]:12", Am: "[a2 e3]:12", G: "[g2 d3]:12", F: "[f2 c3]:12" }),
        },
        { stem: "drum", voice: frameDrum(0.22, 110, 62, 0.09, 0.5), room: 0.12, drum: true, line: "9.....6..4..|9.....6.....|9.....6..4..|9.....6.4.5." },
        { stem: "tambourine", voice: tambourine(0.08), room: 0.1, pan: 0.3, drum: true, line: "..5.5...5.5." },
    ],
    // At night the frame drum leaves and the tambourine softens; a shower stops the tambourine.
    levels: (night, rain) => ({ flute: 1 - 0.15 * night, lute: 1, drone: 1, drum: 1 - night, tambourine: (1 - 0.5 * night) * (1 - rain) }),
    join: { held: [[2, "c2 g2"], [1, "c3 g3 c4 e4"]], run: [[4, "e5"], [2, "c5"]] },
    ending: { held: [[2, "a2 e3"], [1, "a2 e3 a3 c4"]], run: [[4, "c5"], [2, "e5"]] },
    tag: [[0, "d5"], [2, "f5"], [4, "a5"], [6, "d6"]],
};

// A written bar as the notes in it, each with the step of the bar it starts on, and the bar's length.
function readBar(source: string, drum: boolean): { starts: (Omit<Note, "track"> & { at: number })[]; length: number }
{
    const starts = [];
    let at = 0;
    if (drum)
    {
        for (const [index, hit] of source.split("").entries())
        {
            if (hit !== ".") {starts.push({ at: index, length: 1, notes: [0], velocity: Number(hit) / 9 });}
        }
        return { starts, length: source.length };
    }
    for (const token of source.match(/\[[^\]]+\]:\d+|\S+/g) ?? [])
    {
        const [, head = "_", count = "0"] = /^(\[[^\]]+\]|[^:]+):(\d+)$/.exec(token) ?? [];
        if (head !== "_") {starts.push({ at, length: Number(count), notes: chord(head.replaceAll(/[[\]]/g, "")), velocity: 1 });}
        at += Number(count);
    }
    return { starts, length: at };
}

// Every step of a tune's loop with the notes that start on it.
function compile(tune: Tune): Note[][]
{
    const steps: Note[][] = Array.from({ length: loopSteps }, () => []);
    for (const [track, { line, drum = false, stem }] of tune.tracks.entries())
    {
        const written = line.split("|");
        for (let bar = 0; bar < loopBars; bar++)
        {
            const { starts, length } = readBar(required(written[bar % written.length], "a bar"), drum);
            if (length !== stepsPerBar) {throw new Error(`Mosslight's ${tune.name} has ${String(length)} steps in bar ${String(bar + 1)} of its ${stem}.`);}
            for (const { at, ...note } of starts) {required(steps[bar * stepsPerBar + at], "a step").push({ track, ...note });}
        }
    }
    return steps;
}

const scores: Record<TuneName, Note[][]> = { mothlight: compile(mothlight), logBridge: compile(logBridge) };

/** The tune a scene plays: the folk tune in the walled town, the music-box waltz everywhere else. */
function tuneFor(scene: SceneName): Tune
{
    return scene === "city" ? logBridge : mothlight;
}

// A tune's lasting nodes: for each track the stem's gain, which notes play into through a run's
// inputs, and the lead's send to the room, which night opens.
interface Band {
    stems: GainNode[];
    leadRoom: GainNode | null;
}
interface Rig {
    context: AudioContext;
    tone: BiquadFilterNode;
    bands: Record<TuneName, Band>;
}

let rig: Rig | null = null;
let tune = mothlight;
// The inputs of the stretch of music now playing, one for each track of its tune; a turn to
// another stretch fades them, which also ends the notes still ringing in it.
let run: GainNode[] = [];
// The hour and the weather as the music hears them: the scene's, eased so neither can jump.
let night = 0;
let rain = 0;
// The audio time of step 0 of the loop, the next step to schedule, the audio time of the last one
// scheduled, and the step the loop last landed on.
let origin = 0;
let nextStep = 0;
let scheduledUntil = 0;
let landStep = 0;
// Stage joins since the tune began on bar 1; they land on the B and the A section in turn.
let joins = 0;
// Whether the bar after the landing plays the tag, and a count of notes that varies their strength.
let tagDue = false;
let played = 0;

// A fixed pseudo-random value from 0 to 1 for a number.
function chance(n: number): number
{
    const x = Math.sin(n * 127.1 + 11.7) * 43_758.5453;
    return x - Math.floor(x);
}

// Decaying stereo noise, low-passed as it is written: a dark room of some seconds.
function room(context: AudioContext, seconds: number): AudioBuffer
{
    const length = Math.round(seconds * context.sampleRate);
    const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: context.sampleRate });
    for (let channel = 0; channel < 2; channel++)
    {
        const data = buffer.getChannelData(channel);
        let smooth = 0;
        for (let i = 0; i < length; i++)
        {
            const t = i / length;
            smooth += 0.3 * (Math.random() * 2 - 1 - smooth);
            data[i] = smooth * Math.exp(-5 * t) * (1 - t);
        }
    }
    return buffer;
}

// Builds a tune's stems, room and echo, wired into the lowpass.
function band(context: AudioContext, from: Tune, to: AudioNode): Band
{
    const gain = (value: number, next: AudioNode): GainNode =>
    {
        const node = new GainNode(context, { gain: value });
        node.connect(next);
        return node;
    };
    const bus = gain(from.level, to);
    const reverb = new ConvolverNode(context, { buffer: room(context, from.roomSeconds) });
    reverb.connect(bus);
    const [echoSteps, feedback] = from.echo ?? [1, 0];
    const delay = new DelayNode(context, { delayTime: echoSteps * from.stepTime, maxDelayTime: 2 });
    const dark = new BiquadFilterNode(context, { type: "lowpass", frequency: 2600, Q: 0.5 });
    delay.connect(dark);
    dark.connect(bus);
    dark.connect(gain(feedback, delay));
    let leadRoom: GainNode | null = null;
    const stems = from.tracks.map((track, index) =>
    {
        const pan = new StereoPannerNode(context, { pan: track.pan ?? 0 });
        pan.connect(bus);
        const stem = gain(0, pan);
        if (track.room)
        {
            const send = gain(track.room, reverb);
            stem.connect(send);
            if (index === 0) {leadRoom = send;}
        }
        if (track.echo) {stem.connect(gain(track.echo, delay));}
        return stem;
    });
    return { stems, leadRoom };
}

function stemLevels(of: Tune): Partial<Record<Stem, number>>
{
    return of.levels(night, rain);
}

// Sets every stem, the leads' room and the lowpass for the eased hour and weather.
function applyScene(voices: Rig, glide: number): void
{
    const now = voices.context.currentTime;
    for (const each of [mothlight, logBridge])
    {
        const levels = stemLevels(each);
        const { stems, leadRoom } = voices.bands[each.name];
        for (const [index, track] of each.tracks.entries()) {stems[index]?.gain.setTargetAtTime(levels[track.stem] ?? 1, now, glide);}
        leadRoom?.gain.setTargetAtTime((each.tracks[0]?.room ?? 0) * (1 + night), now, glide);
    }
    voices.tone.frequency.setTargetAtTime(toneOpen * (1 - (1 - toneWet) * rain), now, glide);
}

// Starts a stretch of the current tune: fresh inputs into its stems.
function startRun(voices: Rig): void
{
    run = voices.bands[tune.name].stems.map(stem =>
    {
        const input = new GainNode(voices.context, { gain: 1 });
        input.connect(stem);
        return input;
    });
}

// Fades the stretch now playing from an audio time on; the room and the echo ring on.
function endRun(at: number): void
{
    const ended = run;
    for (const input of ended) {input.gain.setTargetAtTime(0, at, 0.06);}
    setTimeout(() => { for (const input of ended) {input.disconnect();} }, 5000);
}

// Plays notes on a track of the current tune, for a number of seconds.
function play(voices: Rig, track: number, time: number, notes: readonly number[], seconds: number, velocity: number): void
{
    const out = run[track];
    const { voice, gate = 0.9 } = required(tune.tracks[track], "a track");
    if (!out) {return;}
    for (const note of notes) {voice(voices.context, out, time, note, seconds * gate, velocity * (0.9 + 0.2 * chance(played++)));}
}

// Schedules everything that starts on one 16th step, at its audio time.
function scheduleStep(voices: Rig, n: number, time: number): void
{
    const sinceLanding = n - landStep;
    if (sinceLanding >= stepsPerBar) {tagDue = false;}
    const levels = stemLevels(tune);
    for (const note of scores[tune.name][n % loopSteps] ?? [])
    {
        const stem = tune.tracks[note.track]?.stem;
        // A silent stem's notes are left out, and the tag takes the lead's place.
        if (tagDue && note.track === 0 || stem && (levels[stem] ?? 1) <= 0) {continue;}
        play(voices, note.track, time, note.notes, note.length * tune.stepTime, note.velocity);
    }
    const tagged = tagDue ? tune.tag.find(([at]) => at === sinceLanding) : undefined;
    if (tagged) {play(voices, 0, time, [midi(tagged[1])], 4 * tune.stepTime, 1);}
}

const timeOf = (n: number): number => origin + n * tune.stepTime;

// Leaves the stretch now playing and puts a tune's step `at` on an audio time.
function turnTo(voices: Rig, next: Tune, from: number, at: number, landing: number): void
{
    endRun(from);
    tune = next;
    startRun(voices);
    landStep = at;
    origin = landing - at * tune.stepTime;
    nextStep = at;
}

/**
 * Keeps the soundtrack scheduled a moment ahead of the audio clock; call it with every drawn frame,
 * with the scene of the stage being played and whether a stage join is under way. It starts with
 * the audio, on the first key or pointer press, in the scene's tune, and changes tune when the
 * scene does without a join (a fresh run). After a stall it skips the missed steps and carries on
 * in time.
 */
export function scheduleMusic(scene: SceneName, joining: boolean): void
{
    if (!rig)
    {
        const output = audioOutput();
        if (!output) {return;}
        const { context } = output;
        const tone = new BiquadFilterNode(context, { type: "lowpass", frequency: toneOpen, Q: 0.5 });
        tone.connect(output.music);
        rig = { context, tone, bands: { mothlight: band(context, mothlight, tone), logBridge: band(context, logBridge, tone) } };
        night = clock.nightfall;
        rain = weather();
        applyScene(rig, 0.01);
        tune = tuneFor(scene);
        startRun(rig);
        origin = context.currentTime + lead;
    }
    const now = rig.context.currentTime;
    if (!joining && tuneFor(scene) !== tune)
    {
        joins = 0;
        tagDue = false;
        const from = Math.max(now + lead, scheduledUntil + 0.02);
        turnTo(rig, tuneFor(scene), from, 0, from);
    }
    if (timeOf(nextStep) < now) {nextStep = Math.max(nextStep, Math.ceil((now - origin) / tune.stepTime));}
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
 * opens, in the tune of that stage's scene: a held chord under a short run on the lead. A stage
 * join lands on the first bar of the B and the A section in turn, so that stages shorter than the
 * loop still hear both; a change of tune and the chapter's end land on bar 1, the end under a tag.
 */
export function playTurnaround(seconds: number, ending: boolean, scene: SceneName): void
{
    if (!rig) {return;}
    const now = rig.context.currentTime;
    const from = Math.max(now + lead, scheduledUntil + 0.02);
    const landing = Math.max(now + seconds, from + 0.2);
    const next = tuneFor(scene);
    joins = ending || next !== tune ? 0 : joins + 1;
    tagDue = ending;
    turnTo(rig, next, from, joins % 2 ? sectionSteps : 0, landing);
    const pickup = ending ? tune.ending : tune.join;
    for (const [track, notes] of pickup.held) {play(rig, track, from, chord(notes), landing - from, 0.85);}
    for (const [before, note] of pickup.run)
    {
        const time = landing - before * tune.stepTime;
        if (time >= from) {play(rig, 0, time, [midi(note)], 2 * tune.stepTime, 0.9);}
    }
}

/** The tune playing, the loop bar now sounding, the 16th step the loop has reached since it last landed (on step 0 or a section's first), and each of the tune's stems' levels. */
export function musicState(): { tune: TuneName; bar: number; step: number; stems: Readonly<Partial<Record<Stem, number>>> }
{
    const since = rig ? rig.context.currentTime - origin : 0;
    const step = Math.max(landStep, Math.floor(since / tune.stepTime));
    return { tune: tune.name, bar: Math.floor(step / stepsPerBar) % loopBars, step, stems: stemLevels(tune) };
}
