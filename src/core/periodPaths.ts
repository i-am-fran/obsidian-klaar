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
 * How notes are named. Klaar works with period keys (`2026-12-18`, `2026-W51`) and names each note by the file name
 * part of its kind's format: with `DD-MM-YYYY`, the note for `2026-12-18` is `18-12-2026`. Links in tasks use the same
 * names as the notes.
 */
export interface PeriodNames {
	/** The note name for a period key. */
	nameOf(key: string): string;
	/** The period key a note name stands for, or null when it isn't one. */
	keyOf(name: string): string | null;
}

/** Notes named by their period key: the default formats, and how Klaar read and wrote names before name formats. */
export const ISO_NAMES: PeriodNames = {
	nameOf: (key) => key,
	keyOf: (name) => (parsePeriodKey(name) ? name : null),
};

/** A format letter group a file name can use. */
type NameToken = 'YYYY' | 'GGGG' | 'MM' | 'DD' | 'WW' | 'Q';

/** One piece of a file name pattern: a part of the period, or text kept as written. */
type NamePart = { token: NameToken } | { text: string };

/** The letters each kind's file name needs, once each: the ones that point to one period, in ISO terms. */
const NAME_TOKENS: Record<PeriodKind, NameToken[]> = {
	day: ['YYYY', 'MM', 'DD'],
	week: ['GGGG', 'WW'],
	month: ['YYYY', 'MM'],
	quarter: ['YYYY', 'Q'],
	year: ['YYYY'],
};

/** The order kinds are read in: when two formats would read the same name, the earlier kind keeps it. */
const KIND_ORDER: PeriodKind[] = ['day', 'week', 'month', 'quarter', 'year'];

/** What a kind is called in messages about its format. */
const KIND_FORMAT: Record<PeriodKind, string> = { day: 'daily', week: 'weekly', month: 'monthly', quarter: 'quarterly', year: 'yearly' };

/** A key per kind whose parts all differ, so a name that swaps them shows it. */
const SAMPLE_KEYS: Record<PeriodKind, string> = { day: '2026-03-04', week: '2026-W03', month: '2026-03', quarter: '2026-Q3', year: '2026' };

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

/** `YYYY, MM and DD` from a list of tokens. */
function listOf(tokens: string[]): string {
	return tokens.length < 2 ? (tokens[0] ?? '') : `${tokens.slice(0, -1).join(', ')} and ${tokens[tokens.length - 1]}`;
}

/** The value of each token for a period key. */
function tokenValues(key: string): Partial<Record<NameToken, string>> {
	const period = parsePeriodKey(key);
	switch (period?.kind) {
		case 'day':
			return { YYYY: key.slice(0, 4), MM: key.slice(5, 7), DD: key.slice(8, 10) };
		case 'week':
			return { GGGG: key.slice(0, 4), WW: key.slice(6, 8) };
		case 'month':
			return { YYYY: key.slice(0, 4), MM: key.slice(5, 7) };
		case 'quarter':
			return { YYYY: key.slice(0, 4), Q: key.slice(6) };
		case 'year':
			return { YYYY: key };
		default:
			return {};
	}
}

/** A period's note name from the parts of its kind's format. */
function nameFrom(parts: NamePart[], key: string): string {
	const values = tokenValues(key);
	return parts.map((p) => ('text' in p ? p.text : (values[p.token] ?? ''))).join('');
}

/** The period key from a name's matched parts. */
function keyFrom(kind: PeriodKind, g: Record<string, string | undefined>): string {
	switch (kind) {
		case 'day':
			return `${g.YYYY}-${g.MM}-${g.DD}`;
		case 'week':
			return `${g.GGGG}-W${g.WW}`;
		case 'month':
			return `${g.YYYY}-${g.MM}`;
		case 'quarter':
			return `${g.YYYY}-Q${g.Q}`;
		case 'year':
			return `${g.YYYY}`;
	}
}

/**
 * The file name part of `fmt` split into period parts and text, or why it can't name `kind` notes: it needs its
 * kind's letters once each, other text only as separators or in [brackets], nothing a link or a file name can't hold,
 * and no name that reads as another ISO period.
 */
