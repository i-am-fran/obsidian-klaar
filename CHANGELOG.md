# Changelog

## 2026.12.3

- **Journal notes in subfolders.** Settings → Journal notes now has a page for each period type, with its toggle, template and a new note format, written like the format in Obsidian's Daily notes settings. `YYYY/MM/YYYY-MM-DD` puts today's note in `Daily/2026/12/2026-12-11.md`, and text in `[brackets]` is kept as written, so `[Weekly]/GGGG-[W]WW` gives week notes a folder of their own. The file name stays the date as Klaar writes it, so your `>[[…]]` links keep working. Below the format Klaar shows where today's note would go, or what's wrong with it, and a type with a broken format gets a warning in the list. Klaar now finds journal notes in any folder below the journal notes folder, and notes you already have stay where they are.
- **Settings are grouped by what they do:** Journal notes (folder and period types), Tasks, Markers (all five, the experimental ones included), Appearance (date labels, done date and checkbox icons). Tags now have their own page under Tasks, which says how many you have. The done date's look hides while done dates are off, and searching settings for words like "daily notes", "status" or "priority" finds the right one.
- **Use your Daily notes or Periodic Notes settings.** If one of them is on, a **Copy** button next to the journal notes folder setting brings over its folder, formats and templates.

## 2026.12.2

- Various mobile improvements and fixes.

## 2026.12.1

- **Checkbox icons on any theme.** Themes like Minimal draw an icon for each task marker; most others show the same tick for all of them. Turn on Settings → Experimental → Checkbox icons and `[/]`, `[-]`, `[>]`, `[<]`, `[?]` and `[I]` get their own icon in your notes and in Klaar's tables, boards and task sections. It's off by default, so a theme that draws its own keeps it.

## 2026.11.5

- **Complete tasks from Review overdue.** Until now the review could only send, park or cancel a task. Now press Space (or tap Complete) to tick it, with the done stamp if that's on, and Backspace undoes it like any other step. Every button in the review also has an icon now, and the "Send to" label is quieter.
- **Subtasks are easier to tell apart in the Klaar Table and Board.** A subtask shows the task it belongs to in small grey text above its own, like "↳ Release new version"; click it to open that task. A task with subtasks shows how many are done, like "1/2", which turns green when all are done. Cancelled subtasks don't count. Subtasks still sit in the column for their own status, and **Show subtasks** in Configure view still hides them.
- On a phone, **Review overdue tasks** is now a sheet along the bottom edge, like Obsidian's own menus, always fits on the screen, and its Send to buttons stand out more from the background. On phones and tablets each button's icon sits at its left edge, so the icons line up in a column.
- The ⋯ menu's Today, Tomorrow, week and month entries have their own icons (the same as in Review overdue), and **Send task to…** and **Move open tasks to…** now have an icon.
- On Klaar Board cards, the note name now sits on the right next to the ⋯ button, the same size as the date and subtask count. Before, it could float in the middle of the card.

## 2026.11.4

- **Templates for new journal notes.** Under Settings → Period types, pick a template note below each period type's toggle. When Klaar creates a day, week, month, quarter or year note, it starts from that template, with `{{title}}`, `{{date}}`, `{{date:FORMAT}}` and `{{time}}` filled in like Obsidian's core Templates. `{{date}}` is the first day of the period, so next week's note shows next week's Monday. Notes that already exist are never changed.
- New command: **Sort tasks** puts every task list in the note in order: in progress, next, to do, someday, questions, ideas, then done and cancelled at the bottom. Within each group, `#p1` comes before `#p2` and `#p3`, then tasks with the earliest date come first and undated ones last. Subtasks move with their task, and each list under a heading is sorted on its own. It's also in the right-click menu and the note's ⋯ menu, and one undo puts everything back.
- **Move done tasks to the bottom** no longer moves a task out of a code block opened with four backticks or `~~~`, or one that follows inline code at the start of a line.
- New commands: **Toggle question** and **Toggle idea** switch a task (or every task in a selection) between open and `[?]` or `[I]`. On a plain line or bullet they turn it into a question or idea task. Like the other toggles they can have a hotkey or go on the mobile toolbar, and they only show up while questions or ideas are turned on under Settings → Experimental.
- On phones and tablets, **Review overdue tasks** has larger buttons that are easier to tap, paired by period (Today and Tomorrow, This week and Next week, This month and Next month), and the keyboard hints are hidden. On a phone it opens as a sheet at the bottom of the screen.
- The **New task** button in the Klaar Table and Board now follows the placement setting too, so with "The top of the note" chosen a new task goes at the top of today's note. The setting is now called **New and moved tasks go at**.
- **Sort tasks** and **Move done tasks to the bottom** now ask before changing the note, and say what will happen.
- The open-note commands have new icons for the toolbar: a clock for today, a calendar for this week, and arrows for previous and next.
- Settings descriptions are shorter.
- Settings has a new **Support** section at the bottom, with buttons to send feedback by email and to buy me a coffee.

