import { moment } from 'obsidian';
import { describe, expect, it, vi } from 'vitest';
import {
	DEFAULT_NOTE_FORMATS,
	cleanFolder,
	formatProblem,
	importNoteSettings,
	periodKeyForPath,
	periodNotePath,
	weekYearToken,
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

describe('weekYearToken', () => {
	it('suggests the week year for a week format that uses the calendar year without months or days', () => {
		expect(weekYearToken('YYYY-[W]WW')).toBe('GGGG');
		expect(weekYearToken('YYYY/[Week] WW')).toBe('GGGG');
		expect(weekYearToken('YYYY/GGGG-[W]WW')).toBe('GGGG');
	});
	it('suggests the locale week year with locale weeks', () => {
		expect(weekYearToken('YYYY-[W]ww')).toBe('gggg');
	});
	it('leaves formats that are fine alone', () => {
		expect(weekYearToken('GGGG-[W]WW')).toBeNull();
		expect(weekYearToken('gggg-[W]ww')).toBeNull();
		// A month folder goes by the Monday's calendar year.
		expect(weekYearToken('YYYY/MM/GGGG-[W]WW')).toBeNull();
		expect(weekYearToken('YYYY/[Q]Q/GGGG-[W]WW')).toBeNull();
		// Text in brackets is not a token.
		expect(weekYearToken('[Years YYYY]/GGGG-[W]WW')).toBeNull();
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
	it('catches locale weeks that drift from ISO weeks', () => {
		expect(formatProblem('week', 'gggg-[W]ww', format)).toBe('The file name must look like 2027-W01, not 2027-W02.');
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
