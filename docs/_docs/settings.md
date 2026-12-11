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
| Journal notes folder | `Daily` |
| Add done date | on |
| Mark in progress with [/] | on |
| Mark next with [>] | on |
| Mark someday with [<] | on |
| New and moved tasks go at | The end of the note |
| Dates: Schedule labels | Friendly (Fri 23 Oct) |
| Dates: Done date | Small and muted |
| Tags | `#p1`, `#p2`, `#p3`, `#bugs` |
| Period types | Daily, Weekly, Monthly, Yearly on; Quarterly off |
| Period types: note templates | none, so new notes start empty |
| Period types: note formats | flat in the folder (`YYYY-MM-DD`, `GGGG-[W]WW`, `YYYY-MM`, `YYYY-[Q]Q`, `YYYY`) |
| Experimental: Questions with [?] | off |
| Experimental: Ideas with [I] | off |
| Experimental: Checkbox icons | off |

**New and moved tasks go at** applies to every way a task lands in a note: **Move task to note…**, **Send task to…**, Review overdue and the **New task** button in the Klaar Table and Board. The top of the note is just below any frontmatter.

**Note formats** (on each period type's page) put new journal notes in subfolders, written like the format in Obsidian's Daily notes settings. `YYYY/MM/YYYY-MM-DD` puts today's note in `Daily/2026/12/2026-12-11.md`, and `GGGG/MM/GGGG-[W]WW` puts a week note in the month of its Monday. Text in `[brackets]` is kept as written, so `[Weekly]/GGGG-[W]WW` gives week notes a folder of their own. The file name is always the date the way Klaar writes it, so `>[[2026-12-11]]` links keep working; below the field, Klaar shows where today's note goes, or what's wrong with the format. Notes you already have stay where they are, and Klaar finds a journal note in any folder below the journal notes folder.

If you use the core Daily notes plugin or Periodic Notes, **Use Daily notes settings** (or **Use Periodic Notes settings**) copies their folder, formats and templates in one go.

<!-- Screenshot: Settings → Klaar, showing the Tags list with colours and roles. Save as docs/assets/settings.png -->

### Tune the look with Style Settings {#style-settings}

With the [Style Settings](https://github.com/mgmeyers/obsidian-style-settings) plugin installed, a Klaar section lets you change:

- **Pill tint**: how strongly a tag's colour fills its pill.
- **Text colour strength**: how much of the tag's colour goes into its text.
- **Pill corner radius** and **Tag font weight**.
- **Overdue date** and **Current date**: the date chip colours, for light and dark themes.

### Use Klaar with your theme {#themes}

Klaar works with the default Obsidian theme and with Minimal, in light and dark mode. More themes will be tested over time. With reduced motion turned on, nothing slides or fades.

Most themes draw the same tick for every marker. To give each marker its own icon, turn on **Settings** → **Klaar** → **Experimental** → **Checkbox icons**: `[/]`, `[-]`, `[>]`, `[<]`, `[?]` and `[I]` then get their own icon in your notes and in Klaar's views, and `[x]` keeps your theme's tick. Leave it off if your theme already draws its own, like Minimal.

If something looks off in your theme, please [open an issue](https://github.com/i-am-fran/obsidian-klaar/issues).