## 2026.11.3

- Sorting and grouping by date now go by deadline, so a task due today comes before one due this week, then this month, this quarter and this year.

## 2026.11.2

- A Klaar Table or Klaar Board embedded in a note with `![[Tasks.base]]` now shows its tasks.

## 2026.11.1

- **Send tasks to another day, week or month.** The calendar button on each task (in journal notes, the Klaar Table and the Klaar Board) is now a ⋯ menu: Today, Tomorrow, This week, Next week, This month, Next month, Pick a date…, Move to note…, Someday and Cancel task. A task that lives in a journal note moves into the target note, with its subtasks and without its old `>` link, and Klaar creates the note if it doesn't exist yet. A task in any other note stays in its note and gets the new link instead. The notice that follows has an Undo button.
- New command: **Send task to…** does the same from the editor, for the task under the cursor or every task in a selection. It's also in the right-click menu, and one undo brings the tasks back.
- New command: **Review overdue tasks** shows your overdue tasks one at a time, oldest first. Press T for today, M tomorrow, W this week, N next week, O this month, X next month, D to pick a date, S someday, C cancel, or Enter to skip. Backspace undoes the last one. There's also a quiet **Review** link at the right of the Overdue heading in today's note.
- New command: **Move open tasks to…** moves every unfinished task in a journal note, with its subtasks, to another day, week or month in one go. It's in the command palette and the note's ⋯ menu.
- Hold Alt (Option on a Mac) while dragging a task onto a calendar day to move it into that day's note. A plain drag still only reschedules it.
- The **Move task to note puts it at** setting is now **Moved tasks go at**, and it applies to every way of moving a task.
- **Experimental: questions and ideas.** Under Settings → Experimental you can turn on two more markers: `- [?]` for a question and `- [I]` (capital I) for an idea. Like someday tasks, they stay out of the scheduled sections, Overdue, the calendar and the open-task filters. Find them under Status → Questions or Ideas in a Klaar Table, or in the Question and Idea columns of a status board, where dragging a card in sets the marker. Tick one when it's answered or done with. Both are off by default, and with them off Klaar leaves those lines alone as before.

## 2026.10.25

- The Klaar Table and Klaar Board have a **Tag** filter under Configure view → Filters. It lists every tag on your tasks, not only the ones in Settings → Tags, so you can pick `#claude` and see just those tasks. Nested tags count too: `#claude` also shows `#claude/review`.
- The Klaar Table can group by tag. A task with two tags shows under both, and untagged tasks come last.
- The Klaar Board can be split into **Rows** by date, note, priority or tag. Each row has every column and folds away when you click its title. Dragging a card still only changes its column, never its row.
- On mobile the calendar has more room: the days are wider and the task and note markers sit under the date instead of on top of it.
- On a phone the Klaar Board and Klaar Table leave room at the bottom for the floating navigation bar, so the last card or row is no longer hidden behind it.
- New command: **Toggle cancelled** switches a task between open and cancelled (`[-]`), on the cursor line or every task in a selection. A done task you cancel loses its done stamp. It's also in the right-click menu as **Cancel task**, or **Reopen task** on a cancelled one. Give it a hotkey in Settings → Hotkeys.
- New command: **Move done tasks to the bottom** moves every done task in the note, with its subtasks, under a `## Done` heading at the end, adding the heading if there isn't one. If the note already has `## Done` somewhere else, they go to the end of that section. Done subtasks of open tasks, cancelled tasks and tasks in code blocks stay put. It's in the command palette, the right-click menu and the note's ⋯ menu; give it a hotkey in Settings → Hotkeys.
- New setting: **Move task to note puts it at** the end of the note (as before) or the top. The top is just below any frontmatter.

## 2026.10.24

