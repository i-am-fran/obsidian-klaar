import { compareDeadline, parsePeriodKey, type Period } from './periods';
import { isInProgress, meaningOf, type TagRule } from './tagRules';
import { tagsOf } from './taskFields';
import { ISO_NAMES, type PeriodNames } from './periodPaths';
import { fenceAfter, indentWidth, parseTaskLine, taskBlockEnd, type MarkerSettings, type ParsedLine } from './taskLine';

export interface SortOptions {
	markers: MarkerSettings;
	rules: TagRule[];
	/** `[/]` means in progress; off, it reads as open. */
	slashInProgress: boolean;
	/** How schedule links name periods; ISO keys when left out. */
	names?: PeriodNames;
}

/** Lower comes first: in progress, next, open, someday, question, idea, done, cancelled; priority orders the open and parked groups. */
function rank(parsed: ParsedLine, options: SortOptions): number {
	if (parsed.cancelled) return 70;
	if (parsed.checked) return 60;
	const meaning = meaningOf(tagsOf(parsed.text), options.rules);
	const byPriority = 3 - meaning.priority;
	if (parsed.idea) return 50 + byPriority;
	if (parsed.question) return 40 + byPriority;
	if (parsed.someday) return 30 + byPriority;
	if (isInProgress(parsed, meaning, options.slashInProgress)) return byPriority;
	if (parsed.next) return 10 + byPriority;
	return 20 + byPriority;
}

interface SortBlock {
	rank: number;
	date: Period | null;
	lines: string[];
}

/** The schedule's period for the groups priority orders; null for done and cancelled tasks and when undated. */
function dateOf(parsed: ParsedLine): Period | null {
	if (parsed.checked || parsed.cancelled || parsed.scheduleKey === null) return null;
	return parsePeriodKey(parsed.scheduleKey);
}

/** By rank, then earliest deadline (`compareDeadline`), undated last. */
function compareBlocks(a: SortBlock, b: SortBlock): number {
	if (a.rank !== b.rank) return a.rank - b.rank;
	if (a.date && b.date) return compareDeadline(a.date, b.date);
	return a.date ? -1 : b.date ? 1 : 0;
}

/** The groups `sortTaskLists` orders tasks into, first to last, for telling the user; markers turned off are left out. */
export function sortOrderLabels(markers: MarkerSettings): string[] {
	return [
		'in progress',
		...(markers.next ? ['next'] : []),
		'to do',
		...(markers.someday ? ['someday'] : []),
		...(markers.question ? ['questions'] : []),
		...(markers.idea ? ['ideas'] : []),
		'done',
		'cancelled',
	];
}

/**
 * The note's lines with each list of top-level tasks put in order (see `rank`), then by schedule date, subtasks moving with their task and ties
 * keeping their place. A list is a run of top-level tasks with nothing between them, so headings, blank lines, plain
 * bullets, text and code blocks all end one. Null when every list is already in order.
 */
export function sortTaskLists(lines: string[], options: SortOptions): string[] | null {
	const out: string[] = [];
	let list: SortBlock[] = [];
	const flush = (sort: boolean) => {
		const ordered = sort ? [...list].sort(compareBlocks) : list;
		out.push(...ordered.flatMap((block) => block.lines));
		list = [];
	};
	let fence: string | null = null;
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i] as string;
		const parsed = fence === null && indentWidth(line) === 0 ? parseTaskLine(line, options.markers, options.names ?? ISO_NAMES) : null;
		if (parsed) {
			const end = taskBlockEnd(lines, i);
			const block = lines.slice(i, end);
			list.push({ rank: rank(parsed, options), date: dateOf(parsed), lines: block });
			i = end - 1;
			fence = block.reduce(fenceAfter, null);
			// A block that leaves a code block open (a blank line inside a subtask's code) ends its list unsorted, so
			// nothing moves into the code.
			if (fence !== null) flush(false);
			continue;
		}
		flush(true);
		fence = fenceAfter(fence, line);
		out.push(line);
	}
	flush(true);
	return out.every((line, i) => line === lines[i]) ? null : out;
}
