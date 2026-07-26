# Language Game — Project Guide

Sister project to `math_game`, same architecture and game engine, adapted for
language learning. First (and currently only) course: **Korean I**, an
introductory course covering Hangul through basic conversational grammar.

---

## Architecture Overview

| File | Role |
|---|---|
| `index.html` | Single-file game app — all CSS/HTML/JS inline, ported from math_game's engine |
| `puzzles/*.json` | One JSON array per topic (currently just `korean1.json`) |
| `textbook_*.html` | One standalone textbook per topic (currently just `textbook_korean1.html`) |
| `lang_<subject>_diagrams.html` | Planned — none exist yet (see **Diagram Pages**) |
| `diagrams.html` | Hub linking to every diagram page — currently one "soon" card |
| `manual.html` | Player manual |
| `textbook-notes.js` | Shared script — per-box and per-section notes for all textbooks (unmodified copy from math_game — fully generic) |
| `textbook-nav.js` | Shared script — wires `.toc-back` links with scroll-position memory (unmodified copy — fully generic) |
| `textbook-switcher.js` | Shared script — injects the cross-textbook tab bar (`BOOKS` array is project-specific, currently just Korean I) |
| `textbook-glossary.js` | Shared script — hover/tap/keyboard glossary tooltips for `.key` terms (unmodified copy — fully generic) |
| `textbook-ai.js` | Shared script — "Ask AI" tutor modal (Gemini) (unmodified copy — fully generic, uses the same `gemini-api-key` localStorage key as math_game) |
| `theme-toggle.js` | Shared script — light/dark theme toggle (localStorage key renamed to `lang-theme`, otherwise unmodified) |
| `textbook-audio.js` | Shared script — new, not in math_game — click/keyboard-to-play pronunciation audio + male/female voice toggle, see **Audio Pronunciation** |
| `audio/<subfolder>/<name>-{male,female}.mp3` | Pronunciation audio assets, generated locally (see **Audio Pronunciation**) |
| `scripts/generate_audio.sh` | Regenerates/extends pronunciation audio via local `espeak-ng` + `ffmpeg` |

**No KaTeX.** Korean text is plain Unicode and needs no typesetting engine —
this is one genuine simplification versus math_game, not a missing feature.
See **Rendering** below.

---

## What's Built vs. What's Planned

This scaffold proves the engine works end-to-end with real Korean content,
but is **not** a complete course. Be explicit about this distinction in any
future session — don't assume something exists just because the schema
supports it.

**Built and verified:**
- Full game engine port: palette drag/tap/keyboard interaction, drop zones,
  hints, scoring, streaks, notes, localStorage persistence — all identical
  to math_game's mechanics, operating on plain text instead of LaTeX.
- Two puzzle types, fully playable: `particle-fill` and `conjugation-chain`
  (see **Puzzle Types** below). 6 example puzzles in `korean1.json` spanning
  both types across chapters 5, 6, 7, and 11 — **not** full chapter coverage,
  just a demonstration set.
- `textbook_korean1.html`: TOC for all 12 planned chapters, with **Chapter 1
  (Hangul: Vowels) fully written** as the content-and-formatting template.
  Chapters 2–12 are placeholder shells (title + one-line "coming soon" note).
- `manual.html`, `diagrams.html`: adapted, Korean-specific, no dead references
  to removed math features.
- Clickable, spoken vowel table in Chapter 1: all 10 basic vowels play
  synthesized audio on click/Enter/Space, with a persisted male/female
  voice toggle (see **Audio Pronunciation**). This is new territory beyond
  math_game's own scope, not a port.
- A "guess the vowel" recall-practice drill directly below that table:
  shows a random vowel with no romanization, learner self-tests by ear,
  clicks to check, auto-advances to a new (non-repeating) vowel ~2s after
  playback ends. No correctness checking by design — see **Audio
  Pronunciation** → "Recall-practice drill".

**Explicitly not built yet:**
- Chapters 2–12 of the textbook (content).
- Full puzzle coverage (the ≥2 easy/2 medium/2 hard per chapter rule from
  math_game should still apply once real content-building starts — none of
  the 12 chapters meet it yet).
