---
title: Great Features
slug: great-features
order: 3
headings:
  - id: add-view
    label: Add a Klaar view to a base
  - id: table
    label: See your tasks in a table
  - id: board
    label: Plan on a board
  - id: tag-columns
    label: Add columns for your own tags
  - id: board-rows
    label: Split a board into rows
  - id: send-task
    label: Send tasks on
  - id: review-overdue
    label: Review overdue tasks
  - id: period-types
    label: Choose which periods you use
  - id: templates
    label: Start new notes from a template
  - id: sort-tasks
    label: Sort a note's tasks
  - id: done-to-bottom
    label: Move done tasks to the bottom
  - id: questions-ideas
    label: Park questions and ideas
---

Once you're used to the basics, these are the tools that save the most time: a table or a board of your tasks, a quick way to send tasks on, and a review for when you've been away.

### Add a Klaar view to a base {#add-view}

Klaar adds two views to Obsidian Bases: Klaar Table and Klaar Board. They show the tasks inside the notes a base matches, so a base filtered to a project folder or a tag gives you that project's tasks. Klaar uses Bases' own filters rather than a query language of its own.

To add a Klaar view:

1. Open a base, or create one.
2. Click the view name at the top left, and then **Add view**.
3. Choose **Klaar Table** or **Klaar Board**.

Everything Klaar adds is under **Configure view**, and each view remembers its own choices.

Both views have a bar at the top. The search box filters by task text, tags and note names, and the count next to it reads "12 of 40" while search or filters hide some tasks. **New task** adds `- [ ] your text` to today's note, creating the note if needed. **Today** opens today's note, and the arrow next to it opens this week's, month's, quarter's or year's note. Cmd-click (Ctrl-click on Windows and Linux) opens it in a new tab. To hide the bar, turn off **Show search**. On a phone the buttons show only their icons.

### See your tasks in a table {#table}

A Klaar Table lists your tasks with their date and note. You can tick a task, click its text to open it at its line, use the ⋯ button to send it on, or drag the row onto the calendar.

![A Klaar Table searched for ridely and grouped by note, showing 13 of 103 tasks with their priority pills, date chips and notes]({{ '/assets/table.webp' | relative_url }}){: .doc-section__media}

Under **Configure view** you can change:

- **Columns**: add Status, Priority, Tags or Heading next to Task, Date and Note. A Priority or Tags column takes those pills out of the task text.
- **Filters**: Status, When (Overdue, Today, This week, Undated), Marker, Tag and **Show subtasks**. **Tag** lists every tag on your tasks, so `#claude` shows only tasks tagged `#claude` or a tag nested under it, like `#claude/review`.
- **Sort and group**: sort by Date, Priority, Note or Task, turn on **Reverse sort**, and group by date, note, priority or tag. Grouped by tag, a task with two tags shows under both, and untagged tasks come last under No tag.

The table starts sorted by date, with priority tasks first within each date. A subtask shows the task it belongs to above its text, like "↳ Release new version"; click it to open that task. A task with subtasks shows how many are done, like "1/2", in green once they all are. Cancelled subtasks don't count.

### Plan on a board {#board}

A Klaar Board shows your tasks as cards in columns, and dragging a card is how you change a task. Choose what the columns are under **Configure view** → **Columns**:

