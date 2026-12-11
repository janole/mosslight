import { alpine, alpineBackdrop, bigPines, snowbank, snowyForegrounds } from "./alpine.ts";
import { required } from "./assert.ts";
import { drawRain, drawSplashes, type RainLayer } from "./atmosphere.ts";
import { camera, canvas } from "./canvas.ts";
import { type Layer, layer, levelWidth, type Pass, pieces, useLayers } from "./chunks.ts";
import { level } from "./level.ts";
import { deepForestPalettes, forestPalettes, mountainPalettes, type Paint, type ScenePalettes, townPalettes } from "./palette.ts";
import { backdrop, bankside, bigTrees, type CloudLight, clouds, foreground, type OpenSides, sky, skyRate } from "./scenery.ts";
import { drawHeavens, moonPosition } from "./sky.ts";
import { drawSettling, drawSnow, mountainWind } from "./snow.ts";
import { ruins, structures } from "./stonework.ts";
import { cobbles, houseFronts, streetForeground, town, townBackdrop } from "./town.ts";
import type { SceneName, SeededRect, Stage } from "./types.ts";
import { woodland } from "./woodland.ts";

// A scene is the look a stage names: its palettes, its far and near layers, the art of its
// banks and its weather. Each stage builds its own layers, over the stretch its views can show,
// and the stage under the middle of the view decides which layers and palette are drawn. In play
// the view only moves from one stage to the next while the fade between them is dark.
// To add a scene: its name in SceneName (types.ts), its entry here and a palette pair for each
// hour in palette.ts.

/** A layer's scroll rate and the passes it paints, built across the whole level's width at that rate. */
interface LayerPlan {
    rate: number;
    build: (width: number) => Pass[];
}

/** Everything that gives a stage its look. */
export interface Scene {
    palettes: ScenePalettes;
    sky: LayerPlan;
    // Drawn over the sky every frame, such as drifting clouds.
    overSky(): void;
    backdrop: LayerPlan[];
    trees: LayerPlan;
    ground(g: CanvasRenderingContext2D, bank: SeededRect, open: OpenSides, paint: Paint): void;
    // In front of the traveler, back to front.
    foreground: LayerPlan[];
    // What falls in the three depths of weather, and what it does where it lands.
    weather: { fall(depth: RainLayer): void; settle(): void };
    // The wind at time t in px/s (negative blows west), or null for still air; its strength fills the cape and scarf out behind.
    wind: ((time: number) => number) | null;
    // Whether the traveler wears a scarf that streams in the air.
    scarf: boolean;
}

// The sun, moon and stars go behind the drifting clouds, whose rims the moon lights.
function heavensAndClouds(drawClouds: (light: CloudLight) => void): () => void
{
    return () =>
    {
        drawHeavens();
        drawClouds(moonPosition());
    };
}

// The forest's layers, art and weather; the forest scenes differ only in their palettes.
function forestScene(palettes: ScenePalettes): Scene
{
    return {
        palettes,
        sky: { rate: skyRate, build: sky },
        overSky: heavensAndClouds(clouds(palettes)),
        backdrop,
        trees: { rate: 1, build: bigTrees },
        ground: bankside,
        foreground: [{ rate: 1.4, build: foreground }],
        weather: { fall: drawRain, settle: drawSplashes },
        wind: null,
        scarf: false,
    };
}

// The snowy mountains: far peaks and snowy woods, pines for big trees, rock banks under snow, and
// snow in place of the rain, a wind the traveler's scarf and cape follow, and two foreground layers of snowed-under shrubs and small firs. The forest's sky
// carries over in the mountains' palettes.
const mountainScene: Scene = {
    palettes: mountainPalettes,
    sky: { rate: skyRate, build: sky },
    overSky: heavensAndClouds(clouds(mountainPalettes)),
    backdrop: alpineBackdrop,
    trees: { rate: 1, build: bigPines },
    ground: snowbank,
    foreground: snowyForegrounds,
    weather: { fall: drawSnow, settle: drawSettling },
    wind: mountainWind,
    scarf: true,
};

// The walled town: the far city wall and two bands of roofs, half-timbered fronts for big trees,
// cobbles for banks, barrels, crates and fences in the foreground, and the forest's shower.
const cityScene: Scene = {
    palettes: townPalettes,
    sky: { rate: skyRate, build: sky },
    overSky: heavensAndClouds(clouds(townPalettes)),
    backdrop: townBackdrop,
    trees: { rate: 1, build: houseFronts },
    ground: cobbles,
    foreground: [{ rate: 1.4, build: streetForeground }],
    weather: { fall: drawRain, settle: drawSplashes },
    wind: null,
    scarf: false,
};

