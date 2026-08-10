# TOMC Math Ink Lab

Standalone local lab for handwritten math ink recognition. It is intentionally stroke-first, not image OCR:

- stores raw pointer/stylus traces as tiny arrays of points;
- normalizes strokes into glyph candidates;
- recognizes a small math alphabet with deterministic rules and template matching;
- parses layout into LaTeX structures such as variables, superscripts, and fractions.

## Why This Shape

This matches the direction of MyScript Calculator-style interaction without tying TOMC to a proprietary cloud/API. The first TOMC-specific variable syntax is `?x`, so a handwritten formula like `?x+2=6` can later bind `?x` to table cells, source variables, or evidence nodes.

## References

- MyScript Calculator interaction model: https://www.myscript.com/calculator/
- W3C InkML digital ink trace model: https://www.w3.org/TR/InkML/
- Google Research MathWriting dataset: https://github.com/google-research/google-research/tree/master/mathwriting
- Detexify-next symbol classifier/data source: https://github.com/kirel/detexify-next
- $-family gesture recognizers: https://depts.washington.edu/acelab/proj/dollar/index.html
- RapidLaTeXOCR as image-to-LaTeX fallback, not the primary direction: https://github.com/RapidAI/RapidLaTeXOCR

## Current Scope

This is a small deterministic MVP. It is good enough to test the TOMC interaction shape, stroke payload size, and formula lifecycle. It is not yet a production-grade recognizer.

## MathWriting Template Bank

The lab can load an optional generated template bank from:

```bash
app/ink-latex-lab/mathwriting-templates.generated.json
```

Raw MathWriting data is kept out of Git in:

```bash
tools/mathwriting-cache/
```

To rebuild the compact bank from the full MathWriting archive without unpacking train/valid/test/synthetic:

```bash
curl.exe -L --fail --continue-at - --output tools/mathwriting-cache/mathwriting-2024.tgz https://storage.googleapis.com/mathwriting_data/mathwriting-2024.tgz
tar -xzf tools/mathwriting-cache/mathwriting-2024.tgz -C tools/mathwriting-cache mathwriting-2024/symbols mathwriting-2024/symbols.jsonl mathwriting-2024/readme.md
node tools/mathwriting-importer.mjs --input tools/mathwriting-cache/mathwriting-2024 --output app/ink-latex-lab/mathwriting-templates.generated.json --labels default --max-per-label 8 --source mathwriting-2024-symbols
```

The small excerpt is useful as a pipeline check, but it only contains a small subset of the baseline labels. The production-ish local lab bank should come from the full archive's `symbols/*.inkml` slice and stay compact through `--labels` and `--max-per-label`.

The current local bank contains 736 templates across 92 labels, including all 52 single-letter Latin variables. It is about 2,490,967 bytes raw / 239,495 bytes gzip locally.

## Detexify Symbol Bank

The lab can also load a generated Detexify-next symbol bank from:

```bash
app/ink-latex-lab/detexify-symbols.generated.json
```

To rebuild it from a local Detexify-next clone:

```bash
node tools/detexify-bank-importer.mjs --detexify-dir ..\..\_tmp\detexify-next-review --sample-cap 12 --source-commit ba0742b03b01
```

This bank currently contains 83 MyScript-calculator-profiled symbols and 996 capped samples. It is about 231,336 bytes raw / 59,464 bytes gzip locally. It remains a lazy board asset: useful for wider symbol coverage, but not part of first page load.

Detexify improves glyph recognition breadth only. TOMC still owns formula layout parsing, `?variable` handling, Board Document insertion, and the future correction loop. The decompiled MyScript Calculator resources are used only as a clean-room vocabulary check for allowed calculator symbols; TOMC does not copy proprietary MyScript glyph samples, models, native code, bytecode, or methods.

TOMC variable syntax is deliberately narrower than general LaTeX: one `?` starts one variable, the emitted variable name may contain only Latin letters, and math operators terminate the variable. Non-Latin OCR noise between `?` and the next operator is ignored instead of leaking into the formula or live glyph display.

## Chrome Handwriting Variable Booster

Chromium's browser handwriting recognition can be used as an optional local text recognizer for TOMC variables only. It does not replace Math Ink Engine and does not need an API key: TOMC feature-detects `navigator.createHandwritingRecognizer`, asks for English text recognition, and falls back to the deterministic stroke recognizer when the API is missing, slow, or noisy.

The booster may refine a formula that already contains a TOMC variable marker, for example `?x+1` can become `?Revenue+1`. Its output is still passed through the TOMC variable grammar: after `?`, only Latin letters are accepted, and operators/punctuation terminate the variable.

## Math Ink Grammar Profile

The board adapter and lab both follow the same Math Ink Grammar Profile:

- `?` starts exactly one TOMC variable.
- variable output is Latin letters only, even when the glyph classifier's best raw label is digit-like;
- math operators and structural boundaries terminate the variable;
- live display labels use the same Latin-only variable grammar, with unsupported OCR commands hidden rather than shown as raw LaTeX;
- Detexify symbols are candidates for glyph classification, not permission to emit arbitrary LaTeX commands;
- the generated Detexify bank stays calculator-profiled, capped, and lazy-loaded so OCR breadth does not become first-board payload.

The profile is protected by `math-ink-engine-regression.test.js`, `detexify-symbol-regression.test.js`, `detexify-generated-bank-regression.test.js`, and `math-ink-board-adapter-regression.test.js`.

## MyScript APK Notes

The decompiled MyScript Calculator APK points to a compact native recognizer architecture, not a simple UI-only trick:

- native runtime libraries include `libStylusCore.so`, `libMyScriptInk.so`, `libMyScriptMath.so`, `libMyScriptEngine.so`, `libMyScriptText.so`, and related modules;
- the calculator math pack is stored as `assets/pack/equation-ak.res` plus `equation-grm-calculator.res`;
- `reco_pref.xml` configures a `Calculator` locale/resource mode with symbol candidates, baseline/midline ratios, and speed/memory tradeoff parameters;
- Java-side structure separates `MathWidget`, `CaptureView`, `RecognizerCore`, `RecoListener`, undo/redo, gesture handling, and solver callbacks.

We should treat this as a clean-room architecture reference only. Do not copy proprietary native libraries, resource packs, bytecode, assets, or model data into TOMC.

See also:

- `../../docs/MYSCRIPT_INK_RECOGNITION_NOTES.md` for the clean-room principles we want to rebuild.
- `TRAINING_DATA_GUIDE.md` for the JSONL sample format and data collection loop.
- `../../tools/ink-sample-evaluator.mjs` for running sample-set accuracy/confusion reports.

Next useful steps:

1. Add a correction UI so user edits become labeled stroke samples.
2. Extend the symbol template set before adding ML.
3. Add an InkML/JSON export for building a TOMC-specific corpus.
4. Add optional tiny local classifier only if deterministic recognition plateaus.
