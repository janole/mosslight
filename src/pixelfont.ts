// A hand-drawn proportional pixel font with even one-pixel strokes: caps, digits and ascenders 7 px,
// x-height 5 px, descenders 2 px. Each glyph is up to 9 rows of "#" (ink) and "." (blank), top row first;
// rows left out at the bottom are blank, and the glyph's width is its row length.
const rows = 9;
/** The height of one line of text, in pixels, with one row of leading. */
export const lineHeight = rows + 1;
/** The height of capitals, digits and ascenders above the baseline, from the top of a line. */
export const capHeight = 7;

const regular: Record<string, string> = {
    "A": ".###. #...# #...# ##### #...# #...# #...#",
    "B": "####. #...# #...# ####. #...# #...# ####.",
    "C": ".###. #...# #.... #.... #.... #...# .###.",
    "D": "####. #...# #...# #...# #...# #...# ####.",
    "E": "##### #.... #.... ####. #.... #.... #####",
    "F": "##### #.... #.... ####. #.... #.... #....",
    "G": ".###. #...# #.... #..## #...# #...# .###.",
    "H": "#...# #...# #...# ##### #...# #...# #...#",
    "I": "### .#. .#. .#. .#. .#. ###",
    "J": "...# ...# ...# ...# ...# #..# .##.",
    "K": "#...# #..#. #.#.. ##... #.#.. #..#. #...#",
    "L": "#... #... #... #... #... #... ####",
    "M": "#...# ##.## #.#.# #.#.# #...# #...# #...#",
    "N": "#...# ##..# #.#.# #.#.# #..## #...# #...#",
    "O": ".###. #...# #...# #...# #...# #...# .###.",
    "P": "####. #...# #...# ####. #.... #.... #....",
    "Q": ".###. #...# #...# #...# #.#.# #..#. .##.#",
    "R": "####. #...# #...# ####. #.#.. #..#. #...#",
    "S": ".###. #...# #.... .###. ....# #...# .###.",
    "T": "##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..",
    "U": "#...# #...# #...# #...# #...# #...# .###.",
    "V": "#...# #...# #...# #...# .#.#. .#.#. ..#..",
    "W": "#...# #...# #...# #.#.# #.#.# #.#.# .#.#.",
    "X": "#...# #...# .#.#. ..#.. .#.#. #...# #...#",
    "Y": "#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..",
    "Z": "##### ....# ...#. ..#.. .#... #.... #####",
    "a": ".... .... .##. ...# .### #..# .###",
    "b": "#... #... ###. #..# #..# #..# ###.",
    "c": ".... .... .### #... #... #... .###",
    "d": "...# ...# .### #..# #..# #..# .###",
    "e": ".... .... .##. #..# #### #... .###",
    "f": ".## #.. ### #.. #.. #.. #..",
    "g": ".... .... .### #..# #..# #..# .### ...# .##.",
    "h": "#... #... ###. #..# #..# #..# #..#",
    "i": "# . # # # # #",
    "j": ".# .. .# .# .# .# .# .# #.",
    "k": "#... #... #..# #.#. ##.. #.#. #..#",
    "l": "#. #. #. #. #. #. .#",
    "m": "..... ..... ####. #.#.# #.#.# #.#.# #.#.#",
    "n": ".... .... ###. #..# #..# #..# #..#",
    "o": ".... .... .##. #..# #..# #..# .##.",
    "p": ".... .... ###. #..# #..# #..# ###. #... #...",
    "q": ".... .... .### #..# #..# #..# .### ...# ...#",
    "r": "... ... #.# ##. #.. #.. #..",
    "s": ".... .... .### #... .##. ...# ###.",
    "t": "... .#. ### .#. .#. .#. ..#",
    "u": ".... .... #..# #..# #..# #..# .###",
    "v": "..... ..... #...# #...# #...# .#.#. ..#..",
    "w": "..... ..... #...# #...# #.#.# #.#.# .#.#.",
    "x": ".... .... #..# #..# .##. #..# #..#",
    "y": ".... .... #..# #..# #..# #..# .### ...# .##.",
    "z": ".... .... #### ...# ..#. .#.. ####",
    "0": ".###. #...# #..## #.#.# ##..# #...# .###.",
    "1": ".#. ##. .#. .#. .#. .#. ###",
    "2": ".###. #...# ....# ...#. ..#.. .#... #####",
    "3": ".###. #...# ....# ..##. ....# #...# .###.",
    "4": "...#. ..##. .#.#. #..#. ##### ...#. ...#.",
    "5": "##### #.... ####. ....# ....# #...# .###.",
    "6": ".###. #.... #.... ####. #...# #...# .###.",
    "7": "##### ....# ...#. ..#.. ..#.. ..#.. ..#..",
    "8": ".###. #...# #...# .###. #...# #...# .###.",
    "9": ".###. #...# #...# .#### ....# ....# .###.",
    " ": "...",
    ".": ". . . . . . #",
    ",": ".. .. .. .. .. .. .# #.",
    ":": ". . . # . . #",
    ";": ".. .. .. .# .. .. .# #.",
    "'": "# #",
    "\"": "#.# #.#",
    "-": "... ... ... ... ###",
    "–": "..... ..... ..... ..... #####",
    "+": "... ... ... .#. ### .#.",
    "/": "..# ..# .#. .#. .#. #.. #..",
    "(": ".# #. #. #. #. #. .#",
    ")": "#. .# .# .# .# .# #.",
    "!": "# # # # # . #",
    "%": "##..# ##..# ...#. ..#.. .#... #..## #..##",
    "?": ".##. #..# ...# ..#. .#.. .... .#..",
    "·": ".. .. .. ## ##",
    "×": "... ... ... #.# .#. #.#",
    "←": "....... ..#.... .#..... ####### .#..... ..#....",
    "→": "....... ....#.. .....#. ####### .....#. ....#..",
    "↑": "..#.. .###. #.#.# ..#.. ..#.. ..#.. ..#..",
    "↓": "..#.. ..#.. ..#.. ..#.. #.#.# .###. ..#..",
};

