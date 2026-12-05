import { context2d } from "./canvas.ts";
import { drawText, lineHeight, measure, wrap } from "./pixelfont.ts";

// Mirrors each [data-pixel] overlay element into a canvas drawn in the pixel font, in game pixels,
// which CSS scales by the game's own factor (--px). The element keeps its text for screen readers
// and aria-live, visually hidden; its hidden attribute carries over. data-pixel="bold" strikes the
// glyphs twice, data-wrap="<px>" wraps lines to that width.
const padX = 4;
const padY = 2;

function render(source: HTMLElement, surface: HTMLCanvasElement): void
{
    const text = source.textContent.trim();
    surface.hidden = source.hidden || text === "";
    if (surface.hidden) {return;}
    const bold = source.dataset.pixel === "bold";
    const maxWidth = Number(source.dataset.wrap ?? Infinity);
    const lines = wrap(text, maxWidth, bold);
    const width = Math.max(...lines.map(line => measure(line, bold))) + padX * 2;
    const height = lines.length * lineHeight - 1 + padY * 2;
    surface.width = width;
    surface.height = height;
    surface.style.setProperty("--w", String(width));
    surface.style.setProperty("--h", String(height));
    const style = getComputedStyle(source);
    const ctx = context2d(surface);
    ctx.fillStyle = style.backgroundColor;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = style.color;
    lines.forEach((line, index) =>
    {
        const left = Math.floor((width - measure(line, bold)) / 2);
        drawText(ctx, line, left, padY + index * lineHeight, bold);
    });
}

for (const source of document.querySelectorAll<HTMLElement>("[data-pixel]"))
{
    const surface = document.createElement("canvas");
    surface.className = "pixel-text";
    surface.setAttribute("aria-hidden", "true");
    source.after(surface);
    render(source, surface);
    new MutationObserver(() =>
    {
        render(source, surface);
    }).observe(source, { attributes: true, attributeFilter: ["hidden"], characterData: true, childList: true, subtree: true });
}
