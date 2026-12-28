# Selvedge

[Open the live demo](https://whatever0148-cmd.github.io/Selvedge/)

![The Selvedge interface](preview.jpg)

Selvedge is a small programming language for woven cloth. A program declares yarns and interlacing rules, then lays down rows. The compiler builds a matrix of real over and under decisions. Its static checker finds long unbound runs on both faces and links them to the source.

## Run

Open **index.html** directly in a modern browser with the adjacent CSS and JavaScript files. No installation, account, network connection or build step is needed. To run the regression tests, use `node test.js` in this directory. The tests use only Node's standard library.

## Try a one-digit repair

1. Choose **Loose float**. The red weft at pick 11 passes over six consecutive warp ends. The program permits four. The pattern repeats four times, so the compiler reports four runs.
2. Press **Digit 5:21**. The editor selects the first crossing beyond the limit in the source pattern. **Row command 10:1** instead selects the instruction that produced the row.
3. Replace the selected zero at 5:21 with `1`. The pattern becomes `"10000101"`. One edit removes all four warnings and the longest run drops from six to four.
4. Select **Back** to inspect the reversed cloth. Click a crossing or focus the cloth and use arrow keys. Enter selects the corresponding pattern digit. Escape clears the selection.
5. Use **Export draft** to save the program and lift matrix. Switching examples, restoring an example or reloading replaces the current edit. Export first to keep a copy.

## Language

```text
thread ocean = #184761
thread cream = #fff1c9
thread border = ocean
weave rib = "1100"
weave crest = rib mirror
warp 24 [border ocean ocean]
limit 4

repeat 3 {
  band 4 cream crest step 1
  band 4 cream crest step -1
}
```

A vertical warp thread is an end. A horizontal weft row is a pick. Read the front from left to right and top to bottom. A 1 raises the warp over the weft. A 0 leaves the weft on top.

| Form | Meaning |
| --- | --- |
| `thread name = #rrggbb` | Bind an immutable colour. A prior thread name can replace the hex literal. |
| `weave name = "100"` | Bind a binary repeat of 1 to 64 digits. A prior weave name can replace the literal. |
| `weave name = rib mirror` | Reflect every other repeat horizontally. The reflection applies after the row shift. |
| `warp 24 [a b]` | Cycle thread values across exactly 24 ends. Declare one warp before the first row. |
| `pick a rib` | Emit one row using thread a and weave rib. |
| `band 8 a rib step -1` | Emit eight rows. Start at offset zero and move the starting index by minus one per row, wrapping inside the repeat. |
| `repeat 3 { pick a rib }` | Expand a block of picks, bands and nested loops three times. |
| `limit 4` | Permit up to four consecutive exposed crossings per yarn on either face. The default is five. |

Names are case-sensitive ASCII identifiers. They begin with a letter or underscore, then allow letters, underscores and digits. Use whitespace between tokens and `//` for comments. A single symbol table holds thread and weave values. Names must be declared before use. The compiler rejects redefinition, unknown names and type mismatches. Aliases retain the original pattern's source coordinates.

Counts and limits are integers from 1 to 96. The step is an integer from -64 to 64. Programs are limited to 12,000 UTF-16 code units, six nested loops and 96 by 96 crossings. Loop bodies must generate rows. Invalid programs stop at the first error and disable export. Float warnings allow inspection and export.

## How it works

- **compiler.js** contains a lexer with source offsets, a recursive block parser, typed binding and expansion, a lift matrix, float analysis and JSON serialisation. Source is never executed as JavaScript. The language has no host calls, imports, unbounded loops or network operations.
- **cloth.js** shades the top yarn at each sample pixel. Rounded cross sections, fibres, contact shadows, twisted strands and fringe are procedural. On the back, the column order reverses and the other yarn becomes visible. The checker reads the matrix, never the rendered colours.
- **samples.js** supplies four original programs. **app.js**, **index.html** and **style.css** provide the live editor, gallery, controls and source navigation. The page does not upload or persist edits.
- A constant run along a row exposes weft on one face. A constant run down a column exposes warp on one face. The checker counts each maximal run once, including runs at boundaries. It flags lengths strictly above the limit. The first excess cell resolves to the literal digit and the pick or band instruction.

## Export and limitations

The downloaded `.sel.json` contains source, dimensions, warp and weft colours, frontWarpUp binary strings, limit, longest run and warnings. Row and column indices in the JSON warning geometry are zero-based in front coordinates. Source line and column numbers and the on-screen inspector are one-based. A draft is a finite swatch. Runs do not wrap across opposite boundaries.

This is a teaching and design tool. A passing draft is not a guarantee of a strong or manufacturable textile. The model excludes tension, yarn diameter, binding at the edges, shaft and treadle constraints and physical testing. JSON is not a machine instruction format.

## Evidence

The test suite compares the checker against an independent face-by-face reference on all 65,536 binary 4 by 4 drafts at three limits. It also checks source locations, reversals and export round trips for all four examples, along with diagnostics and expansion limits. See [Development.md](Development.md) for the process and measured results.

## Credits

Muhammad Ahmad requested the project campaign and set the design quality goals. OpenAI Codex generated the concept, language design, visual design, implementation, examples, tests, documentation and interactive demos. Codex ran the software checks and inspected the rendered layouts. Stitch & Script was a comparison point for the brief. Selvedge uses original code, program examples and procedural textile art. No game assets, third-party libraries, fonts or datasets are bundled. Video production and submission are separate.