function nameParts(kind: PeriodKind, fmt: string): NamePart[] | string {
	const allowed = NAME_TOKENS[kind];
	const parts: NamePart[] = [];
	// A run of one letter is one token, so MMMM (a month's name) isn't read as MM twice.
	for (const m of fmt.slice(nameStart(fmt)).matchAll(/\[([^\]]*)\]|(\p{L})\2*|./gu)) {
		const piece = m[0];
		if ((allowed as string[]).includes(piece)) parts.push({ token: piece as NameToken });
		else if (m[1] !== undefined) parts.push({ text: m[1] });
		else if (/\p{L}/u.test(piece)) return `The file name can only use ${listOf(allowed)}. Put other text in [brackets].`;
		else parts.push({ text: piece });
	}
	const count = (token: NameToken) => parts.filter((p) => 'token' in p && p.token === token).length;
	if (allowed.some((t) => count(t) !== 1))
		return allowed.length === 1 ? `The file name needs ${allowed[0]}.` : `The file name needs ${listOf(allowed)}, once each.`;
	const texts = parts.flatMap((p) => ('text' in p ? [p.text] : []));
	if (texts.some((t) => LINK_BREAKERS.test(t))) return "The file name can't contain #, |, ^, : or \\.";
	const key = SAMPLE_KEYS[kind];
	const sample = nameFrom(parts, key);
	if (texts.some((t) => FILE_BREAKERS.test(t)) || sample.startsWith('.'))
		return `The file name can't contain * " < > ? / or start with a dot.`;
	// Notes and links named the ISO way still count, so a name that reads as another ISO period would move them.
	if (sample !== key && parsePeriodKey(sample)) {
		return kind === 'day'
			? `Names like ${sample} would read as another day. Put the month before the day, or the year last.`
			: `Names like ${sample} would read as another period. Change the order or add text in [brackets].`;
	}
	return parts;
}

/** A pattern that reads a name in these parts back, its parts in named groups. */
function namePattern(parts: NamePart[]): RegExp {
	const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const digits: Record<NameToken, string> = { YYYY: '\\d{4}', GGGG: '\\d{4}', MM: '\\d{2}', DD: '\\d{2}', WW: '\\d{2}', Q: '[1-4]' };
	return new RegExp(`^${parts.map((p) => ('text' in p ? escape(p.text) : `(?<${p.token}>${digits[p.token]})`)).join('')}$`, 'i');
}

/** A kind whose names are read with a pattern. */
interface NameRule {
	kind: PeriodKind;
	parts: NamePart[];
	pattern: RegExp;
}

/**
 * Each kind's name rule, or why its format can't name notes (that kind then keeps its keys). A format whose names
 * an earlier kind would also read loses to that kind, so every name stands for one period.
 */
function nameRules(formats: NoteFormats): Record<PeriodKind, NameRule | string> {
	const rules = {} as Record<PeriodKind, NameRule | string>;
	const kept: NameRule[] = [];
	for (const kind of KIND_ORDER) {
		const parts = nameParts(kind, formatOf(formats, kind));
		if (typeof parts === 'string') {
			rules[kind] = parts;
			continue;
		}
		const rule = { kind, parts, pattern: namePattern(parts) };
		const sample = nameFrom(parts, SAMPLE_KEYS[kind]);
		const other = kept.find((k) => k.pattern.test(sample) || rule.pattern.test(nameFrom(k.parts, SAMPLE_KEYS[k.kind])));
		if (other) {
			rules[kind] = `Names like ${sample} would also fit the ${KIND_FORMAT[other.kind]} format. Add text in [brackets] to tell them apart.`;
			continue;
		}
		rules[kind] = rule;
		kept.push(rule);
	}
	return rules;
}

/** Note names for these formats: each kind by the file name part of its format, or by its key when that can't work. */
export function periodNames(formats: NoteFormats): PeriodNames {
	const rules = Object.values(nameRules(formats)).filter((r): r is NameRule => typeof r !== 'string');
	const nameOf = (key: string): string => {
		const kind = parsePeriodKey(key)?.kind;
		const rule = rules.find((r) => r.kind === kind);
		return rule ? nameFrom(rule.parts, key) : key;
	};
	const keyOf = (name: string): string | null => {
		for (const rule of rules) {
			const g = rule.pattern.exec(name)?.groups;
			if (!g) continue;
			const key = keyFrom(rule.kind, g);
			if (parsePeriodKey(key)?.kind === rule.kind) return key;
		}
		// An ISO key still counts, so notes and links made before the format changed do.
		return ISO_NAMES.keyOf(name);
	};
	return { nameOf, keyOf };
}

/**
 * Vault path of the note for a period key: `folder`, the folders its kind's format names (formatted on the period's
 * first day, so a week by its Monday), then the note's name from `names`.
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
 * Why `fmt` can't name `kind` notes, or null when it can: the file name needs its kind's letters (YYYY, MM and DD for
 * a day, GGGG and WW for a week...), and its names can't be ones an earlier kind in `formats` already reads.
 */
export function formatProblem(kind: PeriodKind, fmt: string, formats: NoteFormats = DEFAULT_NOTE_FORMATS): string | null {
	const rule = nameRules({ ...formats, [kind]: fmt })[kind];
	return typeof rule === 'string' ? rule : null;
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
