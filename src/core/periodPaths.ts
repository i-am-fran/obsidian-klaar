import type { DateFormatter } from './noteTemplate';
import { addDays, type IsoDate } from './dates';
import { adjacentPeriod, parsePeriodKey, periodOf, type PeriodKind } from './periods';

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
function formatParts(key: string, fmt: string, format: DateFormatter, on?: IsoDate): { dirs: string[]; name: string } | null {
	const period = parsePeriodKey(key);
	if (!period) return null;
	const parts = asciiDigits(format(on ?? period.start, fmt))
		.split('/')
		.filter((p) => p.trim() !== '');
	return { dirs: parts.slice(0, -1), name: parts[parts.length - 1] ?? '' };
}

/**
 * How notes are named. Klaar works with period keys (`2027-W01`, the ISO week) and names notes by them, except week
 * notes, which follow their format like Periodic Notes does: with `gggg-[W]ww` in a locale whose weeks start on Sunday,
 * the week of Monday 4 January 2027 is `2027-W02`. Links in tasks use the same names as the notes.
 */
export interface PeriodNames {
	/** The note name for a period key. */
	nameOf(key: string): string;
	/** The period key a note name stands for, or null when it isn't one. */
	keyOf(name: string): string | null;
}

/** Notes named by their period key: the default week format, and how Klaar read and wrote names before week formats. */
export const ISO_NAMES: PeriodNames = {
	nameOf: (key) => key,
	keyOf: (name) => (parsePeriodKey(name) ? name : null),
};

const WEEK_NAME = /^(\d{4})-W(\d{2})$/;

/** Whether a note name looks like a week, `2027-W02`, whichever way its weeks are counted. */
export function isWeekName(name: string): boolean {
	return WEEK_NAME.test(name);
}

/**
 * How to name week notes after copying a week format that numbers weeks differently from ISO, from what's in the
 * vault. Klaar's `>[[week]]` links and its own week notes are named the ISO way, Periodic Notes' week notes its own
 * way, and a week-shaped name doesn't say which it is. With nothing in the vault, match Periodic Notes; with links
 * but no week notes, keep the links right; with week notes, ask. Names already taken from the format stay that way.
 */
export function weekNamesChoice(found: { weekLinks: number; weekNotes: number; current?: boolean }): 'format' | 'iso' | 'ask' {
	if (found.current) return 'format';
	if (found.weekNotes > 0) return 'ask';
	return found.weekLinks === 0 ? 'format' : 'iso';
}

/** Note names for these formats. Only the week format changes names; the others must name notes by their key. */
export function periodNames(formats: NoteFormats, format: DateFormatter): PeriodNames {
	const fmt = formatOf(formats, 'week');
	const names = new Map<string, string>();
	const keys = new Map<string, string | null>();
	const nameOf = (key: string): string => {
		if (parsePeriodKey(key)?.kind !== 'week') return key;
		let name = names.get(key);
		if (name === undefined) {
			name = formatParts(key, fmt, format)?.name ?? key;
			names.set(key, name);
		}
		return name;
	};
	const keyOf = (name: string): string | null => {
		const m = WEEK_NAME.exec(name);
		if (!m) return ISO_NAMES.keyOf(name);
		let key = keys.get(name);
		if (key === undefined) {
			key = weekKeyForName(name, Number(m[1]), Number(m[2]), nameOf);
			keys.set(name, key);
		}
		return key;
	};
	return { nameOf, keyOf };
}

/**
 * The ISO week a format named `name` (year `year`, week `week`): a week near the one those numbers mean in ISO, a
 * week either side (locale weeks), or a year either side (a calendar year in place of the week's year). Null when no
 * week, or more than one, gets that name.
 */
function weekKeyForName(name: string, year: number, week: number, nameOf: (key: string) => string): string | null {
	const jan4 = `${String(year).padStart(4, '0')}-01-04`;
	const guess = periodOf('week', addDays(periodOf('week', jan4).start, (week - 1) * 7));
	const found = new Set<string>();
	for (const years of [-53, -52, 0, 52, 53]) {
		for (const weeks of [-1, 0, 1]) {
			const key = adjacentPeriod('week', guess, years + weeks).key;
			if (nameOf(key) === name) found.add(key);
		}
	}
	return found.size === 1 ? [...found][0]! : null;
}

/**
 * Vault path of the note for a period key: `folder`, the folders its kind's format names (formatted on the period's
 * first day, so a week by its Monday, or by its first day in the language when week notes are named by their format),
 * then the note's name from `names`: the key itself unless week notes are named by their format.
 */
export function periodNotePath(
	folder: string,
	key: string,
	formats: NoteFormats,
	format: DateFormatter,
	names: PeriodNames = ISO_NAMES,
): string {
	const period = parsePeriodKey(key);
	// Week notes named by their format are filed like Periodic Notes files them: by the day the week starts in the
	// language (Sunday in US English), which can be in the month before the Monday.
	const localStart =
		period?.kind === 'week' && names !== ISO_NAMES && countsLocaleWeeks(formatOf(formats, 'week'))
			? addDays(period.start, -Number(asciiDigits(format(period.start, 'e'))))
			: undefined;
	const dirs = period ? (formatParts(key, formatOf(formats, period.kind), format, localStart)?.dirs ?? []) : [];
	const name = names.nameOf(key);
	return [cleanFolder(folder), ...dirs, `${name}.md`].filter((p) => p !== '').join('/');
}

