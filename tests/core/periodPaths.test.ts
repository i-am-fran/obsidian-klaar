import { moment } from 'obsidian';
import { describe, expect, it, vi } from 'vitest';
import {
	DEFAULT_NOTE_FORMATS,
	cleanFolder,
	formatProblem,
	importNoteSettings,
	periodKeyForPath,
	periodNames,
	periodNotePath,
	weekYearToken,
	yearTurnKey,
	type NoteFormats,
} from '../../src/core/periodPaths';

// Obsidian's moment only exists inside the app; the tests use the same version from npm.
vi.mock('obsidian', async () => ({ moment: (await import('moment')).default }));

/** The same moment Obsidian bundles, in its default `en` locale. */
const format = (date: string | Date, fmt: string) => moment(date).format(fmt);
/** First digits (zeros) of the scripts moment writes in some languages: Arabic, Persian, Devanagari, Bengali, Burmese... */
const LOCAL_ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xbe6, 0xce6, 0xf20, 0x1040, 0x17e0];
/** Moment as it formats in a language that writes digits from `zero`, like Arabic (`٢٠٢٦`). */
const localDigits =
	(zero: number) =>
	(date: string | Date, fmt: string): string =>
		format(date, fmt).replace(/[0-9]/g, (d) => String.fromCodePoint(zero + Number(d)));
const flat: NoteFormats = { ...DEFAULT_NOTE_FORMATS };
const nested: NoteFormats = { ...DEFAULT_NOTE_FORMATS, day: 'YYYY/MM/YYYY-MM-DD', week: 'GGGG/MM/GGGG-[W]WW', year: '[Years]/YYYY' };

describe('cleanFolder', () => {
	it('trims spaces and slashes', () => {
		expect(cleanFolder('Periodic')).toBe('Periodic');
		expect(cleanFolder('/Periodic/')).toBe('Periodic');
		expect(cleanFolder('//Notes/Periodic//')).toBe('Notes/Periodic');
		expect(cleanFolder('  Periodic/ ')).toBe('Periodic');
		expect(cleanFolder('/')).toBe('');
		expect(cleanFolder('')).toBe('');
	});
});

describe('periodNotePath', () => {
	it('writes folders with 0-9 in languages with their own digits', () => {
		for (const zero of LOCAL_ZEROS) {
			expect(periodNotePath('', '2026-12-11', nested, localDigits(zero))).toBe('2026/12/2026-12-11.md');
		}
	});
	it('joins folder and key with the default formats', () => {
		expect(periodNotePath('Periodic', '2026-W43', flat, format)).toBe('Periodic/2026-W43.md');
		expect(periodNotePath('Periodic', '2026-Q4', flat, format)).toBe('Periodic/2026-Q4.md');
	});
	it('ignores trailing slashes and supports the vault root', () => {
		expect(periodNotePath('Periodic/', '2026-10', flat, format)).toBe('Periodic/2026-10.md');
		expect(periodNotePath('', '2026', flat, format)).toBe('2026.md');
		expect(periodNotePath('/Periodic', '2026', flat, format)).toBe('Periodic/2026.md');
	});
	it('puts the note in the folders its format names', () => {
		expect(periodNotePath('_Today', '2026-12-11', nested, format)).toBe('_Today/2026/12/2026-12-11.md');
		expect(periodNotePath('', '2026-12-11', nested, format)).toBe('2026/12/2026-12-11.md');
		expect(periodNotePath('_Today', '2026', nested, format)).toBe('_Today/Years/2026.md');
	});
	it('formats a week by its Monday', () => {
		expect(periodNotePath('_Today', '2026-W50', nested, format)).toBe('_Today/2026/12/2026-W50.md');
		// Week 1 of 2026 starts on Monday 29 December 2025.
		expect(periodNotePath('_Today', '2026-W01', { ...flat, week: 'YYYY/MM/GGGG-[W]WW' }, format)).toBe('_Today/2025/12/2026-W01.md');
	});
	it('names the file by its key even when the format names it otherwise', () => {
		expect(periodNotePath('J', '2026-12-11', { ...flat, day: 'YYYY/DD.MM.YYYY' }, format)).toBe('J/2026/2026-12-11.md');
	});
	it('uses the default format when one is blank', () => {
		expect(periodNotePath('J', '2026-12-11', { ...flat, day: '  ' }, format)).toBe('J/2026-12-11.md');
	});
	it('drops empty folder parts', () => {
		expect(periodNotePath('J', '2026-12-11', { ...flat, day: '/YYYY//YYYY-MM-DD' }, format)).toBe('J/2026/2026-12-11.md');
	});
});

