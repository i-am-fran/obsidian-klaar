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
	weekDrift,
	weekNamesChoice,
	isWeekName,
	weekYearFix,
	weekYearToken,
	yearTurnKey,
	type NoteFormats,
} from '../../src/core/periodPaths';
import { adjacentPeriod, parsePeriodKey } from '../../src/core/periods';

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
	const locale = periodNames({ ...flat, week: 'gggg-[W]ww' }, format);
	it('names a week the way its format writes the Monday', () => {
		// In moment's default locale (weeks from Sunday), the week of Monday 4 January 2027 is week 2.
		expect(locale.nameOf('2027-W01')).toBe('2027-W02');
		expect(locale.nameOf('2026-W53')).toBe('2027-W01');
		expect(periodNotePath('J', '2027-W01', { ...flat, week: 'gggg-[W]ww' }, format, locale)).toBe('J/2027-W02.md');
		// Without the names (the setting is off), the note keeps its ISO name.
		expect(periodNotePath('J', '2027-W01', { ...flat, week: 'gggg-[W]ww' }, format)).toBe('J/2027-W01.md');
	});
	it('reads a week name back to its ISO week', () => {
		expect(locale.keyOf('2027-W02')).toBe('2027-W01');
		expect(locale.keyOf('2027-W01')).toBe('2026-W53');
		expect(locale.keyOf('Meeting notes')).toBeNull();
	});
	it('round-trips every week from 2018 to 2031', () => {
		let week = parsePeriodKey('2018-W01');
		while (week && week.start < '2032-01-01') {
			expect(locale.keyOf(locale.nameOf(week.key))).toBe(week.key);
			week = adjacentPeriod('week', week, 1);
		}
	});
	it('leaves other periods and the default week format named by their key', () => {
		const iso = periodNames(flat, format);
		for (const key of ['2027-W01', '2026-12-11', '2026-12', '2026-Q4', '2026']) {
			expect(iso.nameOf(key)).toBe(key);
			expect(iso.keyOf(key)).toBe(key);
		}
		for (const key of ['2026-12-11', '2026-12', '2026-Q4', '2026']) {
			expect(locale.nameOf(key)).toBe(key);
			expect(locale.keyOf(key)).toBe(key);
		}
	});
	it('files a week like Periodic Notes, by the day its week starts in the language', () => {
		// The week of Monday 1 March 2027 starts on Sunday 28 February in moment's en locale.
		const byMonth = { ...flat, week: 'YYYY/MM/gggg-[W]ww' };
		const names = periodNames(byMonth, format);
		expect(periodNotePath('J', '2027-W09', byMonth, format, names)).toBe('J/2027/02/2027-W10.md');
		// Named by ISO week (the setting off), the week is still filed by its Monday.
		expect(periodNotePath('J', '2027-W09', byMonth, format)).toBe('J/2027/03/2027-W09.md');
	});
	it('files a week by its Monday when the format counts weeks the ISO way', () => {
		const iso = { ...flat, week: 'GGGG/GGGG-[W]WW' };
		expect(periodNotePath('J', '2026-W01', iso, format, periodNames(iso, format))).toBe('J/2026/2026-W01.md');
	});
	it('finds a note named by its format', () => {
		expect(periodKeyForPath('J/2027-W02.md', 'J', locale)).toBe('2027-W01');
	});
});

describe('weekDrift', () => {
	it('finds the first week, from a given one, that a format names differently from ISO', () => {
		expect(weekDrift('gggg-[W]ww', format, '2027-W01')).toEqual({ key: '2027-W01', name: '2027-W02' });
		expect(weekDrift('YYYY/MM/gggg-[W]ww', format, '2027-W01')).toEqual({ key: '2027-W01', name: '2027-W02' });
	});
	it('is null for formats that name weeks by ISO', () => {
		expect(weekDrift('GGGG-[W]WW', format, '2027-W01')).toBeNull();
		expect(weekDrift('GGGG/MM/GGGG-[W]WW', format, '2026-W01')).toBeNull();
	});
});

describe('weekNamesChoice', () => {
	it('keeps week names from the format when they are already on', () => {
		expect(weekNamesChoice({ weekLinks: 12, weekNotes: 0, current: true })).toBe('format');
		expect(weekNamesChoice({ weekLinks: 0, weekNotes: 0, current: true })).toBe('format');
	});
	it('names weeks like Periodic Notes in a vault with no week notes or week links, as nothing can break', () => {
		expect(weekNamesChoice({ weekLinks: 0, weekNotes: 0 })).toBe('format');
	});
	it('keeps ISO weeks when tasks link to weeks and there are no week notes', () => {
		expect(weekNamesChoice({ weekLinks: 12, weekNotes: 0 })).toBe('iso');
	});
	it("asks when there are week notes, which may be Klaar's own ISO-named ones", () => {
		expect(weekNamesChoice({ weekLinks: 0, weekNotes: 30 })).toBe('ask');
		expect(weekNamesChoice({ weekLinks: 12, weekNotes: 30 })).toBe('ask');
	});
});

