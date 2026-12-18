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
				', and no second line for the turn of the year.',
			'Weekly → Format: type YYYY/GGGG-[W]WW. A line says to use GGGG for the week’s year (YYYY puts week 1 in the year before); there is no Fix button.',
			'Weekly → Format: type gggg-[W]ww. It warns that the file name can only use GGGG and WW, and Weekly gets a warning dot. Type [W]WW-GGGG: the warning goes. Clear the field.',
			'Monthly → Format: type MM-YYYY, then Weekly → Format WW-GGGG: Monthly warns that names like 03-2026 would also fit the weekly format. Clear both fields.',
			'Weekly has three rows: Weekly notes, Template, Format. There is no "Name week notes by this format".',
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
			'Copying asks nothing more. The notice says some formats need a change: Weekly, whose file name can only use GGGG and WW. Weekly has a warning dot.',
			'Weekly → Format: change to [Weekly]/GGGG-[W]WW: the warning and the dot go.',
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

// 5. Daily notes named day-first: Klaar copies the format and names new daily notes and links the same way.
const dotted = (m) => m.format('DD.MM.YYYY');
vault('5 Day-first file names', {
	dailyNotes: { folder: 'Diary', format: 'DD.MM.YYYY' },
	files: {
		'Testing.md': guide('Day-first file names', [
			'Settings → Klaar → Journal notes → Use Daily notes settings → Copy: the folder becomes Diary, Daily → Format DD.MM.YYYY, and the notice has no warning.',
			`Daily → Format reads Today's: Diary/${dotted(today)}.md, with no warning dot.`,
			`Diary/${dotted(today)}.md is today’s note: it shows its sections, and the calendar has a dot on today.`,
			`Click tomorrow in the calendar: Klaar offers to create Diary/${dotted(day(1))}.md.`,
			`In Projects/Project.md, type >tom on "Schedule me" and pick Tomorrow: the line ends >[[${dotted(day(1))}]], shown as a "Tomorrow" chip.`,
			'The project’s ISO links (>[[' +
				key.day(today) +
				']] and the rest) still show as chips and still land in today’s sections and Overdue.',
			`Send "Due tomorrow" to the day after from its ⋯ menu: its ISO link becomes >[[${dotted(day(2))}]].`,
			'Daily → Format: type DD.MM. It warns that the file name needs YYYY, MM and DD, once each; Daily gets a warning dot.',
			'Daily → Format: type dddd DD.MM.YYYY. It warns that the file name can only use YYYY, MM and DD, and to put other text in [brackets].',
			`Daily → Format: type [Day ]DD.MM.YYYY. No warning; Today's: Diary/Day ${dotted(today)}.md. Set it back to DD.MM.YYYY.`,
		]),
		'Projects/Project.md': project() + '- [ ] Schedule me\n',
		[`Diary/${dotted(today)}.md`]: note(dotted(today), 'Written in today’s note'),
	},
});

// 6. Klaar switched to day-first and week-first names in folders, with older notes and links still named the ISO way.
const dashed = (m) => m.format('DD-MM-YYYY');
const weekFirst = (m) => m.format('[W]WW-GGGG');
vault('6 Names changed, old notes and links left', {
	dailyNotes: false,
	klaar: {
		periodFolder: 'Journal',
		noteFormats: { day: 'YYYY/MM/DD-MM-YYYY', week: 'GGGG/[W]WW-GGGG', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' },
	},
	files: {
		'Testing.md': guide('Names changed, old notes and links left', [
			`Yesterday’s note is still Journal/${key.day(day(-1))}.md: it has its calendar dot, opens from the calendar without a prompt, and shows its sections.`,
			`Click today in the calendar: Klaar offers to create Journal/${today.format('YYYY/MM')}/${dashed(today)}.md. Create it: it shows Overdue and today’s tasks from the project.`,
			'In the project, the old ISO links and the new day-first link all show as chips for the right days.',
			`Review overdue tasks → Tomorrow on "Overdue from three days ago": its link becomes >[[${dashed(day(1))}]].`,
			`This week’s note is still Journal/${key.week(today)}.md: its week number has a dot, and it opens without a prompt.`,
			`Click next week’s number in the calendar: Klaar offers to create Journal/${today.clone().add(1, 'week').format('GGGG')}/${weekFirst(today.clone().add(1, 'week'))}.md.`,
			`Type >next on a task line and pick next week: the link is >[[${weekFirst(today.clone().add(1, 'week'))}]], and it shows as a chip for that week.`,
			"Settings → Klaar → Journal notes → Weekly → Format: it says the file name needs GGGG and WW, and shows Today's: Journal/" +
				today.format('GGGG') +
				'/' +
				weekFirst(today) +
				'.md.',
		]),
		'Projects/Project.md': project() + `- [ ] Named the new way >[[${dashed(day(2))}]]\n`,
		[`Journal/${key.day(day(-1))}.md`]: note(key.day(day(-1)), 'Made before the format changed'),
		[`Journal/${key.week(today)}.md`]: note(key.week(today), 'This week'),
	},
});

console.log('\nOpen a folder with Obsidian → Open folder as vault, then trust the author to turn on its plugins.');
