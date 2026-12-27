// Saves every baseline scene as a PNG. `pnpm run baseline:update` writes the reference set.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { capture, openGame } from "./browser.mjs";
import { scenesByQuery } from "./scenes.mjs";
import { requireRunner } from "../launch-browser.mjs";

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? process.argv[outArg + 1] : fileURLToPath(new URL("../../baseline/reference/", import.meta.url));

// Before the old captures are cleared, not after.
requireRunner();
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const [query, scenes] of scenesByQuery()) {
    const { browser, page } = await openGame(query);
    try {
        for (const scene of scenes) {
            await writeFile(`${out}/${scene.name}.png`, await capture(page, scene));
            console.log(`captured ${scene.name}`);
        }
    } finally {
        await browser.close();
    }
}
