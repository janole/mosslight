import { fileURLToPath, pathToFileURL } from "node:url";
import { launchBrowser } from "../launch-browser.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
// The built single-file game, so captures check what players open. Run `vite build` first.
export const gamePage = pathToFileURL(root + "dist/index.html").href;

// Opens the game from a file with networking off, the way a player double-clicks it, and
// freezes the frame loop so only the harness advances the scene.
// Starts on GitHub's runners only (see launch-browser.mjs).
// Query selects a test stage, e.g. "?stage=long".
export async function openGame(query = "") {
    const browser = await launchBrowser();
    const context = await browser.newContext({ offline: true, viewport: { width: 960, height: 540 } });
    await context.route(url => !url.href.startsWith("file:"), route => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error));
    await page.addInitScript(() => {
        window.requestAnimationFrame = () => 0;
        window.cancelAnimationFrame = () => {};
    });
    await page.goto(gamePage + query);
    await page.waitForFunction(() => typeof window.mosslight?.draw === "function");
    if (errors.length) throw errors[0];
    return { browser, page };
}

// Returns the canvas buffer as PNG bytes: its own 480 × 270 pixels, unscaled.
export async function capture(page, scene) {
    const dataUrl = await page.evaluate(scene => {
        const game = window.mosslight;
        const { camera, canvas, level } = game;
        game.setClock({ play: scene.time, weather: scene.time, nightfall: scene.nightfall ?? 0 });
        game.setDemonstrating(false);
        game.setJar(scene.jar ?? []);
        game.setTraveler({ ...game.traveler, ...scene.traveler });
        camera.x = scene.camera ?? Math.max(0, Math.min(level.width - canvas.width,
            game.traveler.x - canvas.width * 0.42));
        camera.y = 0;
        game.draw();
        return canvas.toDataURL("image/png");
    }, scene);
    return Buffer.from(dataUrl.split(",")[1], "base64");
}

// Counts differing pixels between two PNGs in the browser, and paints a diff image that
// dims matching pixels and marks differing ones in magenta.
export async function comparePngs(page, expected, actual) {
    const result = await page.evaluate(async ([a, b]) => {
        const load = async src => {
            const image = new Image();
            image.src = "data:image/png;base64," + src;
            await image.decode();
            const c = document.createElement("canvas");
            c.width = image.width;
            c.height = image.height;
            const g = c.getContext("2d");
            g.drawImage(image, 0, 0);
            return g.getImageData(0, 0, c.width, c.height);
        };
        const [x, y] = [await load(a), await load(b)];
        if (x.width !== y.width || x.height !== y.height) {
            return { size: `${x.width}×${x.height} vs ${y.width}×${y.height}`, differing: x.width * x.height };
        }
        const out = new ImageData(x.width, x.height);
        let differing = 0;
        for (let i = 0; i < x.data.length; i += 4) {
            const same = x.data[i] === y.data[i] && x.data[i + 1] === y.data[i + 1] &&
                x.data[i + 2] === y.data[i + 2] && x.data[i + 3] === y.data[i + 3];
            if (!same) differing++;
            const grey = (x.data[i] + x.data[i + 1] + x.data[i + 2]) / 12;
            out.data.set(same ? [grey, grey, grey, 255] : [255, 0, 255, 255], i);
        }
        if (!differing) return { differing, total: x.width * x.height };
        const c = document.createElement("canvas");
        c.width = x.width;
        c.height = x.height;
        c.getContext("2d").putImageData(out, 0, 0);
        return { differing, total: x.width * x.height, diff: c.toDataURL("image/png").split(",")[1] };
    }, [expected.toString("base64"), actual.toString("base64")]);
    if (result.diff) result.diff = Buffer.from(result.diff, "base64");
    return result;
}
