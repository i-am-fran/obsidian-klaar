// Builds test vaults under test-vaults/, one per journal folder and note format setup, with the current build of
// Klaar installed. Run `npm run test-vaults`; it rebuilds the plugin and recreates every vault from scratch, so
// changes made inside a test vault are lost on the next run. Dates are relative to today.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import moment from 'moment';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'test-vaults');
const today = moment().startOf('day');
const day = (offset) => today.clone().add(offset, 'days');
const key = {
	day: (m) => m.format('YYYY-MM-DD'),
	week: (m) => m.format('GGGG-[W]WW'),
	month: (m) => m.format('YYYY-MM'),
	year: (m) => m.format('YYYY'),
};
const monday = (m) => m.clone().startOf('isoWeek');

for (const file of ['main.js', 'manifest.json', 'styles.css']) {
	if (!existsSync(join(root, file))) throw new Error(`${file} is missing: run npm run build first`);
}

/** Core plugins on in every vault; Daily notes only where a vault asks for it. */
function corePlugins(dailyNotes) {
	return {
		'file-explorer': true,
		'global-search': true,
		switcher: true,
		'page-preview': true,
		bases: true,
		templates: true,
		'daily-notes': dailyNotes,
	};
}

/** Writes a vault: its files (path → text), Klaar's settings when given, and the plugins it uses. */
function vault(name, { files, klaar, dailyNotes, periodicNotes }) {
	const dir = join(out, name);
	rmSync(dir, { recursive: true, force: true });
	const write = (path, text) => {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), text);
	};
	const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

	for (const [path, text] of Object.entries(files)) write(path, text);
	write('.obsidian/core-plugins.json', json(corePlugins(dailyNotes !== undefined)));
	if (dailyNotes) write('.obsidian/daily-notes.json', json(dailyNotes));
	write('.obsidian/community-plugins.json', json(periodicNotes ? ['klaar', 'periodic-notes'] : ['klaar']));

	const klaarDir = join(dir, '.obsidian/plugins/klaar');
	mkdirSync(klaarDir, { recursive: true });
	for (const file of ['main.js', 'manifest.json', 'styles.css']) cpSync(join(root, file), join(klaarDir, file));
	if (klaar) write('.obsidian/plugins/klaar/data.json', json(klaar));

	if (periodicNotes) {
		// Not the real Periodic Notes: a stub that only loads its settings, which is all Klaar reads.
		write(
			'.obsidian/plugins/periodic-notes/manifest.json',
			json({
				id: 'periodic-notes',
				name: 'Periodic Notes (Klaar test stub)',
				version: '0.0.0',
				minAppVersion: '1.0.0',
				description: 'Holds Periodic Notes settings so Klaar can copy them. Not the real plugin.',
				author: 'Klaar tests',
			}),
		);
		write(
			'.obsidian/plugins/periodic-notes/main.js',
			"const { Plugin } = require('obsidian');\nmodule.exports = class extends Plugin {\n\tasync onload() {\n\t\tthis.settings = Object.assign({}, await this.loadData());\n\t}\n};\n",
		);
		write('.obsidian/plugins/periodic-notes/data.json', json(periodicNotes));
	}
	console.log(`test-vaults/${name}`);
}

/** A journal note with a task or two. */
const note = (title, ...tasks) => `# ${title}\n\n${tasks.map((t) => `- [ ] ${t}`).join('\n')}\n`;

/** A project note with tasks scheduled around today, so every section has something in it. */
const project = () =>
	[
		'# Project',
		'',
		`- [ ] Due today >[[${key.day(today)}]]`,
		`- [ ] Due tomorrow >[[${key.day(day(1))}]]`,
		`- [ ] Overdue from three days ago >[[${key.day(day(-3))}]]`,
		`- [ ] Due this week >[[${key.week(today)}]]`,
		`- [ ] Due this month >[[${key.month(today)}]]`,
		`- [ ] Due this year >[[${key.year(today)}]] #p1`,
		'',
	].join('\n');

const guide = (title, steps) => `# ${title}\n\n${steps.map((s) => `- [ ] ${s}`).join('\n')}\n`;