// Bold thickens every vertical stroke to two pixels by striking the glyph twice; these glyphs would
// clog that way and are drawn by hand instead.
const boldDrawn: Record<string, string> = {
    "G": ".####. ##..## ##.... ##.### ##..## ##..## .####.",
    "K": "##..## ##.##. ####.. ###... ####.. ##.##. ##..##",
    "M": "##...## ###.### ####### ##.#.## ##...## ##...## ##...##",
    "N": "##..## ###.## ###.## ##.### ##.### ##..## ##..##",
    "Q": ".####. ##..## ##..## ##..## ##..## ##.##. .##.##",
    "R": "#####. ##..## ##..## #####. ####.. ##.##. ##..##",
    "V": "##..## ##..## ##..## ##..## ##..## .####. ..##..",
    "W": "##...## ##...## ##...## ##.#.## ##.#.## ####### .##.##.",
    "X": "##..## ##..## .####. ..##.. .####. ##..## ##..##",
    "Y": "##..## ##..## .####. ..##.. ..##.. ..##.. ..##..",
    "m": "........ ........ #######. ##.##.## ##.##.## ##.##.## ##.##.##",
    "r": ".... .... ##.# ###. ##.. ##.. ##..",
    "v": "...... ...... ##..## ##..## ##..## .####. ..##..",
    "w": "....... ....... ##...## ##...## ##.#.## ####### .##.##.",
    "0": ".####. ##.### ##.### ##..## ###.## ###.## .####.",
    "4": "...##. ..###. .####. ##.##. ###### ...##. ...##.",
    "\"": "##.## ##.##",
    "·": ".. .. .. ## ##",
    "×": "..... ..... ..... ##.## .###. ##.##",
    "↑": "..##.. .####. ###### ..##.. ..##.. ..##.. ..##..",
    "↓": "..##.. ..##.. ..##.. ..##.. ###### .####. ..##..",
};

type Glyph = { width: number; rows: string[] };

function parse(source: string): Glyph
{
    const glyphRows = source.split(" ");
    return { width: glyphRows[0]?.length ?? 0, rows: glyphRows };
}

function struckTwice(glyph: Glyph): Glyph
{
    const struck = glyph.rows.map(row =>
    {
        let out = "";
        for (let dx = 0; dx <= row.length; dx++) {out += row[dx] === "#" || row[dx - 1] === "#" ? "#" : ".";}
        return out;
    });
    return { width: glyph.width + 1, rows: struck };
}

const faces: { regular: Map<string, Glyph>; bold: Map<string, Glyph> } = { regular: new Map(), bold: new Map() };
for (const [char, source] of Object.entries(regular))
{
    const glyph = parse(source);
    const drawn = boldDrawn[char];
    faces.regular.set(char, glyph);
    faces.bold.set(char, drawn === undefined ? struckTwice(glyph) : parse(drawn));
}

const blank: Glyph = { width: 3, rows: [] };

// A character the font lacks draws as "?" rather than failing.
function glyphOf(char: string, bold: boolean): Glyph
{
    const face = bold ? faces.bold : faces.regular;
    return face.get(char) ?? face.get("?") ?? blank;
}

/** The width of a line of text in pixels; bold glyphs are about one pixel wider each. */
export function measure(text: string, bold = false): number
{
    let width = 0;
    for (const char of text) {width += glyphOf(char, bold).width + 1;}
    return Math.max(0, width - 1);
}

/** Breaks text into lines no wider than maxWidth pixels, at spaces. */
export function wrap(text: string, maxWidth: number, bold = false): string[]
{
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(" "))
    {
        const next = line ? `${line} ${word}` : word;
        if (line && measure(next, bold) > maxWidth)
        {
            lines.push(line);
            line = word;
        }
        else {line = next;}
    }
    if (line) {lines.push(line);}
    return lines;
}

/** Draws a line of text with its top-left at (x, y) in the context's current fill style, in the regular or the bold face. */
export function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, bold = false): void
{
    let left = x;
    for (const char of text)
    {
        const glyph = glyphOf(char, bold);
        glyph.rows.forEach((row, dy) =>
        {
            for (let dx = 0; dx < row.length; dx++)
            {
                // Runs of ink go down as one rectangle.
                if (row[dx] !== "#") {continue;}
                let end = dx + 1;
                while (row[end] === "#") {end++;}
                ctx.fillRect(left + dx, y + dy, end - dx, 1);
                dx = end;
            }
        });
        left += glyph.width + 1;
    }
}
