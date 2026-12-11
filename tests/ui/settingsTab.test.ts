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

type Item = { type?: string; name?: string; heading?: string; items?: Item[]; control?: { key?: string }; visible?: boolean | (() => boolean) };

function setup(over: Partial<KlaarSettings> = {}) {
	const settings: KlaarSettings = { ...DEFAULT_SETTINGS, noteFormats: { ...DEFAULT_SETTINGS.noteFormats }, periods: { ...DEFAULT_SETTINGS.periods }, ...over };
	const app = { internalPlugins: { getPluginById: () => undefined }, plugins: { getPlugin: () => null } };
	const tab = new KlaarSettingTab(app as never, { settings } as never);
	const groups = tab.getSettingDefinitions() as Item[];
	const periodGroup = groups.find((g) => g.heading === 'Period types');
	const pages = (periodGroup?.items ?? []) as unknown as SettingDefinitionPage[];
	return { settings, pages };
}

const value = <T,>(v: T | (() => T) | undefined): T | undefined => (typeof v === 'function' ? (v as () => T)() : v);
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
		expect(value(pages[0]?.status)).toBe('warning');
		settings.periods.day = false;
		expect(value(pages[0]?.status)).toBeNull();
	});
});