describe('periodNames', () => {
	const dmy = { ...flat, day: 'YYYY/MM/DD-MM-YYYY' };
	const names = periodNames(dmy);
	it('names a day by the file name part of its format', () => {
		expect(names.nameOf('2026-12-18')).toBe('18-12-2026');
		expect(periodNames({ ...flat, day: '[Day ]DD.MM.YYYY' }).nameOf('2026-12-18')).toBe('Day 18.12.2026');
		expect(periodNames({ ...flat, day: 'YYYYMMDD' }).nameOf('2026-01-02')).toBe('20260102');
		expect(periodNotePath('J', '2026-12-18', dmy, format, names)).toBe('J/2026/12/18-12-2026.md');
	});
	it('writes 0-9 in languages with their own digits', () => {
		for (const zero of LOCAL_ZEROS) {
			expect(periodNotePath('', '2026-12-18', dmy, localDigits(zero), periodNames(dmy))).toBe('2026/12/18-12-2026.md');
		}
	});
	it('reads a day name back to its key', () => {
		expect(names.keyOf('18-12-2026')).toBe('2026-12-18');
		expect(periodNames({ ...flat, day: '[Day ]DD.MM.YYYY' }).keyOf('Day 18.12.2026')).toBe('2026-12-18');
		expect(periodNames({ ...flat, day: 'MM-DD-YYYY' }).keyOf('12-18-2026')).toBe('2026-12-18');
		expect(names.keyOf('31-02-2026')).toBeNull();
		expect(names.keyOf('Meeting notes')).toBeNull();
		expect(periodNames({ ...flat, day: '[Day ]DD.MM.YYYY' }).keyOf('day 18.12.2026')).toBe('2026-12-18');
		expect(periodKeyForPath('J/2026/12/18-12-2026.md', 'J', names)).toBe('2026-12-18');
	});
	it('still reads ISO keys, so notes and links from before the format changed count', () => {
		expect(names.keyOf('2026-12-18')).toBe('2026-12-18');
		expect(periodKeyForPath('J/2026-12-18.md', 'J', names)).toBe('2026-12-18');
	});
	it('names weeks, months, quarters and years by their key with the default formats', () => {
		for (const key of ['2027-W01', '2026-12', '2026-Q4', '2026']) {
			expect(names.nameOf(key)).toBe(key);
			expect(names.keyOf(key)).toBe(key);
		}
	});
	const custom = periodNames({
		day: 'DD-MM-YYYY',
		week: 'GGGG/[W]WW-GGGG',
		month: 'YYYY/MM-YYYY',
		quarter: '[Q]Q-YYYY',
		year: '[Year ]YYYY',
	});
	it('names weeks, months, quarters and years by their formats', () => {
		expect(custom.nameOf('2026-W51')).toBe('W51-2026');
		expect(custom.nameOf('2026-12')).toBe('12-2026');
		expect(custom.nameOf('2026-Q4')).toBe('Q4-2026');
		expect(custom.nameOf('2026')).toBe('Year 2026');
		expect(custom.nameOf('2026-12-18')).toBe('18-12-2026');
	});
	it('reads every kind of name back to its key, and ISO keys still', () => {
		expect(custom.keyOf('W51-2026')).toBe('2026-W51');
		expect(custom.keyOf('w51-2026')).toBe('2026-W51');
		expect(custom.keyOf('12-2026')).toBe('2026-12');
		expect(custom.keyOf('Q4-2026')).toBe('2026-Q4');
		expect(custom.keyOf('Year 2026')).toBe('2026');
		expect(custom.keyOf('18-12-2026')).toBe('2026-12-18');
		expect(custom.keyOf('W54-2026')).toBeNull();
		expect(custom.keyOf('13-2026')).toBeNull();
		for (const key of ['2026-W51', '2026-12', '2026-Q4', '2026', '2026-12-18']) expect(custom.keyOf(key)).toBe(key);
		expect(periodKeyForPath('J/2026/W51-2026.md', 'J', custom)).toBe('2026-W51');
		expect(
			periodNotePath(
				'J',
				'2026-W01',
				{ ...flat, week: 'YYYY/MM/[W]WW-GGGG' },
				format,
				periodNames({ ...flat, week: 'YYYY/MM/[W]WW-GGGG' }),
			),
		).toBe('J/2025/12/W01-2026.md');
	});
	it('keeps the names of the first of two formats that read the same, and the key for the second', () => {
		const clash = periodNames({ ...flat, week: 'WW-GGGG', month: 'MM-YYYY' });
		expect(clash.nameOf('2026-W12')).toBe('12-2026');
		expect(clash.nameOf('2026-12')).toBe('2026-12');
		expect(clash.keyOf('12-2026')).toBe('2026-W12');
	});
	it('names days by their key with the default format', () => {
		const iso = periodNames(flat);
		expect(iso.nameOf('2026-12-18')).toBe('2026-12-18');
		expect(iso.keyOf('2026-12-18')).toBe('2026-12-18');
	});
});

