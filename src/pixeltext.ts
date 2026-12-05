import { context2d } from "./canvas.ts";
import { capHeight, drawText, lineHeight, measure, wrap } from "./pixelfont.ts";

// Mirrors each [data-pixel] element into a canvas of bare glyphs in the pixel font, one font pixel
// per UI pixel (--ui on the root, in CSS px), coloured by the element's CSS colour. The element
// keeps its text for screen readers and aria-live, visually hidden; its hidden attribute carries
// over. Shadows and outlines are CSS on the canvas (classes fx-drop, fx-outline, fx-glow from
// data-fx); boxes and frames come from signs (sign.ts).
//   data-pixel="bold"  the bold cut
//   data-wrap="<px>"   wraps lines to that many UI pixels
//   data-upper         draws in capitals, cropped to the cap height (no descender rows)
interface Mirror {
    source: HTMLElement;
    surface: HTMLCanvasElement;
}

function render({ source, surface }: Mirror): void
{
    const upper = source.hasAttribute("data-upper");
    const text = upper ? source.textContent.trim().toUpperCase() : source.textContent.trim();
    surface.hidden = source.hidden || text === "";
    if (surface.hidden) {return;}
    const bold = source.dataset.pixel === "bold";
    const lines = wrap(text, Number(source.dataset.wrap ?? Infinity), bold);
    const width = Math.max(...lines.map(line => measure(line, bold)));
    const height = (lines.length - 1) * lineHeight + (upper ? capHeight : lineHeight - 1);
    surface.width = width;
    surface.height = height;
    surface.style.setProperty("--w", String(width));
    surface.style.setProperty("--h", String(height));
    const ctx = context2d(surface);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = getComputedStyle(source).color;
    lines.forEach((line, index) =>
    {
        drawText(ctx, line, Math.floor((width - measure(line, bold)) / 2), index * lineHeight, bold);
    });
}

/** Mirrors one element into the pixel font and keeps it in step with its text. */
export function pixelate(source: HTMLElement): void
{
    const surface = document.createElement("canvas");
    surface.className = ["pixel-text", ...(source.dataset.fx ?? "").split(" ").filter(Boolean).map(fx => "fx-" + fx)].join(" ");
    surface.setAttribute("aria-hidden", "true");
    source.after(surface);
    const mirror = { source, surface };
    render(mirror);
    new MutationObserver(() =>
    {
        render(mirror);
    }).observe(source, { attributes: true, attributeFilter: ["hidden"], characterData: true, childList: true, subtree: true });
}

for (const source of document.querySelectorAll<HTMLElement>("[data-pixel]")) {pixelate(source);}