// 1. Klaar's defaults: flat notes in Daily/. Nothing should look different from before note formats.
vault('1 Flat default', {
	dailyNotes: false,
	files: {
		'Testing.md': guide('Flat default', [
			"Settings → Klaar → Journal notes → Daily → Format is empty, and the line under it reads Today's: Daily/" + key.day(today) + '.md',
			'There is no "Use … settings" row (Daily notes is off).',
			"Today's note shows Overdue, Scheduled for today and this week's tasks.",
			'Click tomorrow in the calendar: Klaar offers to create Daily/' + key.day(day(1)) + '.md.',
		]),
		'Projects/Project.md': project(),
		[`Daily/${key.day(today)}.md`]: note(key.day(today), 'Written in today’s note'),
		[`Daily/${key.day(day(-1))}.md`]: note(key.day(day(-1)), 'Left over from yesterday'),
		[`Daily/${key.week(today)}.md`]: note(key.week(today)),
	},
});

// 2. The reader's setup: Daily notes in _Today/YYYY/MM/, week notes in the month of their Monday. Klaar is untouched.
const nested = (m, k) => `_Today/${m.format('YYYY/MM')}/${k}.md`;
vault('2 Daily notes in year and month folders', {
	dailyNotes: { folder: '_Today', format: 'YYYY/MM/YYYY-MM-DD', template: 'Templates/Daily' },
	files: {
		'Testing.md': guide('Daily notes in year and month folders', [
			'Before anything else: no journal sections show in today’s note, because Klaar still looks in Daily/.',
			'Settings → Klaar → Journal notes shows "Use Daily notes settings". Copy, then Cancel: nothing changes.',
			'Copy again and confirm: Folder becomes _Today, Daily → Format YYYY/MM/YYYY-MM-DD, Daily → Template Templates/Daily.md.',
			"Daily → Format reads Today's: " + nested(today, key.day(today)),
			'Daily, Weekly, Monthly, Quarterly and Yearly → Format each show a "How formats work" link; it opens the docs at "Write a note format".',
			'Weekly → Format: type YYYY/MM/GGGG-[W]WW. It shows ' +
				nested(monday(today), key.week(today)) +
				', and under it where week 1 of a year that starts in December goes (in the December folder of the year before).',
			'Weekly → Format: type YYYY/GGGG-[W]WW. A line says to use GGGG for the week’s year (YYYY puts week 1 in the year before), and a Fix button appears. Fix changes the field to GGGG/GGGG-[W]WW, and the line and button go away.',
			'Weekly → Format: type gggg-[W]ww. With US English the line under it explains, with an example week, that this format numbers some weeks differently from ISO weeks; there is no warning dot.',
			'Today’s note now shows its sections, and the calendar has dots on the days with notes.',
			'Click a day next month in the calendar: Klaar creates it in its own year and month folders, from the template.',
		]),
		'Projects/Project.md': project(),
		'Templates/Daily.md': '# {{date:dddd D MMMM}}\n\n## Notes\n',
		[nested(today, key.day(today))]: note(key.day(today), 'Written in today’s note'),
		[nested(day(-1), key.day(day(-1)))]: note(key.day(day(-1)), 'Left over from yesterday'),
		[nested(day(-35), key.day(day(-35)))]: note(key.day(day(-35)), 'From last month'),
		[nested(monday(today), key.week(today))]: note(key.week(today), 'This week'),
	},
});

// 3. Periodic Notes with a folder per kind, its locale-week default for weeks, and quarters off.
vault('3 Periodic Notes, a folder per kind', {
	dailyNotes: { folder: 'Old daily', format: '' },
	periodicNotes: {
		daily: { enabled: true, folder: 'Journal/Daily', format: 'YYYY/YYYY-MM-DD', template: 'Templates/Daily.md' },
		weekly: { enabled: true, folder: 'Journal/Weekly', format: '', template: '' },
		monthly: { enabled: true, folder: 'Journal/Monthly', format: 'YYYY-MM', template: '' },
		quarterly: { enabled: false, folder: 'Journal', format: '', template: '' },
		yearly: { enabled: true, folder: 'Journal', format: 'YYYY', template: '' },
	},
	files: {
		'Testing.md': guide('Periodic Notes, a folder per kind', [
			'Settings → Klaar → Journal notes shows "Use Periodic Notes settings" (not Daily notes, even though it is on too).',
			'Copy: the prompt says the folder becomes Journal, with daily [Daily]/YYYY/YYYY-MM-DD, weekly [Weekly]/gggg-[W]ww, monthly [Monthly]/YYYY-MM, yearly YYYY.',
			'With US English, copying asks "Name week notes like Periodic Notes?": Journal/Weekly has a week note and the project has a task linked to a week. With a language whose weeks start on Monday (like English (UK)) it doesn’t ask, which is right: the weeks match.',
			'Weekly → Format: change to [Weekly]/GGGG-[W]WW: no warning in any language.',
			'Quarterly keeps its own format (Periodic Notes had it off).',
			'Today’s, this week’s, this month’s and this year’s notes all show their sections.',
		]),
		'Projects/Project.md': project(),
		'Templates/Daily.md': '# {{title}}\n\n## Log\n',
		[`Journal/Daily/${today.format('YYYY')}/${key.day(today)}.md`]: note(key.day(today), 'Written in today’s note'),
		[`Journal/Weekly/${key.week(today)}.md`]: note(key.week(today), 'This week'),
		[`Journal/Monthly/${key.month(today)}.md`]: note(key.month(today), 'This month'),
		[`Journal/${key.year(today)}.md`]: note(key.year(today)),
	},
});

