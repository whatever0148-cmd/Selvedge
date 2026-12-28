# Development process

## Start with a thread crossing

The central question was how to trace an unbound section of fabric back to code. A grid of colours loses information whenever two threads share a colour. Selvedge instead stores one binary lift decision for each pair of threads. The renderer, reverse view, inspector and checker read the same structure.

## Build a bounded language

Codex implemented a token stream with offsets, nested statement blocks and a typed symbol table. A thread can be named and reused. A weave can be aliased, reflected, shifted in a band and reused inside loops. Each emitted row retains its instruction and pattern. The compiler can trace a reflected or shifted digit without searching the rendered pixels.

Expansion is bounded by rejecting empty loops, deep nesting and oversized drafts. A program with a very large product of repeat counts stops as soon as it would exceed 96 picks.

## Separate structure from appearance

The canvas renderer uses local strand direction and adjacent lift decisions to shade a yarn as it passes under another one. Seeded fibre variation keeps successive renders stable. The reverse view uses the opposite thread and reflects the column. The gallery thumbnails are smaller renders of the four source programs.

## Debug the repeat

In Loose float, the compiler finds a red weft crossing six ends without a binding. One pattern digit generates all four problem runs. Changing the first excess crossing binds the yarn and removes all four warnings. This example also shows why a compiler should point to both the repeated value and the command using it.

## Verification

Run `node test.js` to reproduce the following results.

- 5,062 crossings across four examples checked on both faces, including source digits and four JSON round trips.
- The repair at line 5, column 21 reduced four warnings to zero and the longest run from six to four.
- Alias binding, nested loops, signed shifts, mirrors, size bounds and 20 diagnostic cases passed.
- An independent implementation used regular expressions to identify exposed runs separately on each face. All 196,608 comparisons agreed with the compiler across 65,536 possible 4 by 4 drafts at limits one, two and three.

An isolated local WebKit session exercised front and back, source selection, a one-digit repair, keyboard navigation and a malformed colour. Layouts were checked at 320, 390, 1280 and 1440 CSS pixels. These are software checks. No loom trial or usability study was conducted.

OpenAI Codex generated the concept, design, development, tests, documentation and interactive demonstrations. Muhammad Ahmad requested the campaign and set the design quality goals.
