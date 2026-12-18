import { describe, expect, it, vi } from 'vitest';

vi.mock('obsidian', async () => {
	const moment = (await import('moment')).default;
	class TFile {}
	return { TFile, moment, Notice: class {}, Modal: class {}, Setting: class {}, PluginSettingTab: class {} };
});

import { DEFAULT_SETTINGS, type KlaarSettings } from '../../src/settings';
import { ensurePeriodNote, findPeriodNote, namesOf, periodOfFile, readNoteSources } from '../../src/obsidian/periodNotes';

const settings = (over: Partial<KlaarSettings> = {}): KlaarSettings => ({
	...DEFAULT_SETTINGS,
	periodFolder: '_Today',
	noteFormats: { ...DEFAULT_SETTINGS.noteFormats, day: 'YYYY/MM/YYYY-MM-DD' },
	...over,
});

/** A vault holding `paths`, where a link to a name resolves to the first note with that basename. */
function fakeApp(paths: string[], plugins: { daily?: unknown; periodic?: unknown } = {}) {
	const files = new Map(paths.map((p) => [p, { path: p, basename: p.slice(p.lastIndexOf('/') + 1, -3) }]));
	const folders = new Set<string>();
	const created: string[] = [];
	const app = {
		vault: {
			getMarkdownFiles: () => [...files.values()],
			getFileByPath: (p: string) => files.get(p) ?? null,
			getFolderByPath: (p: string) => (folders.has(p) ? {} : null),
			createFolder: async (p: string) => {
				if (p.includes('/') && !folders.has(p.slice(0, p.lastIndexOf('/')))) throw new Error(`no parent for ${p}`);
				folders.add(p);
				created.push(p);
			},
			create: async (p: string) => {
				const file = { path: p, basename: '' };
				files.set(p, file);
				created.push(p);
				return file;
			},
		},
		metadataCache: {
			getFirstLinkpathDest: (name: string) => [...files.values()].find((f) => f.basename === name) ?? null,
		},
		internalPlugins: { getPluginById: (id: string) => (id === 'daily-notes' ? plugins.daily : undefined) },
		plugins: { getPlugin: (id: string) => (id === 'periodic-notes' ? plugins.periodic : null) },
	};
	return { app: app as never, created };
}

describe('findPeriodNote', () => {
	it('finds the note where its format puts it', () => {
		const { app } = fakeApp(['_Today/2026/12/2026-12-11.md']);
		expect(findPeriodNote(app, settings(), '2026-12-11')?.path).toBe('_Today/2026/12/2026-12-11.md');
	});
	it('finds a note with that name elsewhere under the journal folder', () => {
		const { app } = fakeApp(['_Today/old/2026-12-11.md']);
		expect(findPeriodNote(app, settings(), '2026-12-11')?.path).toBe('_Today/old/2026-12-11.md');
	});
	it('finds the journal note when a namesake outside the folder comes first', () => {
		const { app } = fakeApp(['Archive/2026-12-11.md', '_Today/2026-12-11.md']);
		expect(findPeriodNote(app, settings(), '2026-12-11')?.path).toBe('_Today/2026-12-11.md');
	});
	it('ignores a note with that name outside the journal folder', () => {
		const { app } = fakeApp(['Elsewhere/2026-12-11.md']);
		expect(findPeriodNote(app, settings(), '2026-12-11')).toBeNull();
	});
});

describe('daily notes named by their format', () => {
	const dmy = settings({ noteFormats: { ...DEFAULT_SETTINGS.noteFormats, day: 'YYYY/MM/DD-MM-YYYY' } });
	it('finds the note by its formatted name', () => {
		const { app } = fakeApp(['_Today/2026/12/18-12-2026.md']);
		expect(findPeriodNote(app, dmy, '2026-12-18')?.path).toBe('_Today/2026/12/18-12-2026.md');
	});
	it('finds a note made before the format changed, by its key', () => {
		const { app } = fakeApp(['_Today/2026-12-18.md']);
		expect(findPeriodNote(app, dmy, '2026-12-18')?.path).toBe('_Today/2026-12-18.md');
	});
	it('reads the period from the formatted name and from the key', () => {
		expect(periodOfFile({ path: '_Today/2026/12/18-12-2026.md' } as never, dmy)?.key).toBe('2026-12-18');
		expect(periodOfFile({ path: '_Today/2026-12-18.md' } as never, dmy)?.key).toBe('2026-12-18');
	});
	it('creates a new note under its formatted name', async () => {
		const { app } = fakeApp([]);
		expect((await ensurePeriodNote(app, dmy, '2026-12-18')).path).toBe('_Today/2026/12/18-12-2026.md');
	});
	it("keeps ISO names for a daily format that can't name days", () => {
		const bad = settings({ noteFormats: { ...DEFAULT_SETTINGS.noteFormats, day: 'DD-MM' } });
		expect(namesOf(bad).nameOf('2026-12-18')).toBe('2026-12-18');
	});
	it('names weeks by ISO week whatever the week format', () => {
		const weeks = settings({ noteFormats: { ...DEFAULT_SETTINGS.noteFormats, week: 'gggg-[W]ww' } });
		expect(namesOf(weeks).nameOf('2027-W01')).toBe('2027-W01');
	});
});

describe('ensurePeriodNote', () => {
	it('creates each missing folder, then the note', async () => {
		const { app, created } = fakeApp([]);
		const file = await ensurePeriodNote(app, settings(), '2026-12-11');
		expect(file.path).toBe('_Today/2026/12/2026-12-11.md');
		expect(created).toEqual(['_Today', '_Today/2026', '_Today/2026/12', '_Today/2026/12/2026-12-11.md']);
	});
	it('returns an existing note without creating anything', async () => {
		const { app, created } = fakeApp(['_Today/2026-12-11.md']);
		expect((await ensurePeriodNote(app, settings(), '2026-12-11')).path).toBe('_Today/2026-12-11.md');
		expect(created).toEqual([]);
	});
});

describe('readNoteSources', () => {
	const daily = { enabled: true, instance: { options: { folder: '_Today', format: 'YYYY/MM/YYYY-MM-DD', template: 'T/Day' } } };

	it('reads the core Daily notes plugin', () => {
		const { app } = fakeApp([], { daily });
		expect(readNoteSources(app)).toEqual({
			from: 'Daily notes',
			sources: [{ kind: 'day', folder: '_Today', format: 'YYYY/MM/YYYY-MM-DD', template: 'T/Day' }],
		});
	});
	it('prefers Periodic Notes, with its enabled kinds and its defaults', () => {
		const periodic = {
			settings: {
				daily: { enabled: true, folder: 'J/Daily', format: '', template: '' },
				weekly: { enabled: true, folder: 'J/Weekly', format: '', template: '' },
				monthly: { enabled: false, folder: 'J', format: 'YYYY-MM', template: '' },
			},
		};
		const { app } = fakeApp([], { daily, periodic });
		expect(readNoteSources(app)).toEqual({
			from: 'Periodic Notes',
			sources: [
				{ kind: 'day', folder: 'J/Daily', format: 'YYYY-MM-DD', template: '' },
				{ kind: 'week', folder: 'J/Weekly', format: 'gggg-[W]ww', template: '' },
			],
		});
	});
	it('skips a disabled Daily notes plugin', () => {
		const { app } = fakeApp([], { daily: { ...daily, enabled: false } });
		expect(readNoteSources(app)).toBeNull();
	});
	it('returns null with neither plugin', () => {
		const { app } = fakeApp([]);
		expect(readNoteSources(app)).toBeNull();
	});
});