describe('isWeekName', () => {
	it('tells week-shaped names apart', () => {
		expect(isWeekName('2027-W02')).toBe(true);
		expect(isWeekName('2027-W53')).toBe(true);
		expect(isWeekName('2027-01-04')).toBe(false);
		expect(isWeekName('Week 2')).toBe(false);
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
	it('names the week year a fix writes, ignoring text in brackets', () => {
		expect(weekYearToken('YYYY-[W]WW')).toBe('GGGG');
		expect(weekYearToken('YYYY-[W]ww')).toBe('gggg');
		// A lowercase g in bracketed text is not a token.
		expect(weekYearToken('[Logs]/YYYY-[W]WW')).toBe('GGGG');
		expect(weekYearToken('GGGG-[W]WW')).toBeNull();
		expect(weekYearToken('YYYY/[Q]Q/GGGG-[W]WW')).toBeNull();
	});
});

describe('weekYearFix', () => {
	it('swaps a calendar year for the week year in a week format without months or days', () => {
		expect(weekYearFix('YYYY-[W]WW')).toBe('GGGG-[W]WW');
		expect(weekYearFix('YYYY/[Week] WW')).toBe('GGGG/[Week] WW');
		expect(weekYearFix('YY-[W]WW')).toBe('GG-[W]WW');
	});
	it('uses the locale week year with locale weeks', () => {
		expect(weekYearFix('YYYY-[W]ww')).toBe('gggg-[W]ww');
	});
	it('leaves formats that are fine alone', () => {
		expect(weekYearFix('GGGG-[W]WW')).toBeNull();
		expect(weekYearFix('gggg-[W]ww')).toBeNull();
		// A month folder goes by the Monday's calendar year.
		expect(weekYearFix('YYYY/MM/GGGG-[W]WW')).toBeNull();
		expect(weekYearFix('YYYY/[Q]Q/GGGG-[W]WW')).toBeNull();
		// Text in brackets is not a token.
		expect(weekYearFix('[Years YYYY]/GGGG-[W]WW')).toBeNull();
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
			expect(formatProblem(kind, DEFAULT_NOTE_FORMATS[kind], format)).toBeNull();
			expect(formatProblem(kind, nested[kind], format)).toBeNull();
		}
	});
	it('accepts the defaults in languages with their own digits', () => {
		for (const zero of LOCAL_ZEROS) {
			for (const kind of ['day', 'week', 'month', 'quarter', 'year'] as const) {
				expect(formatProblem(kind, nested[kind], localDigits(zero))).toBeNull();
			}
		}
	});
	it('accepts a blank format (the default)', () => {
		expect(formatProblem('day', '', format)).toBeNull();
	});
	it('names a file name that is not the period key', () => {
		expect(formatProblem('day', 'YYYY/DD.MM.YYYY', format)).toBe('The file name must look like 2026-01-01, not 01.01.2026.');
		expect(formatProblem('month', 'YYYY/MMMM', format)).toBe('The file name must look like 2026-01, not January.');
	});
	it('accepts week formats that name every week differently, like Periodic Notes', () => {
		for (const fmt of ['gggg-[W]ww', 'YYYY/MM/gggg-[W]ww', 'GGGG-[W]WW']) {
			expect(formatProblem('week', fmt, format)).toBeNull();
		}
	});
	it('catches a week format that gives two weeks the same name', () => {
		// YYYY is the calendar year, so ISO 2018-W01 (from 1 January 2018) and 2019-W01 (from 31 December 2018) clash.
		expect(formatProblem('week', 'YYYY-[W]WW', format)).toBe(
			'Two weeks would both be named 2018-W01: the weeks of 1 January 2018 and 31 December 2018.',
		);
	});
	it('names the clash nearest to today', () => {
		expect(formatProblem('week', 'YYYY-[W]WW', format, '2026-12-13')).toBe(
			'Two weeks would both be named 2024-W01: the weeks of 1 January 2024 and 30 December 2024.',
		);
	});
	it('names a week file name that is not a week', () => {
		expect(formatProblem('week', 'YYYY/MMMM', format)).toBe('The file name must look like 2026-W01, not December.');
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