// 4. Klaar already set to nested formats, with notes made before the change still flat, and a namesake elsewhere.
vault('4 Formats changed, old notes left flat', {
	dailyNotes: false,
	klaar: {
		periodFolder: 'Journal',
		noteFormats: { day: 'YYYY/MM/YYYY-MM-DD', week: '[Weeks]/GGGG/GGGG-[W]WW', month: 'YYYY/YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' },
		templates: { day: '', week: 'Templates/Week.md', month: '', quarter: '', year: '' },
	},
	files: {
		'Testing.md': guide('Formats changed, old notes left flat', [
			`Yesterday’s note is still flat at Journal/${key.day(day(-1))}.md: it opens from the calendar, has its dot, and shows its sections.`,
			`Today’s note is at Journal/${today.format('YYYY/MM')}/${key.day(today)}.md and opens from the calendar.`,
			`Archive/ holds notes named like today and yesterday, outside Journal. Klaar still opens the Journal ones, never creates a second copy, and may show a notice that it uses the Journal note.`,
			'Click next week’s number in the calendar: Klaar creates Journal/Weeks/<year>/<week>.md from the week template, dated its Monday.',
			'Send the "Move me" task to tomorrow from its ⋯ menu: it lands in tomorrow’s note in its year and month folder.',
			'Settings → Klaar → Journal notes → Daily → Format: clear it. New days go flat again; existing notes stay where they are.',
		]),
		'Projects/Project.md': project(),
		'Templates/Week.md': '# Week of {{date:D MMMM}}\n\n## Plan\n',
		'Archive/README.md': 'Not a journal note folder.\n',
		[`Archive/${key.day(today)}.md`]: '# Not a journal note\n\nSame name as today, outside the journal folder.\n',
		[`Archive/${key.day(day(-1))}.md`]: '# Not a journal note\n\nSame name as yesterday, outside the journal folder.\n',
		[`Journal/${key.day(day(-1))}.md`]: note(key.day(day(-1)), 'Move me', 'Made before the format changed'),
		[`Journal/${today.format('YYYY/MM')}/${key.day(today)}.md`]: note(key.day(today), 'Written in today’s note'),
		[`Journal/${key.week(today)}.md`]: note(key.week(today), 'A flat week note from before'),
	},
});

// 5. Daily notes named day-first, which Klaar can't use: the copy keeps Klaar's names and says so.
vault('5 Day-first file names', {
	dailyNotes: { folder: 'Diary', format: 'DD.MM.YYYY' },
	files: {
		'Testing.md': guide('Day-first file names', [
			'Settings → Klaar → Journal notes → Use Daily notes settings → Copy: the folder becomes Diary.',
			'A notice says Klaar names notes its own way: the file name must look like ' +
				today.format('YYYY') +
				'-01-01, not 01.01.' +
				today.format('YYYY') +
				'.',
			'Daily → Format shows the same warning, and Daily has a warning dot.',
			`The existing Diary/${today.format('DD.MM.YYYY')}.md is not a journal note for Klaar: it shows no sections.`,
			`Clicking today in the calendar offers to create Diary/${key.day(today)}.md (Klaar’s own name), not the day-first one.`,
		]),
		'Projects/Project.md': project(),
		[`Diary/${today.format('DD.MM.YYYY')}.md`]: note(today.format('DD.MM.YYYY'), 'Written in a day-first note'),
	},
});

