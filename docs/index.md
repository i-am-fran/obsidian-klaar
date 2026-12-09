---
layout: home
sections:
  - id: how-it-works
    label: How it works
  - id: features
    label: Features
  - id: explore
    label: Explore
---
<p class="lede">{{ site.tagline }}</p>

<div class="actions">
  <a class="button button--primary" href="https://obsidian.md/plugins?id=klaar">Install in Obsidian{% include arrow-icon.html %}</a>
  <a class="button" href="{{ site.github_url }}">View on GitHub</a>
</div>

<video src="{{ '/assets/klaar-intro.mp4' | relative_url }}" poster="{{ '/assets/klaar-intro.jpg' | relative_url }}" controls playsinline preload="none" class="showcase" aria-label="The two-minute Klaar intro: writing and scheduling tasks, the calendar, today's note, reviewing overdue tasks, the Bases table and board, and the commands"></video>

## How it works {#how-it-works}

Klaar grows with you. There are four ways to use it, and each builds on the one before, so start with the first and add the others when you want them.

### 1. Tasks anywhere

Write a task wherever it comes up: a meeting note, a project note, today's note. Type `>` at the end of the line and choose a day, a week, a month or a year. Klaar adds a link to that period's note, which reads as a small date chip:

```markdown
- [ ] Send the quarterly report #p1 >[[2026-W43]]
```

![A project note with tasks in progress, next, open, done and cancelled, each with a priority pill and a date chip: Thu 29 Oct in red, Today, Week 44, Week 45, Nov 2026]({{ '/assets/project-note.webp' | relative_url }}){: .showcase}

Learn more: [The Basics]({{ '/docs.html#the-basics' | relative_url }}).

### 2. With journal notes

Open your week note, and the task is there, along with what you planned for the month around it and for each day inside it. Today's note shows what's due today, what's still open this week and anything overdue. Tick a task there, and it's ticked in the note where you wrote it. A calendar in the sidebar takes you between notes.

![Today's note with Klaar: three tasks scheduled for today, grouped by note and heading, closed Scheduled this week and Overdue sections above the note's own schedule, and the calendar in the sidebar]({{ '/assets/day-note.webp' | relative_url }}){: .showcase}

Learn more: [Plan from your journal notes]({{ '/docs.html#journal-notes' | relative_url }}).

### 3. With Bases

Klaar Table and Klaar Board show the tasks of any base. Search, filter and group them, and drag a card to Done, In progress, a priority or a date: Klaar changes just that line. A board by date puts every task without a date in its own column.

![A Klaar Board by status, searched for ridely: To do, Next, In progress, Someday and Done columns, each card with its priority, date chip and note]({{ '/assets/board.webp' | relative_url }}){: .showcase}

Learn more: [Add a Klaar view to a base]({{ '/docs.html#add-view' | relative_url }}).

### 4. Catching up

Plans change. Send any task on from its ⋯ menu: a task in a journal note moves into the new day's or week's note, and a task in a project note gets a new link. Back after a break? **Review overdue tasks** goes through what's overdue one task at a time, with a single key for each.

![The Review overdue window on task 5 of 11, Button component with all states, overdue since Wed 28 Oct, with keys to send it to Today, Tomorrow, This week, Next week, This month or Next month, or to complete, park, cancel or skip it]({{ '/assets/review.webp' | relative_url }}){: .showcase}

Learn more: [Review overdue tasks]({{ '/docs.html#review-overdue' | relative_url }}).

***

## Features {#features}

**Plan on different horizons.** Most things belong to a week, bigger ones to a month or a year. Each note shows the periods around and inside it, so nothing gets lost between notes.

**Part of Obsidian.** Plain checkboxes, ordinary tags like `#p1`, a calendar in the sidebar, and tables and boards in Bases instead of a query language.

**Minimal on purpose.** Klaar never adds content of its own to your notes: it only changes the task lines you act on, and your tasks stay plain Markdown. If you stop using Klaar tomorrow, nothing breaks. It only reads the Markdown files in your vault, on your device, and does not connect to the internet. There are no recurring tasks, times or stats either; the [frequent questions]({{ '/docs.html#faq' | relative_url }}) explain why.

[Every feature, including the little ones]({{ '/docs.html#all-features' | relative_url }}).

***

<div class="section-head">
  <h2 id="explore">Explore</h2>
  <a class="pill" href="{{ '/docs.html' | relative_url }}">All docs</a>
</div>

<ul class="arrow-list">
  <li><a class="arrow-card" href="{{ '/docs.html#getting-started' | relative_url }}"><span class="arrow-card__text"><span class="arrow-card__title">Get Started</span><span class="arrow-card__desc">Install Klaar and write your first task.</span></span>{% include arrow-icon.html %}</a></li>
  <li><a class="arrow-card" href="{{ '/docs.html#the-basics' | relative_url }}"><span class="arrow-card__text"><span class="arrow-card__title">The Basics</span><span class="arrow-card__desc">Write tasks anywhere, give them a date with &gt;, and plan from your journal notes.</span></span>{% include arrow-icon.html %}</a></li>
  <li><a class="arrow-card" href="{{ '/docs.html#great-features' | relative_url }}"><span class="arrow-card__text"><span class="arrow-card__title">Great Features</span><span class="arrow-card__desc">Tables and boards for any base, sending tasks on, and reviewing what's overdue.</span></span>{% include arrow-icon.html %}</a></li>
  <li><a class="arrow-card" href="{{ '/docs.html#tips-and-tricks' | relative_url }}"><span class="arrow-card__text"><span class="arrow-card__title">Tips &amp; Tricks</span><span class="arrow-card__desc">Plan a week, find undated tasks, and the commands worth a hotkey.</span></span>{% include arrow-icon.html %}</a></li>
  <li><a class="arrow-card" href="{{ '/docs.html#settings' | relative_url }}"><span class="arrow-card__text"><span class="arrow-card__title">Settings</span><span class="arrow-card__desc">Folder, period types, markers, tags and Style Settings.</span></span>{% include arrow-icon.html %}</a></li>
  <li><a class="arrow-card" href="{{ '/docs.html#all-features' | relative_url }}"><span class="arrow-card__text"><span class="arrow-card__title">All features</span><span class="arrow-card__desc">Every feature, including the little ones.</span></span>{% include arrow-icon.html %}</a></li>
  <li><a class="arrow-card" href="{{ '/docs.html#more' | relative_url }}"><span class="arrow-card__text"><span class="arrow-card__title">Questions &amp; Support</span><span class="arrow-card__desc">Frequent questions, what's coming next, and how to get help.</span></span>{% include arrow-icon.html %}</a></li>
  <li><a class="arrow-card" href="{{ site.github_url }}" target="_blank" rel="noopener noreferrer"><span class="arrow-card__text"><span class="arrow-card__title">GitHub</span><span class="arrow-card__desc">Source, releases and issues.</span></span>{% include arrow-icon.html %}</a></li>
</ul>