- Two puzzle types are schema-documented but **not implemented in the
  engine**: `sentence-order` (multi-slot word-order assembly) and
  `hangul-block` (spatial jamo-to-syllable-block assembly). Don't author
  puzzles with these `type` values expecting them to be playable — the
  engine has no rendering/interaction code for either yet. See **Puzzle
  Types** for the intended design.
- Per-symbol hover tooltips (math_game's `attachSymbolHovers` /
  `attachIntegralTooltip`). Deliberately dropped rather than ported — see
  **Rendering** for why and how to reintroduce them if warranted.
- Diagram pages (Hangul stroke order, syllable-block construction).
- "By Concept" cross-topic browsing is wired up (`puzzles/concepts.json`
  exists as `[]`) but empty — there's only one topic so far, so it has
  nothing to index yet.
- Romanization scheme is Revised Romanization of Korea (RR) by convention in
  the example content — not enforced anywhere, just be consistent.

---

## Rendering

math_game calls `katex.render(latex, el, opts)` to typeset LaTeX. Korean
needs no equivalent — `renderText(text, el)` just sets `el.textContent`.
`buildDropZoneEquation(fullText, targets, container)` does the same
indexOf-based substring matching math_game uses, then builds the drop-zone
HTML directly (escaping non-target text, wrapping targets in
`<span class="drop-zone">`) instead of round-tripping through a typesetting
engine. This produces the identical DOM shape math_game's KaTeX-based
version did (`.drop-zone` spans with `data-dz-idx`), so every other part of
the interaction engine — `setupDropZone`, `handleDrop`, hover/CSS states —
is untouched from math_game.

**Symbol hover tooltips were dropped, not ported.** math_game's
`attachSymbolHovers` scans KaTeX's internal DOM (`.katex-html .mord` etc.)
for tokens matching a `symbols` dict. There's no equivalent DOM to scan once
KaTeX is gone. The `question.symbols` field still exists in the schema as
author-facing documentation (what does this word/particle mean), but nothing
renders it yet. If this is worth reviving: wrap `symbols` dict keys in
`<span class="sym-hover">` during `renderText`/`buildDropZoneEquation`
(same substring-wrap technique the drop-zone builder already uses), then
attach hover/focus listeners to `.sym-hover` elements directly instead of
scanning for KaTeX classes.

**Pronunciation aid:** `question.romanization` is a new field (not in
math_game's schema) — shown in italics beneath the main text via
`#question-romanization`. Kept as a separate plain-text field rather than
inline `<ruby>`/`<rt>` annotations for scaffold simplicity; `<ruby>` is the
right tool if per-syllable (not per-phrase) pronunciation annotation is
wanted later, since it's built for exactly this (the same job furigana does
for Japanese).

---

## Puzzle JSON Schema

```json
{
  "id": "kr1-e-001",
  "topic": "korean1",
  "type": "particle-fill",
  "difficulty": "easy | medium | hard",
  "chapter": 5,
  "question": {
    "text": "사과___ 맛있어요",
    "romanization": "sagwa___ masisseoyo",
    "plain": "Choose the correct subject particle: The apple is delicious"
  },
  "symbols": { "맛있어요": "delicious (present tense, polite)" },
  "palette": [
    { "id": "p1", "text": "가", "description": "Attaches after a vowel-ending noun" }
  ],
  "steps": [
    {
      "id": "s1",
      "fromText": "사과___ 맛있어요",
      "toText": "사과가 맛있어요",
      "paletteRef": "p1",
      "dropTargets": ["___"],
      "dropSideLabels": ["left side", "right side"],
      "description": "explanation shown as green callout"
    }
  ]
}
```

Field renames from math_game's schema (to stop calling plain Korean text
"Latex", which would be actively misleading): `question.latex` →
`question.text`; `fromLatex`/`toLatex` → `fromText`/`toText`; palette
`latex` → `text`. Everything else (`id`, `difficulty`, `chapter`,
`plain`, `description`, `paletteRef`, `dropTargets`, `dropSideLabels`) is
unchanged from math_game, both in name and behavior.