// 6. Periodic Notes made the week notes with its default gggg-[W]ww, which in US English numbers some weeks
// differently from ISO weeks. Notes and links use Periodic Notes' names, so they only line up with the setting on.
const periodicWeek = (m) => m.format('gggg-[W]ww');
let drift = monday(today);
for (let i = 0; i < 106 && periodicWeek(drift) === key.week(drift); i++) drift = drift.clone().add(7, 'days');
const after = drift.clone().add(7, 'days');
const weekOf = (m) => m.format('D MMMM YYYY');
vault('6 Periodic Notes week names', {
	dailyNotes: false,
	periodicNotes: {
		daily: { enabled: true, folder: 'Journal/Daily', format: 'YYYY-MM-DD', template: '' },
		weekly: { enabled: true, folder: 'Journal/Weekly', format: '', template: '' },
		monthly: { enabled: false, folder: 'Journal', format: '', template: '' },
		quarterly: { enabled: false, folder: 'Journal', format: '', template: '' },
		yearly: { enabled: false, folder: 'Journal', format: '', template: '' },
	},
	files: {
		'Testing.md': guide('Periodic Notes week names', [
			'Obsidian → Settings → General → Language is English (US English, weeks start on Sunday). The steps below rely on it.',
			`Periodic Notes named the week of ${weekOf(drift)} ${periodicWeek(drift)} (ISO calls it ${key.week(drift)}), and the week of ${weekOf(after)} ${periodicWeek(after)} (ISO: ${key.week(after)}).`,
			'Before copying anything: Klaar looks in Daily/, so none of this shows yet.',
			'Settings → Klaar → Journal notes → Use Periodic Notes settings → Copy. Klaar asks "Name week notes like Periodic Notes?", with an example week and "2 week notes and 2 tasks linked to ISO weeks". Pick "ISO weeks" first: the notice says week notes keep ISO names.',
			'Weekly page: "Name week notes by this format" is off, and the line under Format explains the difference, saying Klaar uses ISO weeks.',
			`With it off, the "Week of ${weekOf(drift)}" task in Projects/Project.md has a chip for the wrong week, and clicking week ${drift.isoWeek()} in the calendar offers to create ${key.week(drift)}.md next to Periodic Notes' note.`,
			'Turn "Name week notes by this format" on. Klaar asks about 2 week links in tasks: pick "Keep links", as they were typed to match Periodic Notes\' names. The Format line now says week notes are named by this format.',
			`Now week ${drift.isoWeek()} in the calendar opens Journal/Weekly/${periodicWeek(drift)}.md without asking, and the calendar shows its dot.`,
			`Open Journal/Weekly/${periodicWeek(drift)}.md: its own task is there, and "Week of ${weekOf(drift)}" from the project shows in its Scheduled section.`,
			`In the project, the chips for both week tasks read the weeks of ${weekOf(drift)} and ${weekOf(after)}.`,
			`On "Schedule me", type >${key.week(after)} (the ISO week) and pick it: the link reads >[[${periodicWeek(after)}]], Periodic Notes' name for that week.`,
			'Run Sort tasks in the project: the week tasks sort by their real weeks.',
			'Weekly → Format: type YYYY-[W]WW. It warns that two weeks would get the same file name and says to use GGGG, with a Fix button; Weekly gets a warning dot. Klaar goes back to ISO names until the format is fixed. Click Fix, then clear the field.',
			'Use Periodic Notes settings → Copy again: with the setting already on there is no question, and it stays on.',
			`Turn the setting off. Klaar asks about the week links: pick "Change links". The links in the project become ISO names (>[[${key.week(drift)}]] and >[[${key.week(after)}]]), a notice says how many changed, and the chips still show the weeks of ${weekOf(drift)} and ${weekOf(after)}.`,
			'Turn it on again and pick "Change links": the links go back to Periodic Notes\' names. Close the settings: no further notice.',
			'Turn the setting off (Keep links), delete both week tasks from Projects/Project.md, then Copy again: Klaar still asks, because there are week notes it can\'t tell apart from its own. Pick "Like Periodic Notes": there are no week links, so nothing more is asked.',
		]),
		'Projects/Project.md': [
			'# Project',
			'',
			`- [ ] Week of ${weekOf(drift)} >[[${periodicWeek(drift)}]]`,
			`- [ ] Week of ${weekOf(after)} >[[${periodicWeek(after)}]]`,
			'- [ ] Schedule me',
			'',
		].join('\n'),
		[`Journal/Daily/${key.day(today)}.md`]: note(key.day(today), 'Written in today’s note'),
		[`Journal/Weekly/${periodicWeek(drift)}.md`]: note(periodicWeek(drift), `Made by Periodic Notes for the week of ${weekOf(drift)}`),
		[`Journal/Weekly/${periodicWeek(after)}.md`]: note(periodicWeek(after), `Made by Periodic Notes for the week of ${weekOf(after)}`),
	},
});

console.log('\nOpen a folder with Obsidian → Open folder as vault, then trust the author to turn on its plugins.');
