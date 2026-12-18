import { describe, expect, it, vi } from 'vitest';

vi.mock('obsidian', async () => {
	const moment = (await import('moment')).default;
	class PluginSettingTab {
		constructor(public app: unknown) {}
		update() {}
	}
	return { moment, PluginSettingTab, TFile: class {}, Notice: class {}, Modal: class {}, Setting: class {} };
});

import type { SettingDefinitionPage } from 'obsidian';
import { DEFAULT_SETTINGS, KlaarSettingTab, type KlaarSettings } from '../../src/settings';

type Item = {
	type?: string;
	name?: string;
	heading?: string;
	items?: Item[];
	control?: { key?: string };
	visible?: boolean | (() => boolean);
};

function setup(over: Partial<KlaarSettings> = {}) {
	const settings: KlaarSettings = {
		...DEFAULT_SETTINGS,
		noteFormats: { ...DEFAULT_SETTINGS.noteFormats },
		periods: { ...DEFAULT_SETTINGS.periods },
		...over,
	};
	const app = { internalPlugins: { getPluginById: () => undefined }, plugins: { getPlugin: () => null } };
	const tab = new KlaarSettingTab(app as never, { settings } as never);
	const groups = tab.getSettingDefinitions() as Item[];
	const periodGroup = groups.find((g) => g.heading === 'Journal notes');
	const pages = (periodGroup?.items ?? []).filter((i) => i.type === 'page') as unknown as SettingDefinitionPage[];
	return { settings, pages };
}

const value = <T>(v: T | (() => T) | undefined): T | undefined => (typeof v === 'function' ? (v as () => T)() : v);
const isVisible = (item: Item) => value(item.visible) !== false;
/** The setting rows on a period page, in order. */
const rows = (page: SettingDefinitionPage) => (page.items as Item[]).flatMap((i) => (i.type === 'group' ? (i.items ?? []) : [i]));

describe('Period types settings', () => {
	it('has a page per period type', () => {
		const { pages } = setup();
		expect(pages.map((p) => [p.type, p.name])).toEqual([
			['page', 'Daily'],
			['page', 'Weekly'],
			['page', 'Monthly'],
			['page', 'Quarterly'],
			['page', 'Yearly'],
		]);
	});

	it('shows on or off next to each type', () => {
		const { pages } = setup();
		expect(pages.map((p) => value(p.displayValue))).toEqual(['On', 'On', 'On', 'Off', 'On']);
	});

	it('holds the toggle, template and format of its type', () => {
		const { pages } = setup();
		const daily = rows(pages[0] as SettingDefinitionPage);
		expect(daily.map((r) => r.name)).toEqual(['Daily notes', 'Template', 'Format']);
		expect(daily[0]?.control?.key).toBe('periods.day');
		expect(daily[1]?.control?.key).toBe('templates.day');
	});

	it('has the same three rows on every page, with no week names setting', () => {
		const { pages } = setup();
		const weekly = rows(pages[1] as SettingDefinitionPage);
		expect(weekly.map((r) => r.name)).toEqual(['Weekly notes', 'Template', 'Format']);
		expect('weekNamesFromFormat' in DEFAULT_SETTINGS).toBe(false);
	});

	it('hides the template and format while the type is off', () => {
		const { pages, settings } = setup();
		const quarterly = rows(pages[3] as SettingDefinitionPage);
		expect(quarterly.map(isVisible)).toEqual([true, false, false]);
		settings.periods.quarter = true;
		expect(quarterly.map(isVisible)).toEqual([true, true, true]);
	});

	it('flags a type whose format cannot name its notes', () => {
		const { pages, settings } = setup();
		expect(value(pages[0]?.status)).toBeNull();
		settings.noteFormats.day = 'YYYY/DD.MM.YYYY';
		expect(value(pages[0]?.status)).toBeNull();
		settings.noteFormats.day = 'YYYY/DD.MM';
		expect(value(pages[0]?.status)).toBe('warning');
		settings.periods.day = false;
		expect(value(pages[0]?.status)).toBeNull();
	});

	it('flags week and month formats, and a month format the weekly one already reads', () => {
		const { pages, settings } = setup();
		settings.noteFormats.week = 'GGGG/[W]WW-GGGG';
		expect(value(pages[1]?.status)).toBeNull();
		settings.noteFormats.week = 'gggg-[W]ww';
		expect(value(pages[1]?.status)).toBe('warning');
		settings.noteFormats.week = 'WW-GGGG';
		settings.noteFormats.month = 'MM-YYYY';
		expect(value(pages[1]?.status)).toBeNull();
		expect(value(pages[2]?.status)).toBe('warning');
	});
});

