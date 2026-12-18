---
title: Settings
slug: settings
order: 5
headings:
  - id: klaar-settings
    label: Change Klaar's settings
  - id: note-formats
    label: Write a note format
  - id: style-settings
    label: Tune the look with Style Settings
  - id: themes
    label: Use Klaar with your theme
---

Klaar works without any setup, but you can change where your notes live, which markers and periods you use, and how dates look.

### Change Klaar's settings {#klaar-settings}

All of Klaar's settings are in **Settings** → **Klaar**:

| Setting | Default |
| --- | --- |
| Journal notes: Folder | `Daily` |
| Journal notes: Daily, Weekly, Monthly, Quarterly, Yearly | Daily, Weekly, Monthly, Yearly on; Quarterly off |
| Journal notes: each type's Template | none, so new notes start empty |
| Journal notes: each type's Format | flat in the folder (`YYYY-MM-DD`, `GGGG-[W]WW`, `YYYY-MM`, `YYYY-[Q]Q`, `YYYY`) |
| Tasks: Add done date | on |
| Tasks: New and moved tasks go at | The end of the note |
| Markers: In progress with [/] | on |
| Markers: Next with [>] | on |
| Markers: Someday with [<] | on |
| Markers: Questions with [?] (experimental) | off |
| Markers: Ideas with [I] (experimental) | off |
| Appearance: Schedule labels | Friendly (Fri 23 Oct) |
| Appearance: Done date | Small and muted (shown while Add done date is on) |
| Appearance: Checkbox icons (experimental) | off |
| Tasks: Tags | `#p1`, `#p2`, `#p3`, `#bugs` |

**New and moved tasks go at** applies to every way a task lands in a note: **Move task to note…**, **Send task to…**, Review overdue and the **New task** button in the Klaar Table and Board. The top of the note is just below any frontmatter.