New fields not in math_game's schema: `type` (documents which puzzle
mechanic this is — see below; the engine does not currently dispatch on
it, since `particle-fill` and `conjugation-chain` are mechanically
identical); `question.romanization` (optional, pronunciation aid).

### CRITICAL: dropTargets must exactly match substrings of fromText

Identical rule to math_game: every string in `dropTargets` is located via
`fromText.indexOf(target)`. If it doesn't match character-for-character
(including any placeholder markers like `"___"`), the drop zone won't
render. Validate before committing:

```python
import json
with open('puzzles/korean1.json', encoding='utf-8') as f:
    d = json.load(f)
errors = []
for p in d:
    for s in p['steps']:
        fl = s.get('fromText', '')
        for t in s.get('dropTargets', []):
            if t not in fl:
                errors.append(f'{p["id"]} {s["id"]}: {t!r} not in fromText {fl!r}')
print(errors or 'All dropTargets valid ✓')
```

### Coverage requirement (once real content-building starts)

Every chapter should have **≥ 2 Easy, 2 Medium, 2 Hard** puzzles, matching
math_game's convention. None of the 12 planned chapters meet this yet — the
6 example puzzles are a mechanic demonstration, not coverage.

### Auto-steps vs. interactive steps

Identical to math_game: `paletteRef: null` + `dropTargets: []` → auto-step
(shown without user interaction, used for translations/explanations/
contractions); `paletteRef: "p1"` + `dropTargets: [...]` → interactive.

**Bias toward more steps, same lesson learned on math_game's calculus2
puzzle set:** break "apply a grammar rule" and "see the result" into
separate steps rather than collapsing them. The 6 example puzzles model
this — e.g. `kr1-h-001` (가다 → 가십니다) is 5 steps for what could be
written as a 1-step answer reveal.

---

## Puzzle Types

`type` is documentation for now, not an engine dispatch key — see below.

### `particle-fill` — implemented, reuses the drop-zone mechanic directly

A sentence with a literal `"___"` placeholder in `fromText`; the palette
holds candidate particles; `dropTargets: ["___"]`; `toText` shows the
placeholder replaced. Mechanically **identical** to math_game's algebra
puzzles (a blank being filled), just simpler since there's no multi-side
"apply to both sides" pattern typically needed. `dropSideLabels` still
works if a puzzle ever needs it (e.g. a compound-particle drill).

### `conjugation-chain` — implemented, reuses the step-chain mechanic directly

A verb stem is built up one grammatical piece at a time via the ordinary
step chain — mechanically **identical** to math_game's calculus2
integration-by-parts puzzles (peel off dictionary ending → note vowel
harmony → attach ending → contract, etc.). No new engine code was needed
for this type at all.

### `sentence-order` — schema-planned, NOT implemented

Intended for Korean's SOV word order + particle-marked grammatical roles,
where drilling word order matters differently than in English. Needs a
genuine schema extension: `dropTargets` currently means "one or more
substrings within a single fromText string." Sentence-order instead needs
an **ordered list of slots** the learner fills by dragging word-tiles in,
checked per-slot — closer to a new `slots: [{id, correctTileId}]` +
`tiles: [{id, text}]` shape than a reuse of `dropTargets`. Not started.

### `hangul-block` — schema-planned, NOT implemented

Intended for Chapters 1–2: combining jamo (ㄱ + ㅏ → 가) into a syllable
block is a spatial-assembly problem, not a substring-highlight problem.
Closer in spirit to the diagram pages' SVG interactions (drag jamo into
position slots in a block template) than to the text-based puzzle engine.
Not started; likely belongs in its own dedicated interaction module rather
than bolted onto `buildDropZoneEquation`.

---

## Textbook HTML Conventions

Identical to math_game's conventions (see that project's CLAUDE.md for the
full write-up of TOC structure, `.toc-back` links, `.formula`/`.example`/
`.definition` box classes, glossary `GLOSSARY` object + `.key` spans,
required footer scripts) with these differences:

- **No KaTeX link/script tags** — not needed, don't add them back.
- **No `.neural`/`.ai-note` callouts** — those are math_game-specific
  (Linear Algebra / Graph Theory neural-net framing); don't reuse for
  Korean.