describe('Settings layout', () => {
	function layout(over: Partial<KlaarSettings> = {}) {
		const settings: KlaarSettings = { ...DEFAULT_SETTINGS, ...over };
		const app = { internalPlugins: { getPluginById: () => undefined }, plugins: { getPlugin: () => null } };
		const tab = new KlaarSettingTab(app as never, { settings } as never);
		const groups = tab.getSettingDefinitions() as (Item & { aliases?: string[] })[];
		const group = (heading: string) => (groups.find((g) => g.heading === heading)?.items ?? []) as (Item & { aliases?: string[] })[];
		return { settings, groups, group };
	}

	it('groups settings by what they do', () => {
		const { groups } = layout();
		expect(groups.map((g) => g.heading)).toEqual(['Journal notes', 'Tasks', 'Markers', 'Appearance', 'Support']);
	});

	it('puts the folder and the period types together', () => {
		const { group } = layout();
		expect(group('Journal notes').map((i) => i.name)).toEqual(['Folder', 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly']);
	});

	it('lists every marker in one group', () => {
		const { group } = layout();
		expect(group('Markers').map((i) => i.control?.key)).toEqual([
			'slashInProgress',
			'nextMarker',
			'somedayMarker',
			'questionMarker',
			'ideaMarker',
		]);
	});

	it('keeps task behaviour and looks apart', () => {
		const { group } = layout();
		expect(group('Tasks').map((i) => i.control?.key ?? i.name)).toEqual(['stampDone', 'moveTo', 'Tags']);
		expect(group('Appearance').map((i) => i.control?.key)).toEqual(['dateLabels', 'doneStamp', 'checkboxIcons']);
	});

	it('hides the done date look while done dates are off', () => {
		const { group, settings } = layout();
		const look = group('Appearance').find((i) => i.control?.key === 'doneStamp') as Item;
		expect(isVisible(look)).toBe(true);
		settings.stampDone = false;
		expect(isVisible(look)).toBe(false);
	});

	it('finds the folder and markers by other words', () => {
		const { group } = layout();
		expect(group('Journal notes')[0]?.aliases).toEqual(expect.arrayContaining(['daily notes', 'periodic notes']));
		expect(group('Markers')[0]?.aliases).toEqual(expect.arrayContaining(['status', 'checkbox']));
	});

	it('keeps the tags on their own page, with what they do and how many there are', () => {
		const { group } = layout();
		const tags = group('Tasks').find((i) => i.name === 'Tags') as unknown as SettingDefinitionPage;
		expect(tags.type).toBe('page');
		expect(tags.desc).toContain('A role sets priority or in progress');
		expect(value(tags.displayValue)).toBe('4 tags');
		const list = (tags.items as Item[])[0];
		expect(list?.type).toBe('list');
		expect(list?.items?.map((i) => i.name)).toEqual(['#p1', '#p2', '#p3', '#bugs']);
	});

	it('says one tag, not one tags', () => {
		const { group } = layout({ tags: [{ tag: 'p1', color: '#f00', role: 'priority-high' }] });
		const tags = group('Tasks').find((i) => i.name === 'Tags') as unknown as SettingDefinitionPage;
		expect(value(tags.displayValue)).toBe('1 tag');
	});
});
