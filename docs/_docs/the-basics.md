---
title: The Basics
slug: the-basics
order: 2
headings:
  - id: write-task
    label: Write a task
  - id: date-picker
    label: Schedule a task
  - id: date-chips
    label: Read a date chip
  - id: markers
    label: Mark a task's progress
  - id: complete-task
    label: Complete or cancel a task
  - id: tags
    label: Set a priority with tags
  - id: journal-notes
    label: Plan from your journal notes
  - id: working-in-a-note
    label: Work from a journal note
  - id: calendar
    label: Move around with the calendar
  - id: reschedule
    label: Reschedule by dragging
---

Everything Klaar understands is something you could type by hand. Read on to learn how to write a task, give it a date, and find it again in the right journal note.

### Write a task {#write-task}

Write a task wherever it comes up: a meeting note, a project note, today's note. Klaar reads ordinary Markdown tasks, so there's nothing new to learn:

```markdown
- [ ] Send the quarterly report
```

A task nested under another task is a subtask. Subtasks show everywhere Klaar lists tasks, and they move with their task.

A task you write straight into a journal note, without a date, belongs to that note's period. A task in `Daily/2026-W43.md` is a task for week 43.

![A project note with tasks in progress, next, open, done and cancelled, each with a priority pill and a date chip: Thu 29 Oct in red, Today, Week 44, Week 45, Nov 2026]({{ '/assets/project-note.webp' | relative_url }}){: .doc-section__media}

### Schedule a task {#date-picker}

A date in Klaar is the period you plan to do a task in. Most things belong to a week, bigger ones to a month or a year, and only a few to a specific day.

To schedule a task:

1. Type `>` at the end of the task's line.
2. Keep typing to filter the list, like `>fri` or `>next`.
3. Choose a day or a period.

Klaar replaces the `>` with a link, like `>[[2026-10-23]]` or `>[[2026-W43]]`. The list offers Today, Tomorrow and the next seven days by name, This week, Next week, This month, Next month, This quarter (when quarterly notes are on) and This year. Type a full key, like `2026-W45`, to pick that exact period:

| Key | Period |
| --- | --- |
| `2026-10-19` | day |
| `2026-W43` | ISO week, starting Monday |
| `2026-10` | month |
| `2026-Q4` | quarter |
| `2026` | year |

![Typing > at the end of a task in a project note opens the date picker: Today, Tomorrow and the next seven days with their dates]({{ '/assets/schedule-picker.webp' | relative_url }}){: .doc-section__media}

To change a date, choose **Schedule task…** from the command palette or the right-click menu. It opens the same list and replaces the task's link. You can also use the ⋯ menu on a task (see [Send tasks on](#send-task)), drag it onto a day in the [calendar](#calendar), or drag a card on a [board by date](#board).

To put a task in another note instead, choose **Move task to note…** from the command palette or the right-click menu, and then pick the note. Klaar moves the task, with its subtasks, to the end of that note, and its date stays as it is. To put moved tasks at the top (below any frontmatter), change **New and moved tasks go at** in **Settings** → **Klaar**.

### Read a date chip {#date-chips}

In live preview and reading mode, a date link reads as a small chip: Today, Tomorrow, Yesterday, `Fri 23 Oct`, `Week 43`, `Oct 2026`, `Q4 2026` or `2026`. Days and weeks outside the current year get the year too.

The colour tells you how the task is doing:

- **Red**: the task is open and its period has passed.
- **Accent**: the task is open and due this day, week, month, quarter or year.
- **Neutral**: anything else.

Hover a chip to see the date as written, and click it to open that period's note. In live preview, put the cursor on it to edit the link. Prefer to see the link itself? Set **Schedule labels** to **Date as written** in **Settings** → **Klaar**.

### Mark a task's progress {#markers}

Besides open and done, Klaar understands a few more markers. Each one is a single character between the brackets:

| You write | It means |
| --- | --- |
| `- [ ] text` | to do |
| `- [x] text` | done |
| `- [/] text` | in progress |
| `- [>] text` | next |
| `- [<] text` | someday |
| `- [-] text` | cancelled |
| `- [?] text` | question (experimental) |
| `- [I] text` | idea (experimental) |

**Next** is an open task you want to pick up next; it gets its own column on the board. **Someday** parks a task: it leaves the scheduled sections, the calendar and the open-task filters until you bring it back. To switch a task quickly, use **Toggle in progress**, **Toggle next** or **Toggle someday** from the command palette.

