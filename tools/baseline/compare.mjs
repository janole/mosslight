// Captures every scene from the current sources and reports differing pixels against the
// reference set. Fresh captures go to baseline/current/, diff images to baseline/diff/.
// Exits non-zero when any capture differs or is missing.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { capture, comparePngs, openGame } from "./browser.mjs";
import { scenesByQuery } from "./scenes.mjs";
import { requireRunner } from "../launch-browser.mjs";

const dir = name => fileURLToPath(new URL(`../../baseline/${name}/`, import.meta.url));
const [reference, current, diffs] = ["reference", "current", "diff"].map(dir);
// Before the last captures are cleared, not after.
requireRunner();
await rm(current, { recursive: true, force: true });
await rm(diffs, { recursive: true, force: true });
await mkdir(current, { recursive: true });

let failed = 0;
for (const [query, scenes] of scenesByQuery()) {
    const { browser, page } = await openGame(query);
    try {
        for (const scene of scenes) {
            const actual = await capture(page, scene);
            await writeFile(`${current}${scene.name}.png`, actual);
            let expected;
            try {
                expected = await readFile(`${reference}${scene.name}.png`);
            } catch {
                console.log(`${scene.name.padEnd(20)} missing reference`);
                failed++;
                continue;
            }
            const result = await comparePngs(page, expected, actual);
            if (result.differing) {
                failed++;
                await mkdir(diffs, { recursive: true });
                if (result.diff) await writeFile(`${diffs}${scene.name}.png`, result.diff);
            }
            const detail = result.size ? ` (size ${result.size})` : "";
            console.log(`${scene.name.padEnd(20)} ${String(result.differing).padStart(6)} differing pixels${detail}`);
        }
    } finally {
        await browser.close();
    }
}
console.log(failed ? `\n${failed} capture(s) differ; see baseline/diff/` : "\nAll captures identical.");
process.exitCode = failed ? 1 : 0;
