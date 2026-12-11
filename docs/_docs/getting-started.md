---
title: Get Started
slug: getting-started
order: 1
headings:
  - id: install
    label: Install Klaar
  - id: journal-folder
    label: Set up your journal folder
  - id: first-task
    label: Write your first task
  - id: next-steps
    label: Where to go next
---

Klaar is a task manager for Obsidian. Your tasks stay plain Markdown checkboxes in your own notes, and you decide when each one comes to your attention: link it to a day, week, month, quarter or year, and it shows up in that period's journal note. Nothing is stored anywhere else.

<video src="{{ '/assets/klaar-intro.mp4' | relative_url }}" poster="{{ '/assets/klaar-intro.jpg' | relative_url }}" controls playsinline preload="none" class="doc-section__media" aria-label="The two-minute Klaar intro: writing and scheduling tasks, the calendar, today's note, reviewing overdue tasks, the Bases table and board, and the commands"></video>

### Install Klaar {#install}

You need Obsidian 1.13.0 or newer. Klaar works on desktop and mobile.

To install Klaar:

1. Open **Settings** → **Community plugins** → **Browse**.
2. Search for **Klaar**.
3. Click **Install**, and then **Enable**.

<div class="actions not-prose">
  <a class="button button--primary" href="https://obsidian.md/plugins?id=klaar">Install in Obsidian{% include arrow-icon.html %}</a>
</div>

Want every release as soon as it's out? Add `i-am-fran/obsidian-klaar` in the BRAT plugin instead. You can also install by hand: download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/i-am-fran/obsidian-klaar/releases/latest) into `<vault>/.obsidian/plugins/klaar/`, and then turn on Klaar under **Settings** → **Community plugins**.

### Set up your journal folder {#journal-folder}

Klaar keeps your day, week, month, quarter and year notes in one folder, called `Daily` unless you change it. If your daily notes already live somewhere else, point Klaar there:

1. Open **Settings** → **Klaar**.
2. Under **Journal notes**, change **Folder** to your folder, or press **Copy** next to **Use Daily notes settings**.

Notes in year and month subfolders, like `Daily/2026/12/2026-12-11.md`, work too: set a [note format](docs.html#klaar-settings) such as `YYYY/MM/YYYY-MM-DD`.

The calendar opens in the right sidebar the first time Klaar runs. Click today to open today's note. If it doesn't exist yet, Klaar asks before creating it.

### Write your first task {#first-task}

Try it out:

1. In any note, write `- [ ] Call the plumber`.
2. Type `>` at the end of the line.
3. Choose **Tomorrow**.
4. Click tomorrow in the calendar.

The task is listed at the top of tomorrow's note. Tick it there, and it's ticked in the note where you wrote it.

### Where to go next {#next-steps}

Klaar grows with you. Each step builds on the one before, so start with the first and add the others when you want them:

1. [The Basics](#the-basics): write tasks anywhere, give them a date with `>`, and plan from your journal notes.
2. [Great Features](#great-features): a table or a board of the tasks in any base, and a quick way to catch up on what's overdue.
3. [Tips & Tricks](#tips-and-tricks): how to plan a week, and the commands worth a hotkey.
