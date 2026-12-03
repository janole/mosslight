export const canvas = document.querySelector("canvas");
export const ctx = canvas.getContext("2d", { alpha: false });
ctx.imageSmoothingEnabled = false;

export function resize() {
    const fit = Math.min(innerWidth / canvas.width, innerHeight / canvas.height);
    const scale = fit >= 1 ? Math.floor(fit) : fit;
    canvas.style.width = canvas.width * scale + "px";
    canvas.style.height = canvas.height * scale + "px";
}

export function seededRandom(seed) {
    let state = seed >>> 0;
    return function () {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}

export const camera = { x: 0, y: 0 };
export function fillWorldRect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x - camera.x), Math.round(y - camera.y), width, height);
}
