import type { DateFormatter } from './noteTemplate';
import type { IsoDate } from './dates';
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
export function asciiDigits(text: string): string {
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
 * How notes are named. Klaar works with period keys (`2026-12-18`, `2026-W51`) and names notes by them, except daily
 * notes, which follow the file name part of the daily format: with `DD-MM-YYYY`, the note for `2026-12-18` is
 * `18-12-2026`. Links in tasks use the same names as the notes.
 */
export interface PeriodNames {
	/** The note name for a period key. */
	nameOf(key: string): string;
	/** The period key a note name stands for, or null when it isn't one. */
	keyOf(name: string): string | null;
}

/** Notes named by their period key: the default daily format, and how Klaar read and wrote names before day formats. */
export const ISO_NAMES: PeriodNames = {
	nameOf: (key) => key,
	keyOf: (name) => (parsePeriodKey(name) ? name : null),
};

/** One piece of a daily file name pattern: a date part, or text kept as written. */
type DayPart = { token: 'YYYY' | 'MM' | 'DD' } | { text: string };

/** Characters that would break a `[[link]]` to the note. */
const LINK_BREAKERS = /[#|^:\\[\]]/;
/** Characters a file name can't have on some systems. */
const FILE_BREAKERS = /[*"<>?/]/;

/** Where the file name starts in a format: after its last `/` outside [brackets]. */
function nameStart(fmt: string): number {
	let start = 0;
	for (const m of fmt.matchAll(/\[[^\]]*\]|\//g)) if (m[0] === '/') start = m.index + 1;
	return start;
}

/** A day's note name from the parts of the daily format. */
function dayName(parts: DayPart[], key: string): string {
	const values = { YYYY: key.slice(0, 4), MM: key.slice(5, 7), DD: key.slice(8, 10) };
	return parts.map((p) => ('text' in p ? p.text : values[p.token])).join('');
}

/**
 * The daily format's file name part split into date parts and text, or why it can't name days: it needs YYYY, MM and
 * DD once each, other text only as separators or in [brackets], nothing a link or a file name can't hold, and no name
 * that reads as another ISO date.
 */
function dayParts(fmt: string): DayPart[] | string {
	const name = fmt.slice(nameStart(fmt));
	const parts: DayPart[] = [];
	for (const m of name.matchAll(/\[([^\]]*)\]|YYYY|MM|DD|./gu)) {
		const piece = m[0];
		if (piece === 'YYYY' || piece === 'MM' || piece === 'DD') parts.push({ token: piece });
		else if (m[1] !== undefined) parts.push({ text: m[1] });
		else if (/\p{L}/u.test(piece)) return 'The file name can only use YYYY, MM and DD. Put other text in [brackets].';
		else parts.push({ text: piece });
	}
	const count = (token: string) => parts.filter((p) => 'token' in p && p.token === token).length;
	if (count('YYYY') !== 1 || count('MM') !== 1 || count('DD') !== 1) return 'The file name needs YYYY, MM and DD, once each.';
	const texts = parts.flatMap((p) => ('text' in p ? [p.text] : []));
	if (texts.some((t) => LINK_BREAKERS.test(t))) return "The file name can't contain #, |, ^, : or \\.";
	const sample = dayName(parts, '2026-03-04');
	if (texts.some((t) => FILE_BREAKERS.test(t)) || sample.startsWith('.'))
		return `The file name can't contain * " < > ? / or start with a dot.`;
	// Notes and links named the ISO way still count, so a name that reads as another ISO date would move them.
	if (sample !== '2026-03-04' && parsePeriodKey(sample)) {
		return `Names like ${sample} would read as another day. Put the month before the day, or the year last.`;
	}
	return parts;
}

/** Note names for these formats: days by the daily format's file name part, every other period by its key. */
export function periodNames(formats: NoteFormats): PeriodNames {
	const parts = dayParts(formatOf(formats, 'day'));
	if (typeof parts === 'string') return ISO_NAMES;
	const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const pattern = new RegExp(
		`^${parts.map((p) => ('text' in p ? escape(p.text) : `(?<${p.token[0]}>\\d{${p.token.length}})`)).join('')}$`,
		'i',
	);
	const nameOf = (key: string): string => (parsePeriodKey(key)?.kind === 'day' ? dayName(parts, key) : key);
	const keyOf = (name: string): string | null => {
		const g = pattern.exec(name)?.groups;
		const key = g ? `${g.Y}-${g.M}-${g.D}` : null;
		// A name in the format wins; otherwise an ISO key still counts, so notes and links made before the format changed do.
		if (key !== null && parsePeriodKey(key)?.kind === 'day') return key;
		return ISO_NAMES.keyOf(name);
	};
	return { nameOf, keyOf };
}

/**
 * Vault path of the note for a period key: `folder`, the folders its kind's format names (formatted on the period's
 * first day, so a week by its Monday), then the note's name from `names`: the key, or for a day its formatted name.
 */
export function periodNotePath(
	folder: string,
	key: string,
	formats: NoteFormats,
	format: DateFormatter,
	names: PeriodNames = ISO_NAMES,
): string {
	const period = parsePeriodKey(key);
	const dirs = period ? (formatParts(key, formatOf(formats, period.kind), format)?.dirs ?? []) : [];
	return [cleanFolder(folder), ...dirs, `${names.nameOf(key)}.md`].filter((p) => p !== '').join('/');
}

/** The period key when `path` is a period note in `folder` or any folder below it, otherwise null. */
export function periodKeyForPath(path: string, folder: string, names: PeriodNames = ISO_NAMES): string | null {
	const dir = cleanFolder(folder);
	const prefix = dir === '' ? '' : `${dir}/`;
	if (!path.startsWith(prefix) || !path.endsWith('.md')) return null;
	return names.keyOf(path.slice(path.lastIndexOf('/') + 1, -'.md'.length));
}

/**
 * Why `fmt` can't name `kind` notes, or null when it can. A day's file name needs YYYY, MM and DD (see `dayParts`);
 * weeks, months, quarters and years must be named by their key, so `gggg-[W]ww` and `YYYY-[W]WW` don't work for weeks.
 */
export function formatProblem(kind: PeriodKind, fmt: string, format: DateFormatter): string | null {
	const used = fmt.trim() || DEFAULT_NOTE_FORMATS[kind];
	if (kind === 'day') {
		const parts = dayParts(used);
		return typeof parts === 'string' ? parts : null;
	}
	for (const key of SAMPLES[kind]) {
		const name = formatParts(key, used, format)?.name ?? '';
		if (name !== key) return `The file name must look like ${key}, not ${name || 'nothing'}.`;
	}
	return null;
}

/**
 * The period to show next to today's under a format field, where formats tend to go wrong: the first of next year,
 * or for weeks the nearest week 1 that starts in December (week 1 of 2026 starts on 29 December 2025), where the
 * calendar year (YYYY) and the week's year (GGGG) disagree.
 */
export function yearTurnKey(kind: PeriodKind, today: IsoDate): string {
	const year = Number(today.slice(0, 4));
	switch (kind) {
		case 'day':
			return `${year + 1}-01-01`;
		case 'month':
			return `${year + 1}-01`;
		case 'quarter':
			return `${year + 1}-Q1`;
		case 'year':
			return `${year + 1}`;
		case 'week': {
			const startsInDecember = (y: number) => (parsePeriodKey(`${y}-W01`)?.start ?? '') < `${y}-01-01`;
			for (let distance = 0; distance < 8; distance++) {
				if (startsInDecember(year - distance)) return `${year - distance}-W01`;
				if (startsInDecember(year + distance)) return `${year + distance}-W01`;
			}
			return `${year}-W01`;
		}
	}
}

/** `GGGG` when a week format uses the calendar year (`YYYY`) without quarters, months or days, else null. */
export function weekYearToken(fmt: string): 'GGGG' | null {
	const tokens = fmt.replace(/\[[^\]]*\]/g, '');
	return /Y/.test(tokens) && !/[QMD]/.test(tokens) ? 'GGGG' : null;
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
