import { chromium } from "playwright";

/**
 * Ends the script anywhere but on GitHub's runners. A headless browser draws the game on the CPU
 * and takes every core for minutes; on a laptop that slows everything else down.
 */
export function requireRunner()
{
    if (process.env.GITHUB_ACTIONS === "true") {return;}
    console.error("This script draws the game on the CPU in a headless browser and runs only on GitHub. Read the pull request's CI result, and look at the built dist/index.html in a real browser; see \"Quality Gate\" in AGENTS.md.");
    process.exit(1);
}

/** Starts the headless browser of a check, on GitHub's runners only. */
export function launchBrowser()
{
    requireRunner();
    return chromium.launch();
}