describe('yearTurnKey', () => {
	it('picks the first period of next year', () => {
		expect(yearTurnKey('day', '2026-12-13')).toBe('2027-01-01');
		expect(yearTurnKey('month', '2026-12-13')).toBe('2027-01');
		expect(yearTurnKey('quarter', '2026-12-13')).toBe('2027-Q1');
		expect(yearTurnKey('year', '2026-12-13')).toBe('2027');
	});
	it('picks the nearest week 1 that starts in December, where year tokens disagree', () => {
		// Week 1 of 2026 starts on Monday 29 December 2025; 2027, 2028 and 2029 start in January.
		expect(yearTurnKey('week', '2026-12-13')).toBe('2026-W01');
		expect(yearTurnKey('week', '2027-06-01')).toBe('2026-W01');
		expect(yearTurnKey('week', '2029-03-01')).toBe('2030-W01');
	});
});

describe('weekYearToken', () => {
	it('suggests the week year for a week format with a calendar year, ignoring text in brackets', () => {
		expect(weekYearToken('YYYY/GGGG-[W]WW')).toBe('GGGG');
		expect(weekYearToken('[Logs]/YYYY-[W]WW')).toBe('GGGG');
		expect(weekYearToken('GGGG-[W]WW')).toBeNull();
		expect(weekYearToken('YYYY/[Q]Q/GGGG-[W]WW')).toBeNull();
	});
});

describe('periodKeyForPath', () => {
	it('returns the key for a note directly in the folder', () => {
		expect(periodKeyForPath('Periodic/2026-10-19.md', 'Periodic')).toBe('2026-10-19');
		expect(periodKeyForPath('Periodic/2026-Q4.md', 'Periodic/')).toBe('2026-Q4');
		expect(periodKeyForPath('2026.md', '')).toBe('2026');
		expect(periodKeyForPath('Periodic/2026.md', '/Periodic')).toBe('2026');
	});
	it('returns the key for a note in a subfolder', () => {
		expect(periodKeyForPath('_Today/2026/12/2026-12-11.md', '_Today')).toBe('2026-12-11');
		expect(periodKeyForPath('_Today/2026/12/2026-W50.md', '_Today')).toBe('2026-W50');
		expect(periodKeyForPath('2026/12/2026-12-11.md', '')).toBe('2026-12-11');
	});
	it('rejects other folders, extensions and non-keys', () => {
		expect(periodKeyForPath('Other/2026-10-19.md', 'Periodic')).toBeNull();
		expect(periodKeyForPath('PeriodicOld/2026-10-19.md', 'Periodic')).toBeNull();
		expect(periodKeyForPath('Periodic/2026-10-19.txt', 'Periodic')).toBeNull();
		expect(periodKeyForPath('Periodic/notes.md', 'Periodic')).toBeNull();
		expect(periodKeyForPath('Periodic/2026-13.md', 'Periodic')).toBeNull();
		expect(periodKeyForPath('Periodic/2026/notes.md', 'Periodic')).toBeNull();
	});
});