- **New `.letter-grid`/`.letter-card` classes** (see `textbook_korean1.html`
  Chapter 1) for displaying Hangul characters with romanization — a compact
  grid of big-character + small-romanization cards. Reuse this for
  consonant tables in Chapter 2 rather than inventing a new pattern.
- **`.placeholder-note`** — muted italic text marking a chapter as not yet
  written. Remove it the moment real content replaces the placeholder;
  don't leave it alongside real content.
- **Attribution subtitle**: unlike math_game's textbooks (each adapted from
  a specific OpenStax volume, credited in the subtitle), there's no single
  source text for this course — the subtitle just describes the course,
  no citation needed. Don't fabricate an OpenStax-style attribution.
- **Appendix links**: use real, well-known Korean-learning resources
  (Naver Korean Dictionary, Talk To Me In Korean, Duolingo are already
  linked) — same "prefer tools matching this specific chapter arc" guidance
  as math_game.

**Motivation paragraph and one diagram per chapter** (math_game's
requirement) should still apply once chapters 2–12 get real content — Ch1
models the motivation-paragraph half; no diagram was added for Ch1 since
there's no diagram page yet (see **Diagram Pages**).

---

## Diagram Pages

None exist yet. When Hangul stroke order / syllable-block diagrams are
built, name the file `lang_korean1_diagrams.html` (not `math_...`, matching
this project's naming), add it to `DIAGRAMS_MAP` in `index.html`, add the
reciprocal "Diagrams →" header link to `textbook_korean1.html`, and promote
the "soon" card in `diagrams.html` to a live card — this is the exact same
four-step wiring math_game uses for every new diagram page.

---

## Audio Pronunciation

Chapter 1's vowel table is clickable and speaks each vowel aloud, with a
male/female voice toggle. This is the first content beyond math_game's
scope entirely — no equivalent existed there.

**Why synthesized, not recorded/sourced audio:** researched first whether a
license-free, redistributable set of Korean vowel-pronunciation recordings
already existed (Wikimedia Commons/Wiktionary's audio-pronunciation project,
which does have real CC-BY-SA word recordings like `Ko-아이고.wav`, plus a
general web search). Nothing suitable turned up — Commons/Wiktionary don't
cover isolated letter/vowel pronunciation (only real words), and the sites
that do have vowel recordings (90 Day Korean, Korean For Everyone, etc.)
don't license them for redistribution. Local `espeak-ng` synthesis was
chosen over both a from-scratch recording effort and cloud neural TTS
because it needs no API key and works fully offline, matching this
project's (and math_game's) "vendor everything locally" approach. The
accepted tradeoff: it sounds synthetic/robotic, not like a natural human
voice. If a future session has access to real recordings or a cloud TTS API
key, the audio files can simply be swapped — the click-to-play mechanism
doesn't care how the mp3s were produced.

