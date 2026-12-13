import { type App, Notice, type TFile, moment, type PaneType } from 'obsidian';
import { fillTemplate, type DateFormatter } from '../core/noteTemplate';
import {
	DEFAULT_NOTE_FORMATS,
	ISO_NAMES,
	formatProblem,
	periodKeyForPath,
	periodNames,
	periodNotePath,
	type NoteFormats,
	type NoteSource,
	type PeriodNames,
} from '../core/periodPaths';
import { parsePeriodKey, type Period, type PeriodKind } from '../core/periods';
import { addTaskLine } from '../core/taskLine';
import type { KlaarSettings } from '../settings';
import { confirmCreate } from '../ui/confirmModal';

/** The part of moment Klaar uses. */
type MomentFn = (date: string | Date) => { format(format: string): string };

/** Obsidian's moment, for note formats and templates. */
export const formatDate: DateFormatter = (date, format) => {
	// Typed by hand: where moment's own types don't resolve (as in Obsidian's plugin scorecard) it is `any`, and every
	// call through it is flagged as unsafe. Read at call time, as tests mock `obsidian` without it.
	const typedMoment = moment as unknown as MomentFn;
	return typedMoment(date).format(format);
};

let cachedNames: { week: string; names: PeriodNames } | null = null;

/**
 * How period notes and the links to them are named: by key, or with "Name week notes by this format" on, week notes
 * by the week format like Periodic Notes. A week format with a problem (like two weeks sharing a name) stays on keys.
 */
export function namesOf(settings: Pick<KlaarSettings, 'noteFormats' | 'weekNamesFromFormat'>): PeriodNames {
	const week = settings.noteFormats.week;
	if (!settings.weekNamesFromFormat) return ISO_NAMES;
	if (cachedNames?.week !== week) {
		const usable = formatProblem('week', week, formatDate) === null;
		cachedNames = { week, names: usable ? periodNames(settings.noteFormats, formatDate) : ISO_NAMES };
	}
	return cachedNames.names;
}

/** Which names `namesOf` gives, as text: the week format when week notes are named by it, '' for keys. */
export function namesId(settings: Pick<KlaarSettings, 'noteFormats' | 'weekNamesFromFormat'>): string {
	return namesOf(settings) === ISO_NAMES ? '' : settings.noteFormats.week;
}

/** The names a `namesId` stands for. */
export function namesForId(id: string, formats: NoteFormats): PeriodNames {
	return id === '' ? ISO_NAMES : namesOf({ noteFormats: { ...formats, week: id }, weekNamesFromFormat: true });
}

/** Where the note for `key` goes: the journal folder, then its kind's note format. */
export function notePathFor(settings: KlaarSettings, key: string): string {
	return periodNotePath(settings.periodFolder, key, settings.noteFormats, formatDate, namesOf(settings));
}

/**
 * The note for `key`: where its format puts it, else a note with that name anywhere under the journal folder (one
 * made before the format changed). Null when there is none.
 */
export function findPeriodNote(app: App, settings: KlaarSettings, key: string): TFile | null {
	const atPath = app.vault.getFileByPath(notePathFor(settings, key));
	if (atPath) return atPath;
	const names = namesOf(settings);
	const named = app.metadataCache.getFirstLinkpathDest(names.nameOf(key), '');
	if (!named) return null;
	if (periodKeyForPath(named.path, settings.periodFolder, names) === key) return named;
	// A namesake outside the journal folder won the link; look through the vault for the one inside it (rare).
	return app.vault.getMarkdownFiles().find((f) => periodKeyForPath(f.path, settings.periodFolder, names) === key) ?? null;
}

/** The period a file represents, or null if it is not a period note in the journal folder. */
export function periodOfFile(
	file: TFile,
	settings: Pick<KlaarSettings, 'periodFolder' | 'noteFormats' | 'weekNamesFromFormat'>,
): Period | null {
	const key = periodKeyForPath(file.path, settings.periodFolder, namesOf(settings));
	return key ? parsePeriodKey(key) : null;
}

const warnedKeys = new Set<string>();

