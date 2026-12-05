import { context2d } from "./canvas.ts";
import { drawText, lineHeight, measure, wrap } from "./pixelfont.ts";

// Mirrors each [data-pixel] overlay element into a canvas of bare glyphs in the pixel font, wrapped
// in a span that carries the box and the effects in CSS. The element keeps its text for screen
// readers and aria-live, visually hidden; its hidden attribute carries over.
//   data-pixel="bold"  strikes the glyphs twice
//   data-wrap="<px>"   wraps lines to that many game pixels
//   data-size="<n>"    text pixel size relative to a game pixel (default ?text=, else 1)
//   data-fx="<list>"   any of box, drop, outline, glow (default ?fx=, else "box drop")
const params = new URLSearchParams(location.search);
const defaultSize = Number(params.get("text") ?? 1);
const defaultFx = params.get("fx") ?? "box drop";

interface Mirror {
    source: HTMLElement;
    frame: HTMLSpanElement;
    surface: HTMLCanvasElement;
}
const mirrors: Mirror[] = [];

function gameScale(): number
{
    return Number(document.documentElement.style.getPropertyValue("--px")) || 1;
}

// A text pixel of `size` game pixels, snapped to whole device pixels so the glyphs stay crisp.
function textScale(size: number): number
{
    const device = Math.max(1, Math.round(gameScale() * size * devicePixelRatio));
    return device / devicePixelRatio;
}

function render({ source, frame, surface }: Mirror): void
{
    const text = source.textContent.trim();
    frame.hidden = source.hidden || text === "";
    if (frame.hidden) {return;}
    const bold = source.dataset.pixel === "bold";
    const size = Number(source.dataset.size ?? defaultSize);
    const scale = textScale(size);
    const maxWidth = Number(source.dataset.wrap ?? Infinity) * gameScale() / scale;
    const lines = wrap(text, maxWidth, bold);
    const width = Math.max(...lines.map(line => measure(line, bold)));
    const height = lines.length * lineHeight - 1;
    surface.width = width;
    surface.height = height;
    frame.style.setProperty("--t", String(scale));
    surface.style.setProperty("--w", String(width));
    surface.style.setProperty("--h", String(height));
    frame.className = "pixel-text " + (source.dataset.fx ?? defaultFx).split(" ").map(fx => "fx-" + fx).join(" ");
    const style = getComputedStyle(source);
    frame.style.setProperty("--box", style.backgroundColor);
    const ctx = context2d(surface);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = style.color;
    lines.forEach((line, index) =>
    {
        drawText(ctx, line, Math.floor((width - measure(line, bold)) / 2), index * lineHeight, bold);
    });
}

/** Mirrors one overlay element into the pixel font and keeps it in step with its text. */
export function pixelate(source: HTMLElement): void
{
    const frame = document.createElement("span");
    const surface = document.createElement("canvas");
    frame.setAttribute("aria-hidden", "true");
    frame.append(surface);
    source.after(frame);
    const mirror = { source, frame, surface };
    mirrors.push(mirror);
    render(mirror);
    new MutationObserver(() =>
    {
        render(mirror);
    }).observe(source, { attributes: true, attributeFilter: ["hidden"], characterData: true, childList: true, subtree: true });
}

// The game's scale changes on resize (canvas.ts announces it); every mirror redraws for it.
window.addEventListener("pixelscale", () =>
{
    for (const mirror of mirrors) {render(mirror);}
});

for (const source of document.querySelectorAll<HTMLElement>("[data-pixel]")) {pixelate(source);}

// Spike: ?textlab lays the variants side by side over the running game, to compare readability.
if (params.has("textlab"))
{
    const variants: [string, string, string][] = [
        ["1", "box", "box, no shadow"],
        ["1", "box drop", "box + drop shadow"],
        ["1", "drop", "drop shadow only"],
        ["1", "outline", "outline"],
        ["1", "outline glow", "outline + glow"],
        ["1.5", "box drop", "1.5x box + drop"],
        ["1.5", "outline", "1.5x outline"],
        ["0.75", "outline", "0.75x outline"],
    ];
    const lab = document.createElement("div");
    lab.className = "textlab";
    for (const [size, fx, label] of variants)
    {
        const line = document.createElement("span");
        line.dataset.pixel = size === "1.5" ? "bold" : "";
        line.dataset.size = size;
        line.dataset.fx = fx;
        line.textContent = `${label} · Stage 1 of 3 · Moths 3/7`;
        lab.append(line);
    }
    document.querySelector("main")?.append(lab);
    for (const line of lab.querySelectorAll<HTMLElement>("[data-pixel]")) {pixelate(line);}
}