**Pipeline:** `scripts/generate_audio.sh <subfolder> <roman>:<hangul> ...`
wraps `espeak-ng` (male voice `-v ko`, female voice `-v ko+f3`, both
`-s 130` for learner-friendly slower speech) piped through `ffmpeg` to mono
64kbps mp3. Verified before use: `espeak-ng -v ko --ipa -q <hangul>`
produces textbook-correct IPA for all 10 basic vowels (어→ʌ, 으→ɯ, etc.) —
the phoneme mapping is right even though the voice itself sounds synthetic.
**Always synthesize the syllable-block form** (아, 야, 어...), never the
bare jamo (ㅏ, ㅑ, ㅓ...) — Korean vowels are never pronounced or written in
isolation (see Chapter 1's own explanation of the silent-ㅇ placeholder),
and espeak-ng needs a real composed syllable to produce correct output
anyway.

**Files live in `audio/<subfolder>/<name>-male.mp3` /
`<name>-female.mp3`** (currently just `audio/vowels/`). Regenerate or
extend with the same script — e.g. for Chapter 2's consonants:
```
./scripts/generate_audio.sh consonants g:그 n:느 d:드 ...
```

**Engine:** `textbook-audio.js` (new shared script, not present in
math_game) makes any element with `data-audio="<name>"
data-audio-group="<subfolder>"` clickable and keyboard-activatable, playing
`audio/<subfolder>/<name>-<voice>.mp3`. It injects one global voice-toggle
control (`♂ Male` / `♀ Female`) right before the first such element's
containing `.formula` box, persists the choice in localStorage
(`lang-voice`), and applies it to every audio card on the page — one
toggle, not one per table. Reuse this same `data-audio`/`data-audio-group`
pattern for Chapter 2's consonant table and any future vocabulary audio;
don't build a parallel mechanism.

**Recall-practice drill (`.audio-drill`):** a second, separate widget in the
same file, built for Chapter 1's "guess the vowel" flashcard game. Markup:
```html
<div class="audio-drill" data-audio-group="vowels"
     data-audio-pool="a:ㅏ,ya:ㅑ,eo:ㅓ,yeo:ㅕ,o:ㅗ,yo:ㅛ,u:ㅜ,yu:ㅠ,eu:ㅡ,i:ㅣ">
  <div class="audio-drill-card"></div>
  <div class="audio-drill-controls">
    <button class="audio-drill-start">▶ Start Practice</button>
    <button class="audio-drill-stop" style="display:none">■ Stop</button>
  </div>
</div>
```
`data-audio-pool` is `code:displayGlyph` pairs — the code is what's used to
build the audio filename (same codes as `data-audio` elsewhere), the glyph
is what's shown on the card (deliberately the bare jamo, e.g. ㅏ, not the
romanization and not the syllable-block form used for the audio file
itself — the whole point is the learner has no text hint). Flow: Start
picks one random pool item (never repeating the immediately-previous one)
and shows only its glyph; clicking/Enter/Space plays its audio; ~2s after
playback ends, a new item is auto-shown (never auto-played — the learner
must click to check themselves); Stop ends the session and resets to an
idle placeholder state at any time. There is deliberately no correctness
checking — the user self-assesses by ear, exactly as requested when this
was built. Shares the same voice toggle, `lang-voice` setting, and
single-`currentAudio` playback slot as the plain `[data-audio]` cards (only
one sound plays at a time across both mechanisms). Reuse this same
`.audio-drill` pattern for a future consonant-recall or vocabulary-recall
game rather than building a new one.

---

## localStorage Keys

Renamed from math_game's `math-*` to `lang-*` to avoid any cross-project
confusion if ever served from the same origin: `lang-theme`, `lang-score`,
`lang-solved-ids`, `lang-voice` (male/female audio preference, new — no
equivalent in math_game). `gemini-api-key` (in `textbook-ai.js`) and the
`txtnotes\x1f<pathname>` / `notes.<puzzle-id>` keys (in `textbook-notes.js`
and `index.html` respectively) were already pathname/generic-keyed in
math_game and needed no changes.

---

## Lessons Carried Over from math_game

- **Validate `dropTargets` before committing** — see the Python snippet
  above. This was the single most common source of bugs across every
  puzzle set built for math_game.
- **Verify headlessly** (Puppeteer against a local `python3 -m http.server`)
  whenever the Chrome extension isn't connected — caught real bugs in
  math_game's Calculus II diagram page this way (a factorial-label bug and
  a `|| 1` falsy-zero bug), and is how this scaffold's engine port was
  verified end-to-end (full solve flow: drop → stamp → auto-advance →
  completion screen → score/streak/localStorage all confirmed working).
- **A literal `<` immediately followed by a letter, inside text later
  inserted via `innerHTML`, gets misparsed by the browser as a bogus tag
  open** and silently eats content up to the next `>`. This bit both
  `textbook_calculus2.html` and a puzzle-review tool in math_game. Korean
  text has no obvious equivalent character to worry about, but if any
  future content embeds literal `<`/`>` (e.g. explaining a "less than"
  particle comparison), escape it as `&lt;`/`&gt;` rather than writing it
  raw into an HTML template string.
- **New topics get appended last**, never inserted mid-list, in
  `#topic-select` — `topicIndex` is derived live from option position, and
  reordering silently renumbers every puzzle's "global problem number" for
  every topic after the insertion point. Only matters once Korean II or
  another language is added.
