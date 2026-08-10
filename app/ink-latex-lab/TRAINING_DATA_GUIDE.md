# TOMC Ink Training Data Guide

Goal: collect real user handwriting as raw strokes so the TOMC math ink recognizer can be improved without copying proprietary recognizer data.

## Best Sample Format

Use JSONL: one formula sample per line.

```json
{"id":"kira-20260614-0001","writer":"anon-kira","device":"mouse","surface":"ink-latex-lab","target":"?LTV=?ARPU*?Lifetime","strokes":[[{"x":102.4,"y":41.2,"t":0},{"x":105.1,"y":48.7,"t":12}]],"engine":{"version":"tomc-ink-local","prediction":"?4810=?ARPU*?Lifet1me","confidence":0.63}}
```

Required fields:

- `id`: stable unique sample id.
- `target`: the expected TOMC formula text.
- `strokes`: raw ordered strokes. Each stroke is an array of `{ "x": number, "y": number }` points. Add `t`, `p`, `tiltX`, `tiltY` when available.

Recommended fields:

- `writer`: anonymous writer id, not a real name.
- `device`: `mouse`, `pen`, `touch`, or `trackpad`.
- `surface`: `ink-latex-lab` or `board`.
- `engine.prediction`: what TOMC produced before correction.
- `engine.confidence`: recognizer confidence at collection time.
- `notes`: short human note for hard cases.

## Better Sample Format

When fixing a specific confusion, add glyph-level labels:

```json
{"id":"confusion-4-a-001","target":"?ARPU","strokes":[...],"glyphs":[{"text":"?","strokeIndices":[0,1]},{"text":"A","strokeIndices":[2,3]},{"text":"R","strokeIndices":[4]},{"text":"P","strokeIndices":[5]},{"text":"U","strokeIndices":[6]}]}
```

Glyph labels make improvements much faster because the engine can learn whether the error came from segmentation, glyph classification, or expression grammar.

## TOMC Variable Rule

For handwritten math:

- variables must start with `?`;
- letters outside `?Variable` should not silently become variables;
- after `?`, digit-looking glyphs should be reranked into letter candidates when possible;
- `0` and `O` only need to be separated by grammar: outside variables it is number zero, inside variables it is letter O when the variable grammar expects a letter.

Good benchmark:

```text
?LTV=?ARPU*?Lifetime
```

This has five semantic entities:

- variable `?LTV`;
- operator `=`;
- variable `?ARPU`;
- operator `*`;
- variable `?Lifetime`.

## Collection Tiers

Tier 1: raw formula samples.

The user writes a formula, TOMC stores strokes and the corrected `target`. This is enough for expression-level accuracy.

Tier 2: glyph-labeled samples.

The user or developer assigns stroke ranges to expected glyphs. This is best for recurring confusions such as:

- `3` vs `1`;
- `4` vs `9` vs `y`;
- `5` vs `s`;
- `6` vs `b`;
- `0` vs `O`;
- `=` split into two `-` glyphs;
- `/` mistaken for `i`.

Tier 3: benchmark suites.

Keep fixed sample sets for core formulas and never tune against only one writer.

## How To Run Evaluation

From project root:

```bash
node tools/ink-sample-evaluator.mjs path/to/samples.jsonl
```

Default comparison uses `displayLabel`, which is important for TOMC variables because raw glyphs may be digit-like while the contextual display is a variable word.

Use strict LaTeX/source comparison when needed:

```bash
node tools/ink-sample-evaluator.mjs path/to/samples.jsonl --latex
```

## What To Send Codex

Best:

- the JSONL file with raw `strokes`;
- expected `target`;
- engine `prediction`;
- a note like "mouse, fast, 4 became 9".

Acceptable:

- screenshots plus the expected formula;
- but screenshots alone cannot teach stroke order, timing, or multi-stroke grouping, so they are much weaker.

Do not send:

- proprietary MyScript assets/models/resource packs as training material;
- real personal data in `writer` or `notes`.