const scenes: Record<SceneName, Scene> = {
    forest: forestScene(forestPalettes),
    deepForest: forestScene(deepForestPalettes),
    mountains: mountainScene,
    city: cityScene,
};

/** The layers a stage draws, in its scene's palettes. */
export interface Look {
    scene: Scene;
    sky: Layer;
    backdrop: Layer[];
    ruins: Layer;
    trees: Layer;
    structures: Layer;
    floor: Layer;
    foreground: Layer[];
    // Every layer above, in the order tiles are prepared ahead.
    layers: Layer[];
}

// Stonework, the woodland pieces, the mountain pieces and the town's are the same in every scene;
// only their palettes follow the stage.
const ruinPlan: LayerPlan = { rate: 1, build: ruins };
const structurePlan: LayerPlan = { rate: 1, build: () => [...structures(), ...woodland(), ...alpine(), ...town()] };
// A bank's end is open unless another bank meets it there.
function openSides(bank: SeededRect): OpenSides
{
    const meets = (x: number): boolean =>
        level.banks.some(other => other !== bank && other.x <= x && x <= other.x + other.width && other.y < bank.y + bank.height);
    return { west: !meets(bank.x), east: !meets(bank.x + bank.width) };
}

// Each scene's banks, drawn in its ground art.
const floorPlans = new Map<Scene, LayerPlan>();
function floorPlan(scene: Scene): LayerPlan
{
    let plan = floorPlans.get(scene);
    if (!plan)
    {
        plan = {
            rate: 1,
            // Each bank paints inside its own clip, so its extent is the bank itself.
            build: () => [
                pieces(
                    level.banks.map(bank =>
                    {
                        const open = openSides(bank);
                        return {
                            left: bank.x,
                            right: bank.x + bank.width,
                            draw: (g: CanvasRenderingContext2D, paint: Paint) =>
                            {
                                scene.ground(g, bank, open, paint);
                            },
                        };
                    }),
                ),
            ],
        };
        floorPlans.set(scene, plan);
    }
    return plan;
}

// Passes are built once per plan across the whole level and shared by every stage that uses it,
// so art drawn from a stream lies where it would in one level-wide picture.
const built = new Map<LayerPlan, Pass[]>();

// The view belongs to the stage under its middle: a stage owns camera positions from where its
// middle crosses the stage's left edge to where it crosses the next stage's.
function cameraSpan(index: number): [from: number, to: number]
{
    const half = canvas.width / 2;
    const end = level.width - canvas.width;
    const clamp = (x: number): number => Math.max(0, Math.min(end, x));
    const stage = required(level.stages[index], "a stage");
    const next = level.stages[index + 1];
    return [index === 0 ? 0 : clamp(stage.left - half), next ? clamp(next.left - half) : end];
}

function stageLook({ scene: name }: Stage, index: number): Look
{
    const scene = scenes[name];
    const [from, to] = cameraSpan(index);
    function make(plan: LayerPlan): Layer
    {
        let passes = built.get(plan);
        if (!passes)
        {
            passes = plan.build(levelWidth(plan.rate));
            built.set(plan, passes);
        }
        const left = Math.floor(from * plan.rate);
        return layer(plan.rate, passes, left, Math.ceil(to * plan.rate) + canvas.width, scene.palettes);
    }
    const look = {
        scene,
        sky: make(scene.sky),
        backdrop: scene.backdrop.map(make),
        trees: make(scene.trees),
        floor: make(floorPlan(scene)),
        foreground: scene.foreground.map(make),
        structures: make(structurePlan),
        ruins: make(ruinPlan),
    };
    return {
        ...look,
        layers: [look.sky, ...look.backdrop, look.trees, look.floor, ...look.foreground, look.structures, look.ruins],
    };
}

const looks = level.stages.map(stageLook);

/** The look of the stage in view; its layers become the ones drawn and prepared ahead. */
export function lookInView(): Look
{
    let index = 0;
    while (index + 1 < looks.length && camera.x >= cameraSpan(index + 1)[0]) {index++;}
    const look = required(looks[index], "a stage's look");
    useLayers(look.layers);
    return look;
}
