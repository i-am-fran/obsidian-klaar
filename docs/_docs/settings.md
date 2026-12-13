---
title: Settings
slug: settings
order: 5
headings:
  - id: klaar-settings
    label: Change Klaar's settings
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
| Journal notes: Weekly: Name week notes by this format | off |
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

**Formats** (on each period type's page, under **Journal notes**) put new journal notes in subfolders, written like the format in Obsidian's Daily notes settings. `YYYY/MM/YYYY-MM-DD` puts today's note in `Daily/2026/12/2026-12-11.md`, and `YYYY/MM/GGGG-[W]WW` puts a week note in the month of its Monday. In week formats, `GGGG` is the year the week belongs to and `YYYY` the calendar year: week 1 of 2026 starts on 29 December 2025, so `YYYY-[W]WW` would name it `2025-W01`. Klaar points this out with a **Fix** button. Text in `[brackets]` is kept as written, so `[Weekly]/GGGG-[W]WW` gives week notes a folder of their own. The file name is the date the way Klaar writes it, so `>[[2026-12-11]]` links keep working; below the field, Klaar shows where today's note goes and one at the turn of the year, or what's wrong with the format. Notes you already have stay where they are, and Klaar finds a journal note in any folder below the journal notes folder.

If you use the core Daily notes plugin or Periodic Notes, **Use Daily notes settings** (or **Use Periodic Notes settings**) copies their folder, formats and templates in one go.

**Name week notes by this format** (on the Weekly page) names week notes, and the links to them, like Periodic Notes instead of by ISO week. It matters where weeks start on Sunday: Periodic Notes' `gggg-[W]ww` then calls the week of 4 January 2027 `2027-W02`, where ISO says `2027-W01`. Turn it on if Periodic Notes made your week notes. Copying Periodic Notes settings picks for you when it can: Periodic Notes' names if you have no week notes or week links yet, ISO weeks if you have week links but no week notes, and it asks when you have week notes, since their names don't say whether Periodic Notes or Klaar made them.

<!-- Screenshot: Settings → Klaar, showing the Tags list with colours and roles. Save as docs/assets/settings.png -->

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