describe('formatProblem', () => {
	it('accepts the defaults and formats with folders', () => {
		for (const kind of ['day', 'week', 'month', 'quarter', 'year'] as const) {
			expect(formatProblem(kind, DEFAULT_NOTE_FORMATS[kind])).toBeNull();
			expect(formatProblem(kind, nested[kind])).toBeNull();
		}
	});
	it('accepts a blank format (the default)', () => {
		expect(formatProblem('day', '')).toBeNull();
	});
	it('takes only the letters each kind needs in its file name', () => {
		expect(formatProblem('month', 'YYYY/MMMM')).toBe('The file name can only use YYYY and MM. Put other text in [brackets].');
		expect(formatProblem('week', 'YYYY-[W]WW')).toBe('The file name can only use GGGG and WW. Put other text in [brackets].');
		// Periodic Notes' gggg counts weeks from Sunday in English, so it isn't an ISO week.
		expect(formatProblem('week', 'gggg-[W]ww')).toBe('The file name can only use GGGG and WW. Put other text in [brackets].');
		expect(formatProblem('quarter', 'YYYY-[Q]Q-Q')).toBe('The file name needs YYYY and Q, once each.');
		expect(formatProblem('year', '[Year] YY')).toBe('The file name can only use YYYY. Put other text in [brackets].');
		expect(formatProblem('year', '[Year]')).toBe('The file name needs YYYY.');
	});
	it('accepts week, month, quarter and year names in any order', () => {
		for (const [kind, fmt] of [
			['week', '[W]WW-GGGG'],
			['week', 'GGGG/[Week ]WW, GGGG'],
			['month', 'MM-YYYY'],
			['month', 'YYYY/MM.YYYY'],
			['quarter', '[Q]Q YYYY'],
			['year', '[Year ]YYYY'],
		] as const) {
			expect(formatProblem(kind, fmt)).toBeNull();
		}
	});
	it('refuses a name that would read as another ISO period', () => {
		expect(formatProblem('week', 'GGGG-WW')).toBe(
			'Names like 2026-03 would read as another period. Change the order or add text in [brackets].',
		);
		expect(formatProblem('quarter', 'YYYY-[0]Q')).toBe(
			'Names like 2026-03 would read as another period. Change the order or add text in [brackets].',
		);
	});
	it('refuses a format whose names an earlier kind would read as its own', () => {
		const formats = { ...flat, week: 'WW-GGGG', month: 'MM-YYYY' };
		expect(formatProblem('week', 'WW-GGGG', formats)).toBeNull();
		expect(formatProblem('month', 'MM-YYYY', formats)).toBe(
			'Names like 03-2026 would also fit the weekly format. Add text in [brackets] to tell them apart.',
		);
		expect(formatProblem('month', 'MM-YYYY', { ...formats, week: 'GGGG-[W]WW' })).toBeNull();
	});
	it('accepts a day name with YYYY, MM and DD in any order', () => {
		for (const fmt of ['DD-MM-YYYY', 'YYYY/MM/DD.MM.YYYY', '[Day ]YYYYMMDD', 'MM-DD-YYYY', 'DD_MM_YYYY', '[Journal] YYYY-MM-DD']) {
			expect(formatProblem('day', fmt)).toBeNull();
		}
	});
	it('needs YYYY, MM and DD once each in a day name', () => {
		const once = 'The file name needs YYYY, MM and DD, once each.';
		expect(formatProblem('day', 'YYYY/DD-MM')).toBe(once);
		expect(formatProblem('day', 'DD-MM-YYYY-DD')).toBe(once);
	});
	it('takes no other letters in a day name, as they would change with the language', () => {
		const letters = 'The file name can only use YYYY, MM and DD. Put other text in [brackets].';
		expect(formatProblem('day', 'dddd DD-MM-YYYY')).toBe(letters);
		expect(formatProblem('day', 'DD MMM YYYY')).toBe(letters);
		expect(formatProblem('day', 'Do-MM-YYYY')).toBe(letters);
		expect(formatProblem('day', 'Day DD-MM-YYYY')).toBe(letters);
		expect(formatProblem('day', 'DD-MM-YY')).toBe(letters);
	});
	it("takes no characters a file name can't have, and no leading dot", () => {
		const chars = `The file name can't contain * " < > ? / or start with a dot.`;
		expect(formatProblem('day', 'DD?MM?YYYY')).toBe(chars);
		expect(formatProblem('day', '["]DD-MM-YYYY')).toBe(chars);
		expect(formatProblem('day', '.DD-MM-YYYY')).toBe(chars);
		expect(formatProblem('day', 'YYYY/[.]DD-MM-YYYY')).toBe(chars);
	});
	it('refuses a day name that would read as another ISO date', () => {
		const iso = 'Names like 2026-04-03 would read as another day. Put the month before the day, or the year last.';
		expect(formatProblem('day', 'YYYY-DD-MM')).toBe(iso);
		expect(formatProblem('day', 'YYYY/YYYY-DD-MM')).toBe(iso);
		expect(formatProblem('day', 'YYYY.DD.MM')).toBeNull();
	});
	it('splits folder and file name outside [brackets], and keeps / out of the name', () => {
		expect(formatProblem('day', '[Journal/Days]/DD-MM-YYYY')).toBeNull();
		expect(formatProblem('day', 'YYYY/[a/b]DD-MM-YYYY')).toBe(`The file name can't contain * " < > ? / or start with a dot.`);
	});
	it('takes no characters that break a link in a day name', () => {
		const chars = "The file name can't contain #, |, ^, : or \\.";
		expect(formatProblem('day', 'DD#MM#YYYY')).toBe(chars);
		expect(formatProblem('day', '[a|b] DD-MM-YYYY')).toBe(chars);
	});
});

