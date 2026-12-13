import type { DateFormatter } from './noteTemplate';
import { parsePeriodKey, type PeriodKind } from './periods';

/** A moment format per period kind, like Daily notes and Periodic Notes use: `YYYY/MM/YYYY-MM-DD`. */
export type NoteFormats = Record<PeriodKind, string>;

/** Flat notes named by their period key. */
export const DEFAULT_NOTE_FORMATS: NoteFormats = {
	day: 'YYYY-MM-DD',
	week: 'GGGG-[W]WW',
	month: 'YYYY-MM',
	quarter: 'YYYY-[Q]Q',
	year: 'YYYY',
};

/** Periods to check a format against: year ends, and weeks where locale weeks drift from ISO weeks. */
const SAMPLES: Record<PeriodKind, string[]> = {
	day: ['2026-01-01', '2026-12-31'],
	week: ['2026-W01', '2026-W50', '2027-W01', '2026-W53', '2027-W52'],
	month: ['2026-01', '2026-12'],
	quarter: ['2026-Q1', '2026-Q4'],
	year: ['2026', '2027'],
};

/** The folder setting as a vault path: no surrounding spaces or leading/trailing slashes ('' is the vault root). */
export function cleanFolder(folder: string): string {
	return folder.trim().replace(/^\/+|\/+$/g, '');
}

function formatOf(formats: NoteFormats, kind: PeriodKind): string {
	return formats[kind]?.trim() || DEFAULT_NOTE_FORMATS[kind];
}

/** First digits (zeros) of the scripts moment writes dates in for some languages: Arabic, Persian, Devanagari... */
const LOCAL_ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xbe6, 0xce6, 0xf20, 0x1040, 0x17e0];

/** `text` with digits of other scripts (`٢٠٢٦`) written as 0-9 (`2026`), so paths match Klaar's keys. */
function asciiDigits(text: string): string {
	return text.replace(/\p{Nd}/gu, (ch) => {
		const code = ch.codePointAt(0) ?? 0;
		const zero = LOCAL_ZEROS.find((z) => code >= z && code <= z + 9);
		return zero === undefined ? ch : String(code - zero);
	});
}

/** A format applied to a period's first day, split into its folder parts and its file name. */
function formatParts(key: string, fmt: string, format: DateFormatter): { dirs: string[]; name: string } | null {
	const period = parsePeriodKey(key);
	if (!period) return null;
	const parts = asciiDigits(format(period.start, fmt))
		.split('/')
		.filter((p) => p.trim() !== '');
	return { dirs: parts.slice(0, -1), name: parts[parts.length - 1] ?? '' };
}

/**
 * Vault path of the note for a period key: `folder`, the folders its kind's format names (formatted on the period's
 * first day, so a week by its Monday), then the key itself as the file name, whatever the format's last part says.
 */
export function periodNotePath(folder: string, key: string, formats: NoteFormats, format: DateFormatter): string {
	const period = parsePeriodKey(key);
	const dirs = period ? (formatParts(key, formatOf(formats, period.kind), format)?.dirs ?? []) : [];
	return [cleanFolder(folder), ...dirs, `${key}.md`].filter((p) => p !== '').join('/');
}

/** The period key when `path` is a period note in `folder` or any folder below it, otherwise null. */
export function periodKeyForPath(path: string, folder: string): string | null {
	const dir = cleanFolder(folder);
	const prefix = dir === '' ? '' : `${dir}/`;
	if (!path.startsWith(prefix) || !path.endsWith('.md')) return null;
	const key = path.slice(path.lastIndexOf('/') + 1, -'.md'.length);
	return parsePeriodKey(key) ? key : null;
}

/** Why `fmt` can't name `kind` notes (its file name part isn't the period key), or null when it can. */
export function formatProblem(kind: PeriodKind, fmt: string, format: DateFormatter): string | null {
	const used = fmt.trim() || DEFAULT_NOTE_FORMATS[kind];
	for (const key of SAMPLES[kind]) {
		const name = formatParts(key, used, format)?.name;
		if (name !== key) return `The file name must look like ${key}, not ${name || 'nothing'}.`;
	}
	return null;
}

/**
 * The week year to suggest (`GGGG`, or `gggg` with locale weeks) when a week format uses the calendar year (`YYYY`),
 * which files week 1 of 2026 (from 29 December 2025) under 2025; null when it doesn't. Only for formats without quarters, months
 * or days: `YYYY/MM/GGGG-[W]WW` files a week by its Monday's calendar month, where `YYYY` is right. Text in [brackets]
 * is left alone.
 */
export function weekYearToken(fmt: string): 'GGGG' | 'gggg' | null {
	const tokens = fmt.replace(/\[[^\]]*\]/g, '');
	if (!/Y/.test(tokens) || /[QMD]/.test(tokens)) return null;
	return /w/.test(tokens) && !/W/.test(tokens) ? 'gggg' : 'GGGG';
}

/** One period kind's settings in Daily notes or Periodic Notes. */
export interface NoteSource {
	kind: PeriodKind;
	folder: string;
	format: string;
	template: string;
}

export interface ImportedNoteSettings {
	folder: string;
	formats: Partial<NoteFormats>;
	templates: Partial<Record<PeriodKind, string>>;
}

/**
 * Klaar's settings from other plugins' ones: the folder all sources share becomes the journal folder, and what's
 * left of each source's folder goes in front of its format as literal text (`[Weekly]/GGGG-[W]WW`). Null for no sources.
 */
export function importNoteSettings(sources: NoteSource[]): ImportedNoteSettings | null {
	if (sources.length === 0) return null;
	const folders = sources.map((s) =>
		cleanFolder(s.folder)
			.split('/')
			.filter((p) => p !== ''),
	);
	const first = folders[0] ?? [];
	let shared = first.length;
	for (const parts of folders) {
		let i = 0;
		while (i < shared && parts[i] === first[i]) i++;
		shared = i;
	}

	const imported: ImportedNoteSettings = { folder: first.slice(0, shared).join('/'), formats: {}, templates: {} };
	sources.forEach((source, i) => {
		const rest = (folders[i] ?? []).slice(shared);
		const fmt = source.format.trim() || DEFAULT_NOTE_FORMATS[source.kind];
		imported.formats[source.kind] = rest.length > 0 ? `[${rest.join('/')}]/${fmt}` : fmt;
		const template = cleanFolder(source.template);
		if (template !== '') imported.templates[source.kind] = /\.md$/i.test(template) ? template : `${template}.md`;
	});
	return imported;
}
