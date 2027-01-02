# NexDocs

**An offline word processor that runs as a single HTML file — no account, no server, no install.**

NexDocs is the documents sibling of [NexSheet](../nexsheet) and part of the NexOffice family alongside the
[Nexus browser](https://github.com/shivang-jindal/nexus-browser-embed) and NexHigh Linux (where it ships as a local page). Open `nexdocs.html` in any modern browser — from your downloads folder, a USB stick, or inside NexHigh — and it just works, offline, forever. Your documents autosave to the browser's local storage on this machine only.

## Download a version

Every release attaches the single file itself:

- **GitHub release `v0.1.0`** → download `nexdocs.html`, open it in your browser. Done.
- Or clone this repo and open `nexdocs.html` directly.

There is nothing to build and nothing to install. One file *is* the app.

## Features

Google-Docs-style ribbon on an A4 page canvas:

- **File** — New, Delete, Save (JSON, `Ctrl+S`), Open (JSON), Download standalone HTML, Download Markdown, Download Plain Text, Print (`Ctrl+P`, A4 print stylesheet with all chrome hidden).
- **Edit** — Undo/Redo, Find & Replace panel (`Ctrl+H`) with live match counts as you type and replacement counts.
- **Styles** — Normal text, Heading 1/2/3, Quote.
- **Font** — Bold, Italic, Underline, Strikethrough, Superscript/Subscript (x² / x₂), clear formatting, text color, highlight color.
- **Paragraph** — align left/center/right, bullet and numbered lists, indent/outdent.
- **Insert** — links, horizontal rules, page breaks (which print as real page breaks), tables (choose rows/columns; first row becomes headers, cells are editable), a **Contents** list that links to your headings (anchors are assigned automatically and survive HTML/Markdown export), and a **Symbols** palette (currency, ticks, arrows, math and punctuation glyphs inserted at the caret).
- **Spellcheck toggle** and **Focus mode** (hides all chrome for distraction-free writing; `Esc` or the Exit button leaves it) in the ribbon.
- **Word goal** in the status bar (persists locally): set a target and watch `% complete · words to go`, with a ✓ when you reach it. **Insert → Date/Time** stamps the current date or time at the caret.
- **Outline panel** (Edit → Outline) — your Heading 1/2/3 structure listed live; click an entry to jump to it. Updates as you type while open.

And around the page:

- **Multiple documents** — switch from the dropdown in the top bar; the title field renames the active document everywhere (list and downloads).
- **Autosave** to local storage as you type, with a "Saved locally" timestamp in the status bar.
- **Word/character counts and reading time** (≈200 wpm) update live in the status bar.
- Markdown export converts headings, emphasis, links, lists and rules; HTML export downloads a standalone printable document with its own styles baked in.

Keyboard: `Ctrl+B/I/U` formatting, `Ctrl+Z/Y` undo/redo, `Ctrl+S` save, `Ctrl+H` find & replace, `Ctrl+P` print.

## Honest limits

- Local storage is per-browser and per-machine: clearing browser data clears the autosave. Use **Save** (JSON download) for copies you keep — and to move a document to another machine.
- Editing uses the browser's built-in rich-text engine (`contentEditable`/`execCommand`). It is dependable across Chrome, Edge, Firefox and Safari for everyday writing, but exotic pasted content (complex tables, embedded objects) is simplified rather than preserved perfectly.
- No collaboration, no comments, no tracked changes, no image uploads in this version — the page is text-first by design, and everything exports cleanly to HTML/Markdown/text.
- Page breaks print as page breaks; automatic repagination is the browser printer's job (`Ctrl+P` → Save as PDF works well).

## Printing & PDFs

`Ctrl+P` (or the Print button) prints just the document — A4, sensible margins, no toolbar. Choose "Save as PDF" in the print dialog for a PDF copy, offline, in any browser.

## Development

```sh
node --test     # parses the page script and tests the pure conversion core
```

The Markdown/text conversion and word counting live in a marked pure core section of `nexdocs.html` (string transforms only) so they can be tested headlessly. There is no build step and no dependencies — the file in the repo root is the shipped product.

## License

MIT — see `LICENSE`.