/** The period key when `path` is a period note in `folder` or any folder below it, otherwise null. */
export function periodKeyForPath(path: string, folder: string, names: PeriodNames = ISO_NAMES): string | null {
	const dir = cleanFolder(folder);
	const prefix = dir === '' ? '' : `${dir}/`;
	if (!path.startsWith(prefix) || !path.endsWith('.md')) return null;
	return names.keyOf(path.slice(path.lastIndexOf('/') + 1, -'.md'.length));
}

/**
 * The first week from `from` (looking a few years ahead) that `fmt` names differently from its ISO key, like
 * `{ key: '2027-W01', name: '2027-W02' }` for `gggg-[W]ww` where weeks start on Sunday. Null when it names them all by ISO.
 */
export function weekDrift(fmt: string, format: DateFormatter, from: string): { key: string; name: string } | null {
	const names = periodNames({ ...DEFAULT_NOTE_FORMATS, week: fmt }, format);
	let week = parsePeriodKey(from);
	for (let i = 0; week && i < 5 * 53; i++) {
		const name = names.nameOf(week.key);
		if (name !== week.key) return { key: week.key, name };
		week = adjacentPeriod('week', week, 1);
	}
	return null;
}

/** Weeks a week format must name apart and read back: a few years, with weeks 53 and the turns of the year. */
const WEEK_CHECK = { from: '2018-W01', until: '2032-01-01' };

/**
 * Why `fmt` can't name `kind` notes, or null when it can. Days, months, quarters and years must be named by their key.
 * A week needs a week-shaped name that tells the weeks apart and reads back to the same week: `gggg-[W]ww` does,
 * `YYYY-[W]WW` doesn't, as it gives the first weeks of 2018 and 2019 the same name.
 */
export function formatProblem(kind: PeriodKind, fmt: string, format: DateFormatter, today?: IsoDate): string | null {
	const used = fmt.trim() || DEFAULT_NOTE_FORMATS[kind];
	for (const key of SAMPLES[kind]) {
		const name = formatParts(key, used, format)?.name ?? '';
		const fits = kind === 'week' ? WEEK_NAME.test(name) : name === key;
		if (!fits) return `The file name must look like ${key}, not ${name || 'nothing'}.`;
	}
	if (kind === 'week') return weekFormatProblem(used, format, today);
	return null;
}

/** Two weeks a format gives the same name, by their Mondays. */
interface WeekClash {
	name: string;
	first: IsoDate;
	second: IsoDate;
}

/**
 * Why a week format can't name week notes: a name that isn't week-shaped, or two weeks sharing one (told by the
 * clash nearest to `today`, or the first one without it), or a name that doesn't read back to its week.
 */
function weekFormatProblem(fmt: string, format: DateFormatter, today?: IsoDate): string | null {
	const names = periodNames({ ...DEFAULT_NOTE_FORMATS, week: fmt }, format);
	const seen = new Map<string, IsoDate>();
	const clashes: WeekClash[] = [];
	let unreadable: string | null = null;
	let week = parsePeriodKey(WEEK_CHECK.from);
	while (week && week.start < WEEK_CHECK.until) {
		const name = names.nameOf(week.key);
		if (!WEEK_NAME.test(name)) return `The file name must look like ${week.key}, not ${name || 'nothing'}.`;
		const earlier = seen.get(name);
		if (earlier) clashes.push({ name, first: earlier, second: week.start });
		else if (names.keyOf(name) !== week.key) unreadable ??= name;
		seen.set(name, week.start);
		week = adjacentPeriod('week', week, 1);
	}
	const distance = (c: WeekClash) => (today ? Math.abs(Number(c.second.slice(0, 4)) - Number(today.slice(0, 4))) : 0);
	const clash = [...clashes].sort((a, b) => distance(a) - distance(b))[0];
	if (clash) {
		const day = (d: IsoDate) => asciiDigits(format(d, 'D MMMM YYYY'));
		return `Two weeks would both be named ${clash.name}: the weeks of ${day(clash.first)} and ${day(clash.second)}.`;
	}
	return unreadable ? `Klaar can't read ${unreadable} back as a week.` : null;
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

/**
 * A week format with its calendar year (`YYYY`) swapped for the week's year (`GGGG`, or `gggg` with locale weeks), or
 * null when it doesn't need it. Only for formats without quarters, months or days: `YYYY/MM/GGGG-[W]WW` files a week by
 * its Monday's calendar month, where `YYYY` is right. Text in [brackets] is left alone.
 */
export function weekYearFix(fmt: string): string | null {
	const token = weekYearToken(fmt);
	if (!token) return null;
	return fmt
		.split(/(\[[^\]]*\])/)
		.map((p) => (p.startsWith('[') ? p : p.replace(/Y/g, token[0] ?? 'G')))
		.join('');
}

/** The week year `weekYearFix` writes for `fmt` (`GGGG`, or `gggg` with locale weeks), or null when it needs no fix. */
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

/** Whether a week format counts weeks the way the language does (`gggg`, `ww`) rather than the ISO way (`GGGG`, `WW`). */
function countsLocaleWeeks(fmt: string): boolean {
	const tokens = fmt.replace(/\[[^\]]*\]/g, '');
	return /[gw]/.test(tokens) && !/[GW]/.test(tokens);
}
