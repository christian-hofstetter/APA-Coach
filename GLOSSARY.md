# APA Coach (desktop)

A Windows desktop app that checks the citations and reference list in text a psychology student pastes in, following APA 7 with German terms, and highlights where the problems are. Terms are in English; the German label in brackets is what the interface shows.

## Input

**Check** [Prüfung]:
One run of every **Rule** over the **Pasted text**.
_Avoid_: scan, analysis, paste check

**Pasted text** [Eingefügter Text]:
The text the student pastes into the app, copied from Word, with italics and bold kept where the clipboard provides them.
_Avoid_: document, upload, input

**Body text** [Fließtext]:
The part of the **Pasted text** before the **Reference list**, where in-text citations live.

**Reference list** [Literaturverzeichnis]:
The entries under the reference list heading („Literaturverzeichnis", „Literatur" or „Referenzen"). Without that heading, the student says whether the **Pasted text** is **Body text** or a **Reference list**.
_Avoid_: bibliography, references, works cited

**Reference entry** [Literaturangabe]:
One source in the **Reference list**. Its language (German or English) decides which abbreviations are valid in it.
_Avoid_: citation (that's the in-text mention), source

## Results

**Rule** [Regel]:
One citation or reference requirement the app tests, such as "DOI format" or "alphabetical order".
_Avoid_: check (that's the whole run)

**Finding** [Hinweis]:
One place in the **Pasted text** where a **Rule** fails or needs review, tied to the exact citation or reference entry it concerns.
_Avoid_: issue, error

**Not checkable** [Nicht prüfbar]:
The outcome for a **Rule** that the **Pasted text** cannot support, such as italics when only plain text was pasted. It is shown, never hidden, and never counts as a pass.

**Annotated view** [Markierter Text]:
The **Pasted text** with every **Finding** highlighted in place.
_Avoid_: preview, highlight mode