describe('importNoteSettings', () => {
	it('takes the folder and the format from Daily notes', () => {
		expect(importNoteSettings([{ kind: 'day', folder: '_Today', format: 'YYYY/MM/YYYY-MM-DD', template: '' }])).toEqual({
			folder: '_Today',
			formats: { day: 'YYYY/MM/YYYY-MM-DD' },
			templates: {},
		});
	});
	it('uses the common folder and keeps the rest in each format', () => {
		const imported = importNoteSettings([
			{ kind: 'day', folder: 'Journal/Daily/', format: 'YYYY-MM-DD', template: '' },
			{ kind: 'week', folder: '/Journal/Weekly', format: 'GGGG-[W]WW', template: '' },
			{ kind: 'year', folder: 'Journal', format: 'YYYY', template: '' },
		]);
		expect(imported?.folder).toBe('Journal');
		expect(imported?.formats).toEqual({ day: '[Daily]/YYYY-MM-DD', week: '[Weekly]/GGGG-[W]WW', year: 'YYYY' });
	});
	it('does not treat a shared name prefix as a common folder', () => {
		const imported = importNoteSettings([
			{ kind: 'day', folder: 'Daily', format: 'YYYY-MM-DD', template: '' },
			{ kind: 'week', folder: 'DailyWeeks', format: 'GGGG-[W]WW', template: '' },
		]);
		expect(imported?.folder).toBe('');
		expect(imported?.formats).toEqual({ day: '[Daily]/YYYY-MM-DD', week: '[DailyWeeks]/GGGG-[W]WW' });
	});
	it('uses the default for a blank format', () => {
		expect(importNoteSettings([{ kind: 'day', folder: 'D', format: ' ', template: '' }])?.formats).toEqual({ day: 'YYYY-MM-DD' });
	});
	it('copies templates as vault paths with .md', () => {
		const imported = importNoteSettings([
			{ kind: 'day', folder: 'D', format: '', template: 'Templates/Daily' },
			{ kind: 'week', folder: 'D', format: '', template: '/Templates/Week.md' },
		]);
		expect(imported?.templates).toEqual({ day: 'Templates/Daily.md', week: 'Templates/Week.md' });
	});
	it('returns nothing to change for no sources', () => {
		expect(importNoteSettings([])).toBeNull();
	});
});