**Formats** (on each period type's page, under **Journal notes**) put new journal notes in subfolders, written like the format in Obsidian's Daily notes settings. `YYYY/MM/YYYY-MM-DD` puts today's note in `Daily/2026/12/2026-12-11.md`, and `YYYY/MM/GGGG-[W]WW` puts a week note in the month of its Monday. Folders can use any letters. Text in `[brackets]` is kept as written, so `[Weekly]/GGGG-[W]WW` gives week notes a folder of their own. Below the field, Klaar shows where today's note goes, or what's wrong with the format. Notes you already have stay where they are, and Klaar finds a journal note in any folder below the journal notes folder. [Write a note format](#note-formats) explains the letters.

**File names.** Journal notes can be named any way you like, as long as the name has the letters that point to one period: `YYYY`, `MM` and `DD` for a day, `GGGG` and `WW` for a week, `YYYY` and `MM` for a month, `YYYY` and `Q` for a quarter, `YYYY` for a year. `DD-MM-YYYY` names today's note `11-12-2026`, and `[W]WW-GGGG` names this week's `W50-2026`. Links Klaar writes use the same names (`>[[11-12-2026]]`). Change a format later and Klaar still reads the notes and links you already have, named the old way, as the same periods; it doesn't rename them. A name can't read as a different ISO period (so not `YYYY-DD-MM`, or `GGGG-WW`, which reads as a month), can't fit two formats at once (a weekly `WW-GGGG` and a monthly `MM-YYYY` both give `12-2026`), and can't hold `* " < > ? /` or start with a dot. Done dates stay as Klaar writes them, `(@done [[2026-12-11]])`.

If you use the core Daily notes plugin or Periodic Notes, **Use Daily notes settings** (or **Use Periodic Notes settings**) copies their folder, formats and templates in one go. If a copied format names notes in a way Klaar can't use, like Periodic Notes' `gggg-[W]ww` for weeks, Klaar says which one to change.

<!-- Screenshot: Settings → Klaar, showing the Tags list with colours and roles. Save as docs/assets/settings.png -->

### Write a note format {#note-formats}

A format is made of letters that stand for parts of the date, the same ones Obsidian's Daily notes and Periodic Notes use. **Capitals matter**: a capital and a small letter are different letters, so `GGGG` and `gggg` don't give the same year, and `MM` is the month while `mm` is minutes. Folders can use every letter below; a file name only its period's letters (see above) and `[text]`, as names like `Monday` would change with Obsidian's language.

| Letters | Gives | For 4 January 2027 |
| --- | --- | --- |
| `YYYY` | The calendar year | `2027` |
| `GGGG` | The year the week belongs to, counted the ISO way | `2027` |
| `gggg` | The year the week belongs to, counted the way your language counts weeks | `2027` |
| `Q` | The quarter | `1` |
| `MM` | The month as a number | `01` |
| `MMMM` | The month's name | `January` |
| `WW` | The week number, counted the ISO way | `01` |
| `ww` | The week number, counted the way your language counts weeks | `02` in US English |
| `DD` | The day of the month | `04` |
| `dddd` | The day's name | `Monday` |
| `[text]` | The text, as written | `text` |

**Why three years?** Most of the time they agree. They differ around New Year, because weeks run across it:

- `YYYY` is the year on the calendar. ISO week 1 of 2026 starts on Monday 29 December 2025, so `YYYY/GGGG-[W]WW` would put it in a `2025` folder. Use `GGGG` for a week's year; if a week format uses `YYYY`, Klaar says so.
- `GGGG` and `WW` count weeks the ISO way: weeks start on Monday, and week 1 is the one with the year's first Thursday. This is how Klaar counts weeks, and how most of Europe numbers them.
- `gggg` and `ww` count weeks the way Obsidian's language does. In US English weeks start on Sunday and week 1 is the one with 1 January, so the week of Monday 4 January 2027 is `2027-W02`, where ISO says `2027-W01`. Periodic Notes uses `gggg-[W]ww` by default. Klaar can't name week notes that way: use `GGGG-[W]WW`, or `GGGG` and `WW` in any order.

`YYYY` is still right in a folder for a month or quarter: `YYYY/MM/GGGG-[W]WW` puts a week in the folder of the month its Monday is in.

**Easy to mix up:** `MM` is the month and `mm` minutes; `DD` is the day of the month and `dd` the day of the week; `YYYY` is the calendar year and `GGGG` the week's year.

Some formats to start from:

| Notes | Format | The note for 13 December 2026 goes in |
| --- | --- | --- |
| Daily | `YYYY/MM/YYYY-MM-DD` | `2026/12/2026-12-13.md` |
| Daily, day first | `YYYY/MM/DD-MM-YYYY` | `2026/12/13-12-2026.md` |
| Weekly | `GGGG/GGGG-[W]WW` | `2026/2026-W50.md` |
| Weekly, week first | `GGGG/[W]WW-GGGG` | `2026/W50-2026.md` |
| Monthly | `YYYY/YYYY-MM` | `2026/2026-12.md` |
| Monthly, month first | `YYYY/MM-YYYY` | `2026/12-2026.md` |
| Quarterly | `YYYY/YYYY-[Q]Q` | `2026/2026-Q4.md` |
| Yearly | `YYYY` | `2026.md` |

The full list of letters is in the [moment.js documentation](https://momentjs.com/docs/#/displaying/format/).

### Tune the look with Style Settings {#style-settings}

With the [Style Settings](https://github.com/mgmeyers/obsidian-style-settings) plugin installed, a Klaar section lets you change:

- **Pill tint**: how strongly a tag's colour fills its pill.
- **Text colour strength**: how much of the tag's colour goes into its text.
- **Pill corner radius** and **Tag font weight**.
- **Overdue date** and **Current date**: the date chip colours, for light and dark themes.

### Use Klaar with your theme {#themes}

Klaar works with the default Obsidian theme and with Minimal, in light and dark mode. More themes will be tested over time. With reduced motion turned on, nothing slides or fades.

Most themes draw the same tick for every marker. To give each marker its own icon, turn on **Settings** → **Klaar** → **Appearance** → **Checkbox icons**: `[/]`, `[-]`, `[>]`, `[<]`, `[?]` and `[I]` then get their own icon in your notes and in Klaar's views, and `[x]` keeps your theme's tick. Leave it off if your theme already draws its own, like Minimal.

If something looks off in your theme, please [open an issue](https://github.com/i-am-fran/obsidian-klaar/issues).