- **Move task to…** is now called **Schedule task…**, since that's what it does. Hotkeys and mobile toolbar buttons you set up for it keep working. The calendar button on each task now says "Schedule task" too.
- New command: **Move task to note…** moves the task under the cursor, with its subtasks, to the end of another note. It's in the command palette and the editor's right-click menu, with recently opened notes at the top of the list. Undo in the original note brings the task back there.
- New commands open the previous or next day, week, month, quarter or year: **Open previous day's note**, **Open next week's note** and so on. They count from the journal note you have open, so from 24 October, next day opens 25 October and next week opens week 44. From any other note, or from a bigger period like a month note asked for the next day, they count from today. Give them a hotkey in Settings → Hotkeys.

## 2026.10.22

- Every Klaar command now has an icon, so **Move task to…**, the toggles and **Cycle priority** show properly when you add them to the mobile toolbar (Settings → Mobile), instead of a question mark.

## 2026.10.21

- New commands open the note for today, this week, this month, this quarter or this year: **Open today's note**, **Open this week's note** and so on. Give them a hotkey in Settings → Hotkeys. Only the period types you use are listed.
- In the Tasks and Board views, the Today button now has a small arrow next to it. Click it to open this week's, this month's, this quarter's or this year's note instead. Cmd/Ctrl-click opens a new tab.
- On mobile, the toolbar buttons show as icons, and the Today button is back.

## 2026.10.20

- Tag columns no longer need typing: a board's Configure view now lists your tags from Settings → Tags (those with the Tag role), each with a switch. Turn one on to give it a column. Tags you typed into the old list need switching on again.

## 2026.10.19

- Tag columns are now chosen per board: on a Klaar Board with Columns set to Status, list tags under **Tag columns** in the view menu (for example `waiting`, `blocked`). Each gets its own column after In progress, so one board can show Waiting while another doesn't. Drop a card on a tag column to add the tag; drop it anywhere else to remove it.
- Settings → Tags is back to a single dropdown per tag. Tags you had set to Status → Own column are now plain tags: add them as tag columns on the boards where you want them.
- In a day note, completed tasks now sit in a "Done" group at the bottom of "Scheduled for today", closed to start, so what's left to do stays at the top. Open it to look back on the day; Klaar remembers whether you keep it open. The section count now shows only open tasks.

## 2026.10.18

- Tags in settings now have a type: Tag, Priority or Status. A status tag like `#waiting` gets its own column on the status board, after In progress. Drop a card there to add the tag; drop it anywhere else to remove it. Your existing tags keep their meaning, and in progress tags are now a kind of status.
- If a task has more than one status tag, the one listed first in settings wins.
- On mobile, the toolbar in the Tasks and Board views now stays on one line: the New task button shows just its icon and the Today button is hidden.

## 2026.10.17

- In your journal notes, the arrow next to a note's name now opens and closes its tasks. Click the note's name to open the note itself (Cmd/Ctrl-click opens it in a new tab).
- Click a task's text to jump to that task in its note.
- The "Move to day" button now sits at the right end of each task and lines up with the first line of text, whatever your theme.

## 2026.10.16

- If you have reduced motion turned on, date chips no longer fade when you hover over them. The rest of Klaar already worked this way.
- Coloured tags in the editor now look like one single pill, drawn by your theme.
- Each release now comes with a GitHub build attestation, so you can check the files were built from this repository.
- Klaar is out of beta.

## 2026.10.15

- I've renamed period notes to journal notes. The setting is now called "Journal notes folder" and the calendar asks "Create journal note?". Nothing changes in your vault or your settings.

## 2026.10.14

The first public release, still in beta. You need Obsidian 1.13.0 or newer.

- Type `>` on a task line to schedule it for a day, week, month, quarter or year. "Move task to…" does the same from the command palette or the editor menu.
- Your day, week, month, quarter and year notes show the tasks planned for them, the ones from the period around them and the periods inside them. Today's note also shows anything overdue. Klaar doesn't write any of this into your notes.
- A calendar in the sidebar, with week numbers and a marker on days that have tasks. Click a day or week to open its note, or drag a task onto a day to move it.
- Extra markers for in progress `- [/]`, next `- [>]`, someday `- [<]` and cancelled `- [-]`, each with its own command, plus a "Cycle priority" command.
- Coloured tags, with `#p1`, `#p2`, `#p3` and `#bugs` set up to start with, and date chips like `Today` or `Week 43` that turn red when a task is overdue.
- Two views for Bases, Klaar Table and Klaar Board. Search, filter, sort and group your tasks, and drag a card to another column to change just that task.