/** Opens the period note for `key`; if missing, asks first, then creates the folder and an empty file. */
export async function openPeriodNote(app: App, settings: KlaarSettings, key: string, newLeaf: PaneType | boolean = false): Promise<void> {
	if (!findPeriodNote(app, settings, key) && !(await confirmCreate(app, notePathFor(settings, key)))) return;
	const file = await ensurePeriodNote(app, settings, key);

	const name = namesOf(settings).nameOf(key);
	const other = app.metadataCache.getFirstLinkpathDest(name, '');
	if (other && other.path !== file.path && !warnedKeys.has(key)) {
		warnedKeys.add(key);
		new Notice(`Another note is also named "${name}". Klaar uses ${file.path}.`);
	}

	await app.workspace.getLeaf(newLeaf).openFile(file);
}

/** Adds `text` as an open task at the end or top (setting `moveTo`) of the period note for `key`, creating the note if missing; returns its path. */
export async function addTaskToPeriodNote(app: App, settings: KlaarSettings, key: string, text: string): Promise<string> {
	const file = await ensurePeriodNote(app, settings, key);
	await app.vault.process(file, (content) => addTaskLine(content, text, settings.moveTo));
	return file.path;
}

/** The period note for `key`, created (with its folders) from its kind's template, or empty, if missing. */
export async function ensurePeriodNote(app: App, settings: KlaarSettings, key: string): Promise<TFile> {
	const existing = findPeriodNote(app, settings, key);
	if (existing) return existing;
	const path = notePathFor(settings, key);
	const parts = path.split('/').slice(0, -1);
	for (let i = 1; i <= parts.length; i++) {
		const folder = parts.slice(0, i).join('/');
		if (!app.vault.getFolderByPath(folder)) await app.vault.createFolder(folder);
	}
	return app.vault.create(path, await initialContent(app, settings, key));
}

/** A new period note's text: its kind's template with the placeholders filled in, or '' with no template (a missing one also warns). */
async function initialContent(app: App, settings: KlaarSettings, key: string): Promise<string> {
	const period = parsePeriodKey(key);
	const templatePath = period ? settings.templates[period.kind] : '';
	if (!period || templatePath === '') return '';
	const template = app.vault.getFileByPath(templatePath);
	if (!template) {
		new Notice(`Template "${templatePath}" not found. Klaar created ${namesOf(settings).nameOf(key)} empty.`);
		return '';
	}
	const text = await app.vault.cachedRead(template);
	return fillTemplate(text, period, new Date(), formatDate, namesOf(settings).nameOf(key));
}

/** Periodic Notes' settings key and default format for each kind. */
const PERIODIC_KINDS: { kind: PeriodKind; key: string; format: string }[] = [
	{ kind: 'day', key: 'daily', format: 'YYYY-MM-DD' },
	{ kind: 'week', key: 'weekly', format: 'gggg-[W]ww' },
	{ kind: 'month', key: 'monthly', format: 'YYYY-MM' },
	{ kind: 'quarter', key: 'quarterly', format: 'YYYY-[Q]Q' },
	{ kind: 'year', key: 'yearly', format: 'YYYY' },
];

interface PluginNoteSettings {
	enabled?: boolean;
	folder?: string;
	format?: string;
	template?: string;
}

/** Neither plugin's settings are public API, so every field is read as optional. */
interface PluginHost {
	internalPlugins?: { getPluginById?: (id: string) => { enabled?: boolean; instance?: { options?: PluginNoteSettings } } | undefined };
	plugins?: { getPlugin?: (id: string) => { settings?: Record<string, PluginNoteSettings | undefined> } | null };
}

function source(kind: PeriodKind, settings: PluginNoteSettings, defaultFormat: string): NoteSource {
	return { kind, folder: settings.folder ?? '', format: settings.format?.trim() || defaultFormat, template: settings.template ?? '' };
}

/** Folder, format and template per kind from Periodic Notes (its enabled kinds), else from the core Daily notes plugin, or null. */
export function readNoteSources(app: App): { from: string; sources: NoteSource[] } | null {
	const host = app as unknown as PluginHost;
	const periodic = host.plugins?.getPlugin?.('periodic-notes')?.settings;
	if (periodic) {
		const sources = PERIODIC_KINDS.flatMap(({ kind, key, format }) => {
			const s = periodic[key];
			return s?.enabled ? [source(kind, s, format)] : [];
		});
		if (sources.length > 0) return { from: 'Periodic Notes', sources };
	}
	const daily = host.internalPlugins?.getPluginById?.('daily-notes');
	if (daily?.enabled && daily.instance?.options)
		return { from: 'Daily notes', sources: [source('day', daily.instance.options, DEFAULT_NOTE_FORMATS.day)] };
	return null;
}