You can turn off **In progress with [/]**, **Next with [>]** or **Someday with [<]** in **Settings** → **Klaar** → **Markers**. Klaar then leaves those lines alone. Questions and ideas are off until you turn them on; see [Park questions and ideas](#questions-ideas).

Any other marker, like `[!]` or a lower-case `[i]`, isn't a Klaar task, and Klaar leaves the line alone.

### Complete or cancel a task {#complete-task}

Tick a task to complete it. Klaar adds the date you did it, like ` (@done [[2026-10-23]])`, so your journal keeps a record. Turn this off with **Add done date** in **Settings** → **Klaar**. Under **Done date** you choose whether the date shows small and muted, as a chip, or not at all; the note text stays the same.

To drop a task, cancel it: choose **Cancel task** from the right-click menu or **Toggle cancelled** from the command palette. The line becomes `- [-]`, and a done task loses its done date. **Reopen task** brings it back.

Klaar doesn't delete tasks. Every change it makes is a small rewrite of one line that you can undo, and a cancelled task stays in your journal as a record of what you dropped. To delete a task for good, click its text to open the note at that line, and then delete the line there.

### Set a priority with tags {#tags}

Tags listed in **Settings** → **Klaar** → **Tasks** → **Tags** become coloured pills in the editor, in reading mode and in Klaar's own views. Each listed tag has a colour and a role. Klaar starts with these:

| Tag | Colour | Role |
| --- | --- | --- |
| `#p1` | red | High priority |
| `#p2` | orange | Medium priority |
| `#p3` | yellow | Low priority |
| `#bugs` | purple | Label |

The roles are Label, High priority, Medium priority, Low priority and In progress. Add your own tags, change the colours, or give a tag the In progress role so it marks a task in progress instead of `[/]`. Tags you haven't listed keep your theme's look.

To change a task's priority quickly, use **Cycle priority**: it steps `#p3` → `#p2` → `#p1` → no priority.

### Plan from your journal notes {#journal-notes}

Journal notes are your day, week, month, quarter and year notes. When you open one, Klaar shows the tasks planned for it above your own text. The plans cascade: a week note shows the month around it and each day inside it, so the bigger plans are there every time you plan.

Each note is named after its period and lives in your journal notes folder: `Daily/2026-10-23.md`, `Daily/2026-W43.md`, `Daily/2026-10.md`, `Daily/2026-Q4.md` and `Daily/2026.md`, or in subfolders such as `Daily/2026/10/2026-10-23.md` if you set a note format. When you open one that doesn't exist yet, Klaar asks before creating it.

A journal note shows:

- **Scheduled for today** (or this week, this month…): tasks linked to this note's period.
- **Scheduled this week** (or this month, this year…): open tasks from the period around it, so today's note shows what's still due this week.
- **The periods inside it**: a week note lists each of its days, a month note each of its weeks. These start closed.
- **Overdue**: open tasks whose period has passed, on today's note only.

Within each section, tasks are grouped by note, and then by heading. The count next to a section is its open tasks. In a day note, the tasks you tick move into a **Done** group at the bottom, closed to start, so you can look back on the day without it getting in the way.

![Today's note with Klaar: three tasks scheduled for today, grouped by note and heading, closed Scheduled this week and Overdue sections above the note's own schedule, and the calendar in the sidebar]({{ '/assets/day-note.webp' | relative_url }}){: .doc-section__media}

Fold any section or group. Klaar remembers which sections you keep open for each kind of note, so all your day notes look the same.

Klaar never adds content of its own to a note. It only changes a task line you acted on: ticking it, scheduling it, moving it, or changing its marker or priority.

### Work from a journal note {#working-in-a-note}

You don't need to leave the journal note to act on a task:

- Tick a task, and its line is updated in its own note.
- Click a task's text to open its note at that line. The line flashes so you can find it.
- Click a note's name to open the note. The arrow next to it folds the group.
- Click the ⋯ button to [send the task on](#send-task).

Cmd-click (Ctrl-click on Windows and Linux) opens a note in a new tab.

![Week 45's note: Scheduled for this week and Scheduled this month closed, and the day 2026-11-04 open with its tasks grouped by note and heading, next to the calendar with week 45 selected]({{ '/assets/week-note.webp' | relative_url }}){: .doc-section__media}

### Move around with the calendar {#calendar}

The calendar is how you move between journal notes. It's a month view in the sidebar, with ISO week numbers.

- Click a day or a week number to open its note.
- Click the month, quarter or year name at the top to open that note. The quarter shows when quarterly notes are on.
- Click the arrows to change month, and **Today** to come back.
- Cmd-click (Ctrl-click on Windows and Linux) to open a note in a new tab.

Under a day or a week number, a **ring** means open tasks are scheduled for it, a **check** means it had tasks and all of them are done, and a **dot** means its journal note exists. Cancelled and someday tasks don't count. The markers update as you tick tasks or create and delete notes.

![The Klaar calendar for November 2026 with week numbers, today (the 4th) highlighted, and rings, checks and dots under the days and weeks]({{ '/assets/calendar.webp' | relative_url }}){: .doc-section__media}

The calendar opens in the right sidebar the first time Klaar runs. After that it stays where you put it, or closed if you close it. To bring it back, choose **Open calendar** from the command palette or click the calendar icon in the ribbon.

### Reschedule by dragging {#reschedule}

Drag a task from a journal note, a Klaar Table or a Klaar Board onto a day in the calendar. Klaar changes just that task's date.

Hold Alt (Option on a Mac) while you drag, and the task moves into that day's note instead, the same way [Send tasks on](#send-task) moves it.
