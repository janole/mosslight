// Every sound is synthesized with the Web Audio API: no audio files. One context, made on the first
// key or pointer press (browsers block audio until a gesture), feeds a master gain (mute) through a
// gentle limiter. Under the master sit a music bus, with a lowpass the moth journal closes, and an
// SFX bus; a short, dark reverb returns into the music bus. M toggles mute, kept across reloads
// where storage allows.

// The music sits low, leaving headroom for effects. The open journal pushes it about 6 dB down and
// behind a 1.2 kHz lowpass, like music from the next room, easing in and out over half a second.
const musicLevel = 0.5;
const duckLevel = 0.5;
const duckCutoff = 1200;
const duckEase = 0.12;
const reverbSeconds = 1.4;
const storageKey = "mosslight.muted";

interface Graph {
    context: AudioContext;
    master: GainNode;
    music: GainNode;
    musicFilter: BiquadFilterNode;
    reverb: GainNode;
    sfx: GainNode;
}

let graph: Graph | null = null;
let muted = loadMuted();
let ducked = false;

function loadMuted(): boolean
{
    try
    {
        return localStorage.getItem(storageKey) === "1";
    }
    catch
    {
        return false;
    }
}

function saveMuted(): void
{
    try
    {
        localStorage.setItem(storageKey, muted ? "1" : "0");
    }
    catch
    {
        // Storage can be unavailable from file://; the choice then lasts for the session.
    }
}

// Decaying stereo noise, low-passed as it is written so the room sounds dark rather than splashy.
function impulse(context: AudioContext): AudioBuffer
{
    const length = Math.round(reverbSeconds * context.sampleRate);
    const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: context.sampleRate });
    for (let channel = 0; channel < 2; channel++)
    {
        const data = buffer.getChannelData(channel);
        let smooth = 0;
        for (let i = 0; i < length; i++)
        {
            const t = i / length;
            smooth += 0.2 * (Math.random() * 2 - 1 - smooth);
            data[i] = smooth * Math.exp(-5 * t) * (1 - t);
        }
    }
    return buffer;
}

// The music lowpass when the journal is closed: wide open, below Nyquist.
function openCutoff(context: AudioContext): number
{
    return Math.min(20_000, context.sampleRate / 2);
}

function build(): Graph
{
    const context = new AudioContext();
    const limiter = new DynamicsCompressorNode(context, { threshold: -6, knee: 6, ratio: 12, attack: 0.003, release: 0.25 });
    const master = new GainNode(context, { gain: muted ? 0 : 1 });
    const musicFilter = new BiquadFilterNode(context, {
        type: "lowpass",
        frequency: ducked ? duckCutoff : openCutoff(context),
        Q: 0.7,
    });
    const music = new GainNode(context, { gain: ducked ? musicLevel * duckLevel : musicLevel });
    const sfx = new GainNode(context, { gain: 1 });
    const reverb = new GainNode(context, { gain: 1 });
    reverb.connect(new ConvolverNode(context, { buffer: impulse(context) })).connect(music);
    music.connect(musicFilter).connect(master);
    sfx.connect(master);
    master.connect(limiter).connect(context.destination);
    return { context, master, music, musicFilter, reverb, sfx };
}

// Builds the graph on the first gesture and resumes a suspended context on later ones.
function unlock(): void
{
    graph ??= build();
    if (!document.hidden && graph.context.state === "suspended") {void graph.context.resume();}
}

function toggleMute(): void
{
    muted = !muted;
    saveMuted();
    if (graph) {graph.master.gain.setTargetAtTime(muted ? 0 : 1, graph.context.currentTime, 0.02);}
}

// Listens in the capture phase, registered before the journal's listener, so the first key counts
// even when it opens the journal, and M mutes with the journal open too.
window.addEventListener(
    "keydown",
    event =>
    {
        unlock();
        if (event.code !== "KeyM" || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {return;}
        toggleMute();
    },
    { capture: true },
);
window.addEventListener("pointerdown", unlock, { capture: true });
document.addEventListener("visibilitychange", () =>
{
    if (!graph) {return;}
    if (document.hidden) {void graph.context.suspend();}
    else {void graph.context.resume();}
});

/**
 * Pushes the music down and behind a lowpass while the journal is open, and brings it back after;
 * cheap when nothing changed, so it can run every frame.
 */
export function duckMusic(on: boolean): void
{
    if (on === ducked) {return;}
    ducked = on;
    if (!graph) {return;}
    const now = graph.context.currentTime;
    graph.music.gain.setTargetAtTime(on ? musicLevel * duckLevel : musicLevel, now, duckEase);
    graph.musicFilter.frequency.setTargetAtTime(on ? duckCutoff : openCutoff(graph.context), now, duckEase);
}

/** Where sounds play: the context, the music bus, the reverb send that returns into it and the SFX bus; null before the first gesture. */
export function audioOutput(): Pick<Graph, "context" | "music" | "reverb" | "sfx"> | null
{
    return graph;
}

/** The context's state ("none" before the first gesture) and whether audio is muted. */
export function audioState(): { state: AudioContextState | "none"; muted: boolean }
{
    return { state: graph?.context.state ?? "none", muted };
}