| Columns | The board shows |
| --- | --- |
| Status | To do, Next, In progress, your tag columns, Someday, Question and Idea (when they're on), Done |
| Priority | High, Medium, Low, No priority |
| Date | Overdue, Today, This week, Later, Undated |

![A Klaar Board by status, searched for ridely: To do, Next, In progress, Someday and Done columns, each card with its priority, date chip and note]({{ '/assets/board.webp' | relative_url }}){: .doc-section__media}

Drag a card to another column, and Klaar rewrites just that task's line:

- **Done** ticks it, with the done date if that's on. **To do**, **Next**, **In progress**, **Someday**, **Question** and **Idea** set its marker.
- A priority column swaps its priority tag.
- **Today** and **This week** set its date, **Undated** removes it, and **Later** opens the date picker. Overdue doesn't take drops.

Cancelled tasks don't show on the board. Also under **Configure view**: **Show done** (status board only), **Column width**, **Rows**, and the same filters and sort as the table. A long column shows its first 100 cards.

### Add columns for your own tags {#tag-columns}

A tag like `#waiting` or `#blocked` can have its own column on a board by status, between In progress and Someday.

To add a tag column:

1. In **Settings** → **Klaar** → **Tasks** → **Tags**, add the tag with the Label role.
2. On the board, open **Configure view** → **Tag columns**.
3. Turn on the tag.

Each board has its own tag columns, so one board can have a Waiting column while another doesn't. Drop a card on a tag column to add the tag; drop it on any other status column to remove it. If a task has more than one of these tags, the one listed first in settings wins.

### Split a board into rows {#board-rows}

**Configure view** → **Rows** splits a board into bands by date, note, priority or tag, each with every column. Click a row's title to fold it away. A board by priority can't have priority rows, and a board by date can't have date rows.

Rows are only for looking: dragging a card to another row changes nothing, and dragging it to another column works as usual. A task with two tags shows in both tag rows.

### Send tasks on {#send-task}

Plans change. Klaar makes moving a task cheap, so an old list never turns into a pile of guilt.

Click the ⋯ button on a task in a journal note, a Klaar Table or a Klaar Board, and choose Today, Tomorrow, This week, Next week, This month, Next month or **Pick a date…**. The same menu has **Move to note…**, **Someday** and **Cancel task**.

![Today's note with the Overdue section open and a task's ⋯ menu showing Today, Tomorrow, This week, Next week, This month, Next month, Pick a date…, Move to note…, Someday and Cancel task]({{ '/assets/task-menu.webp' | relative_url }}){: .doc-section__media}

What happens depends on where the task lives:

- **In a journal note**, the task moves into the new note, with its subtasks, and loses its old `>` link: the note it's in is now its date. If that note doesn't exist yet, Klaar creates it.
- **In any other note**, like a project note, the task stays where it is and gets a link to the new period, so the project keeps its tasks.

A notice says where the task went, with an **Undo** button. In the editor, **Send task to…** does the same for the task under the cursor or every task in a selection, and Cmd-Z brings them back.

To carry a whole journal note forward, choose **Move open tasks to…** from the command palette or the note's ⋯ menu. It moves every unfinished task, with its subtasks, in one go.

### Review overdue tasks {#review-overdue}

Back after a break? **Review overdue tasks** goes through what's overdue one task at a time, oldest first, so you decide about each one instead of facing the whole list. Start it from the command palette, or click **Review** at the right of the Overdue heading in today's note.

Press a single key for each task:

| Key | Does |
| --- | --- |
| <kbd>T</kbd> | Today |
| <kbd>M</kbd> | Tomorrow |
| <kbd>W</kbd> | This week |
| <kbd>N</kbd> | Next week |
| <kbd>O</kbd> | This month |
| <kbd>X</kbd> | Next month |
| <kbd>D</kbd> | Pick a date… |
| <kbd>Space</kbd> | Complete, with the done date if that's on |
| <kbd>S</kbd> | Someday |
| <kbd>C</kbd> | Cancel task |
| <kbd>Enter</kbd> | Skip |
| <kbd>Backspace</kbd> | Undo the last one |

Tasks move or get a new link by the same rule as the ⋯ menu. On a phone the review opens as a sheet along the bottom of the screen, with a button for each choice.

![The Review overdue window on task 5 of 11, Button component with all states, overdue since Wed 28 Oct, with keys to send it to Today, Tomorrow, This week, Next week, This month or Next month, or to complete, park, cancel or skip it]({{ '/assets/review.webp' | relative_url }}){: .doc-section__media}

### Choose which periods you use {#period-types}

Not everyone plans by quarter. Daily, weekly, monthly and yearly notes are on to start with, and quarterly is off. Turn any of them on or off in **Settings** → **Klaar** → **Journal notes**: each type has its own page, and the list shows which are on.

A period type that's off disappears from the scheduled sections, the calendar, the date picker and the review. With weekly off, a day note shows "Scheduled this month" instead.

### Start new notes from a template {#templates}

Each period type can have its own template, so every new week note can start with the same headings, or with the things you do every week.

To pick a template:

1. Open **Settings** → **Klaar** → **Journal notes**, then the period type.
2. Under **Template**, choose a note from your vault.

Whenever Klaar creates a note of that kind (from the calendar, when you send a task to a new week, or when you add a task from a base), the note starts with the template's text. Notes that already exist are never changed. If the template has been moved or deleted, Klaar creates the note empty and tells you.

Klaar fills in the same placeholders as Obsidian's core Templates plugin:

| You write | It becomes |
| --- | --- |
| `{% raw %}{{title}}{% endraw %}` | the note's name, like `2026-W45` |
| `{% raw %}{{date}}{% endraw %}` | the first day of the period, like `2026-11-02` for week 45 |
| `{% raw %}{{date:dddd D MMMM}}{% endraw %}` | that day in your own [format](https://momentjs.com/docs/#/displaying/format/): `Monday 2 November` |
| `{% raw %}{{time}}{% endraw %}` | the time the note was created, or `{% raw %}{{time:FORMAT}}{% endraw %}` |

Anything else, like Templater's `<% %>` code, stays as written. If Templater's "Trigger on new file creation" is on, Templater fills it in.

### Sort a note's tasks {#sort-tasks}

**Sort tasks** puts every task list in a note in order: in progress, next, to do, someday, questions, ideas, done, and then cancelled. Within each group, `#p1` comes before `#p2` and `#p3`, and then the earliest date comes first, with undated tasks last. Subtasks move with their task, and each list under a heading is sorted on its own.

Choose it from the command palette, the right-click menu or the note's ⋯ menu. Klaar asks first, and one undo puts everything back. The command is missing when the note is already sorted.

### Move done tasks to the bottom {#done-to-bottom}

**Move done tasks to the bottom** clears finished work out of the way. It moves every done task in the note, with its subtasks, under a `## Done` heading at the end, and adds the heading if there isn't one. If the note already has `## Done` somewhere else, the tasks go to the end of that section.

Choose it from the command palette, the right-click menu or the note's ⋯ menu. Klaar asks first, and one undo brings the tasks back. Done subtasks of open tasks, cancelled tasks and tasks in code blocks stay where they are.

### Park questions and ideas {#questions-ideas}

Some lines aren't tasks yet: a question to think about, an idea for later. Klaar can keep them with your tasks without cluttering your day. This is experimental, and off until you turn it on.

To turn on questions and ideas:

1. Open **Settings** → **Klaar** → **Markers**.
2. Turn on **Questions with [?]**, **Ideas with [I]**, or both.

Write `- [?]` for a question and `- [I]` (capital I) for an idea. Like someday tasks, they stay out of the scheduled sections, Overdue, the calendar and the open-task filters. A Klaar Table finds them under **Status** → **Questions** or **Ideas**, and a status board gives each its own column. Tick one when it's answered or done with, and it becomes an ordinary done task.

**Toggle question** and **Toggle idea** switch a task between open and `[?]` or `[I]`. On a plain line or bullet, they turn it into a question or idea task.
