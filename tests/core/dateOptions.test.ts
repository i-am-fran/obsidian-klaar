import { describe, expect, test, vi } from 'vitest';
import { buildDateOptions, currentPeriods, matchDateOptions } from '../../src/core/dateOptions';
import { ALL_PERIODS } from '../../src/core/periods';
import { DEFAULT_NOTE_FORMATS, periodNames } from '../../src/core/periodPaths';
import { moment } from 'obsidian';

vi.mock('obsidian', async () => ({ moment: (await import('moment')).default }));

/** Week notes named like Periodic Notes' default, `gggg-[W]ww`: ISO 2027-W01 is `2027-W02` in moment's `en` locale. */
const localeWeeks = periodNames({ ...DEFAULT_NOTE_FORMATS, week: 'gggg-[W]ww' }, (d, f) => moment(d).format(f));

describe('matchDateOptions with week names from the format', () => {
	test('reads a typed week name as the week that note is for', () => {
		expect(matchDateOptions('2027-W02', today, ALL_PERIODS, localeWeeks)[0]).toEqual({ label: '2027-W02', key: '2027-W01' });
		expect(matchDateOptions('2027-w02', today, ALL_PERIODS, localeWeeks)[0]).toEqual({ label: '2027-W02', key: '2027-W01' });
	});
	test('still reads other typed keys as themselves', () => {
		expect(matchDateOptions('2027-01-04', today, ALL_PERIODS, localeWeeks)[0]).toEqual({ label: '2027-01-04', key: '2027-01-04' });
	});
});

const today = '2026-10-19'; // a Monday

describe('dateOptions', () => {
	test('buildDateOptions order', () => {
		const labels = buildDateOptions(today).map((o) => o.label);
		expect(labels).toEqual([
			'Today',
			'Tomorrow',
			'Tuesday',
			'Wednesday',
			'Thursday',
			'Friday',
			'Saturday',
			'Sunday',
			'Monday',
			'This week',
			'Next week',
			'This month',
			'Next month',
			'This quarter',
			'This year',
		]);
	});

	test('period options', () => {
		const keyOf = (label: string) => buildDateOptions(today).find((o) => o.label === label)?.key;
		expect(keyOf('Today')).toBe('2026-10-19');
		expect(keyOf('This week')).toBe('2026-W43');
		expect(keyOf('This month')).toBe('2026-10');
		expect(keyOf('Next month')).toBe('2026-11');
		expect(keyOf('This quarter')).toBe('2026-Q4');
		expect(keyOf('This year')).toBe('2026');
	});

	test('currentPeriods lists the enabled periods holding today, smallest first', () => {
		expect(currentPeriods(today)).toEqual([
			{ kind: 'day', label: 'Today', key: '2026-10-19' },
			{ kind: 'week', label: 'This week', key: '2026-W43' },
			{ kind: 'month', label: 'This month', key: '2026-10' },
			{ kind: 'quarter', label: 'This quarter', key: '2026-Q4' },
			{ kind: 'year', label: 'This year', key: '2026' },
		]);
		const enabled = { ...ALL_PERIODS, week: false, quarter: false };
		expect(currentPeriods(today, enabled).map((p) => p.label)).toEqual(['Today', 'This month', 'This year']);
		// The week follows ISO numbering across the new year.
		expect(currentPeriods('2027-01-01').find((p) => p.kind === 'week')?.key).toBe('2026-W53');
	});

	test('next month rolls over the year', () => {
		expect(buildDateOptions('2026-12-15').find((o) => o.label === 'Next month')?.key).toBe('2027-01');
	});

	test('prefix queries', () => {
		expect(matchDateOptions('tom', today)[0]).toEqual({ label: 'Tomorrow', key: '2026-10-20' });
		expect(matchDateOptions('next w', today)[0]?.key).toBe('2026-W44');
		expect(matchDateOptions('fri', today)[0]?.key).toBe('2026-10-23');
		expect(matchDateOptions('mon', today)[0]?.key).toBe('2026-10-26');
	});

	test('word-prefix matches come before substring matches', () => {
		const labels = matchDateOptions('th', today).map((o) => o.label);
		expect(labels).toEqual([
			'Thursday',
			'This week',
			'This month',
			'This quarter',
			'This year', // word prefix
			'Next month', // substring only
		]);
	});

	test('exact period key comes first', () => {
		expect(matchDateOptions('2026-Q1', today)).toEqual([{ label: '2026-Q1', key: '2026-Q1' }]);
	});

	test('exact period key is case-insensitive', () => {
		expect(matchDateOptions('2026-q1', today)).toEqual([{ label: '2026-Q1', key: '2026-Q1' }]);
		expect(matchDateOptions('2026-w43', today)[0]).toEqual({ label: '2026-W43', key: '2026-W43' });
	});

	test('empty query returns everything, no match returns nothing', () => {
		expect(matchDateOptions('', today)).toEqual(buildDateOptions(today));
		expect(matchDateOptions('zzz', today)).toEqual([]);
	});
});

describe('dateOptions with disabled period kinds', () => {
	test('quarterly off drops "This quarter"', () => {
		const labels = buildDateOptions(today, { ...ALL_PERIODS, quarter: false }).map((o) => o.label);
		expect(labels).not.toContain('This quarter');
		expect(labels).toContain('This year');
	});
	test('daily off drops today, tomorrow and weekdays', () => {
		const labels = buildDateOptions(today, { ...ALL_PERIODS, day: false }).map((o) => o.label);
		expect(labels).toEqual(['This week', 'Next week', 'This month', 'Next month', 'This quarter', 'This year']);
	});
	test('a typed key of a disabled kind is not offered', () => {
		expect(matchDateOptions('2026-Q4', today, { ...ALL_PERIODS, quarter: false })).toEqual([]);
		expect(matchDateOptions('2026-Q4', today)[0]).toEqual({ label: '2026-Q4', key: '2026-Q4' });
	});
});
