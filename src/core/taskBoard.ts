import type { IsoDate } from './dates';
import { periodOf } from './periods';
import type { EnabledPeriods } from './periods';
import { isOpen, isOverdue, taskPeriod } from './query';
import { canMarkInProgress, priorityLevels, setInProgress, setPriorityTag } from './tagRules';
import type { TagRule } from './tagRules';
import { ALL_MARKERS, addTag, parseTaskLine, removeTags, reopenTask, setChecked, setOpenMarker, setSchedule } from './taskLine';
import type { MarkerSettings, Priority } from './taskLine';
import { groupSorted, matchesWhen } from './taskTable';
import type { GroupKey } from './taskTable';
import type { TaskGroup } from './query';
import type { TaskRef } from './tasks';

export type BoardBy = 'status' | 'priority' | 'date';
type FixedColumnId =
	| 'todo'
	| 'next'
	| 'in-progress'
	| 'someday'
	| 'question'
	| 'idea'
	| 'done'
	| 'high'
	| 'medium'
	| 'low'
	| 'none'
	| 'overdue'
	| 'today'
	| 'this-week'
	| 'later'
	| 'undated';
/** A fixed column, or `tag:<tag>` for one of the view's tag columns (tag in lower case, no `#`). */
export type ColumnId = FixedColumnId | `tag:${string}`;

export interface BoardColumn {
	id: ColumnId;
	label: string;
	tasks: TaskRef[];
}

/** What the Task board toolbar shows, saved per view. */
export interface BoardState {
	by: BoardBy;
	showDone: boolean;
	columnWidth: number;
	/** What splits the board into rows; never what the columns already show. */
	rows: GroupKey;
}

/** Config keys the board saves under; prefixed so they never clash with Bases' own keys. */
export const BOARD_KEYS = {
	by: 'klaarBoardBy',
	showDone: 'klaarShowDone',
	columnWidth: 'klaarColumnWidth',
	rows: 'klaarBoardRows',
} as const;

export const DEFAULT_BOARD_STATE: BoardState = { by: 'status', showDone: true, columnWidth: 280, rows: 'none' };

/** Names for each board kind, for the Columns pickers. */
export const BOARD_BY_LABELS: Record<BoardBy, string> = { status: 'Status', priority: 'Priority', date: 'Date' };

const BOARD_BYS: BoardBy[] = ['status', 'priority', 'date'];

const ROW_LABELS: Record<GroupKey, string> = { none: 'No rows', date: 'Date', note: 'Note', priority: 'Priority', tag: 'Tag' };

/** The Rows picker's choices for a board, leaving out what its columns show. */
export function rowOptions(by: BoardBy): Partial<Record<GroupKey, string>> {
	return Object.fromEntries(Object.entries(ROW_LABELS).filter(([key]) => key !== by));
}
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

const LABELS: Record<FixedColumnId, string> = {
	todo: 'To do',
	next: 'Next',
	'in-progress': 'In progress',
	someday: 'Someday',
	question: 'Question',
	idea: 'Idea',
	done: 'Done',
	high: 'High',
	medium: 'Medium',
	low: 'Low',
	none: 'No priority',
	overdue: 'Overdue',
	today: 'Today',
	'this-week': 'This week',
	later: 'Later',
	undated: 'Undated',
};

const PRIORITY_IDS: Partial<Record<Priority, FixedColumnId>> = { 3: 'high', 2: 'medium', 1: 'low' };
const PRIORITY_OF_ID: Partial<Record<ColumnId, Priority>> = { high: 3, medium: 2, low: 1, none: 0 };

/** Config key for one tag's column switch on a board; per tag, so each view turns its own on. */
export function tagColumnKey(tag: string): string {
	return `klaarTagColumn.${tag.toLowerCase()}`;
}

/** Tags a board can show as columns: those with the plain Tag role, in settings order, as written, no blanks or repeats (ignoring case). */
export function columnableTags(rules: TagRule[]): string[] {
	const tags: string[] = [];
	for (const r of rules) {
		if (r.role === 'label' && r.tag !== '' && !tags.some((t) => t.toLowerCase() === r.tag.toLowerCase())) tags.push(r.tag);
	}
	return tags;
}

/** The tags whose column switch is on in this view, in settings order. */
export function enabledTagColumns(get: (key: string) => unknown, rules: TagRule[]): string[] {
	return columnableTags(rules).filter((tag) => get(tagColumnKey(tag)) === true);
}

/** Reads saved board choices; anything unusable falls back to the default, and the width is kept within 200-480. */
export function readBoardState(get: (key: string) => unknown): BoardState {
	const d = DEFAULT_BOARD_STATE;
	const by = BOARD_BYS.find((b) => b === get(BOARD_KEYS.by));
	const showDone = get(BOARD_KEYS.showDone);
	const width = get(BOARD_KEYS.columnWidth);
	const rows = (Object.keys(rowOptions(by ?? d.by)) as GroupKey[]).find((r) => r === get(BOARD_KEYS.rows));
	return {
		by: by ?? d.by,
		showDone: typeof showDone === 'boolean' ? showDone : d.showDone,
		columnWidth: typeof width === 'number' && Number.isFinite(width) ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width)) : d.columnWidth,
		rows: rows ?? d.rows,
	};
}

const TAG_PREFIX = 'tag:';

function column(id: FixedColumnId, tasks: TaskRef[]): BoardColumn {
	return { id, label: LABELS[id], tasks };
}

/** The first of `tagColumns` (lower case) among the task's tags, if any. */
function columnTagOf(t: TaskRef, tagColumns: string[]): string | undefined {
	const tags = new Set(t.tags.map((tag) => tag.replace(/^#/, '').toLowerCase()));
	return tagColumns.map((tag) => tag.toLowerCase()).find((tag) => tags.has(tag));
}

function dateBucket(t: TaskRef, today: IsoDate): ColumnId {
	if (isOverdue(t, today)) return 'overdue';
	if (t.scheduleKey === today) return 'today';
	if (matchesWhen(t, 'this-week', today)) return 'this-week';
	return taskPeriod(t) === null ? 'undated' : 'later';
}

/**
 * The board's columns in display order, empty ones included so they can take drops. Cancelled tasks never show, and
 * someday, question and idea tasks only in their own column. `useMarker`: `[/]` means in progress; `markers`: whether `[>]`,
 * `[<]`, `[?]` and `[I]` are in use.
 * `tagColumns`: the view's tags that get a column each on the status board, after In progress; an open task with one goes
 * there (the first listed wins) rather than To do, Next or In progress.
 */
export function boardColumns(
	tasks: TaskRef[],
	by: BoardBy,
	today: IsoDate,
	rules: TagRule[],
	showDone: boolean,
	useMarker: boolean,
	markers: MarkerSettings = ALL_MARKERS,
	tagColumns: string[] = [],
): BoardColumn[] {
	switch (by) {
		case 'status': {
			const hasInProgress = canMarkInProgress(rules, useMarker);
			const tagged = new Map(tasks.filter(isOpen).map((t) => [t, columnTagOf(t, tagColumns)] as const));
			const inTagColumn = (t: TaskRef) => tagged.get(t) !== undefined;
			// A task both next and tagged in progress goes under In progress: work already started.
			const inProgress = (t: TaskRef) => hasInProgress && t.inProgress && !inTagColumn(t);
			const next = (t: TaskRef) => markers.next && t.next && !inProgress(t) && !inTagColumn(t);
			const columns = [
				column(
					'todo',
					tasks.filter((t) => isOpen(t) && !inProgress(t) && !next(t) && !inTagColumn(t)),
				),
			];
			if (markers.next)
				columns.push(
					column(
						'next',
						tasks.filter((t) => isOpen(t) && next(t)),
					),
				);
			if (hasInProgress)
				columns.push(
					column(
						'in-progress',
						tasks.filter((t) => isOpen(t) && inProgress(t)),
					),
				);
			for (const tag of tagColumns) {
				const key = tag.toLowerCase();
				columns.push({
					id: `${TAG_PREFIX}${key}`,
					label: tag.charAt(0).toUpperCase() + tag.slice(1),
					tasks: tasks.filter((t) => tagged.get(t) === key),
				});
			}
			if (markers.someday)
				columns.push(
					column(
						'someday',
						tasks.filter((t) => t.someday),
					),
				);
			if (markers.question)
				columns.push(
					column(
						'question',
						tasks.filter((t) => t.question),
					),
				);
			if (markers.idea)
				columns.push(
					column(
						'idea',
						tasks.filter((t) => t.idea),
					),
				);
			if (showDone)
				columns.push(
					column(
						'done',
						tasks.filter((t) => t.checked),
					),
				);
			return columns;
		}
		case 'priority': {
			const open = tasks.filter(isOpen);
			const levels = priorityLevels(rules).flatMap((level) => {
				const id = PRIORITY_IDS[level];
				return id
					? [
							column(
								id,
								open.filter((t) => t.priority === level),
							),
						]
					: [];
			});
			return [
				...levels,
				column(
					'none',
					open.filter((t) => t.priority === 0),
				),
			];
		}
		case 'date': {
			const open = tasks.filter(isOpen);
			const ids: FixedColumnId[] = ['overdue', 'today', 'this-week', 'later', 'undated'];
			return ids.map((id) =>
				column(
					id,
					open.filter((t) => dateBucket(t, today) === id),
				),
			);
		}
	}
}

/**
 * The board's rows, each drawn with every column. Rows only sort cards for looking: a drop changes the column, never
 * the row. A task with several tags is in each tag's row. With no tasks there is still one row, so columns take drops.
 */
export function boardRows(sorted: TaskRef[], rows: GroupKey, noteName: (path: string) => string): TaskGroup[] {
	const groups = rows === 'none' ? [] : groupSorted(sorted, rows, false, noteName);
	return groups.length > 0 ? groups : [{ label: '', key: null, tasks: sorted }];
}

export type DropAction = 'rewrite' | 'pick' | 'none';

/** What dropping a card on a column does: rewrite the line, ask for a date, or nothing. */
export function dropAction(by: BoardBy, id: ColumnId, enabled: EnabledPeriods): DropAction {
	if (by !== 'date') return 'rewrite';
	switch (id) {
		case 'overdue':
			return 'none';
		case 'today':
			return enabled.day ? 'rewrite' : 'pick';
		case 'this-week':
			return enabled.week ? 'rewrite' : 'pick';
		case 'undated':
			return 'rewrite';
		default:
			return 'pick';
	}
}

/** The task line after its card is dropped on a column. Columns that need a date picker leave the line unchanged. */
export function rewriteForColumn(
	line: string,
	by: BoardBy,
	id: ColumnId,
	ctx: { today: IsoDate; rules: TagRule[]; stampDone: boolean; useMarker: boolean; tagColumns?: string[] },
): string {
	const { today, rules, stampDone, useMarker, tagColumns = [] } = ctx;
	if (by === 'priority') {
		const level = PRIORITY_OF_ID[id];
		return level === undefined ? line : setPriorityTag(line, level, rules);
	}
	if (by === 'date') {
		if (id === 'today') return setSchedule(line, today);
		if (id === 'this-week') return setSchedule(line, periodOf('week', today).key);
		if (id === 'undated') return setSchedule(line, null);
		return line;
	}
	// Every status column drops the view's tag-column tags, so the card leaves its tag column.
	const untagged = tagColumns.length > 0 ? removeTags(line, tagColumns) : line;
	const clear = (l: string) => setInProgress(l, false, rules, useMarker);
	if (id.startsWith(TAG_PREFIX)) {
		const tag = tagColumns.find((t) => t.toLowerCase() === id.slice(TAG_PREFIX.length));
		return tag === undefined ? line : addTag(setOpenMarker(clear(reopenTask(untagged)), ' '), tag);
	}
	switch (id) {
		case 'done': {
			const cleared = clear(untagged);
			return parseTaskLine(cleared)?.checked ? cleared : setChecked(cleared, true, today, stampDone);
		}
		case 'todo':
			return setOpenMarker(clear(reopenTask(untagged)), ' ');
		case 'next':
			return setOpenMarker(clear(reopenTask(untagged)), '>');
		case 'someday':
			return setOpenMarker(clear(reopenTask(untagged)), '<');
		case 'question':
			return setOpenMarker(clear(reopenTask(untagged)), '?');
		case 'idea':
			return setOpenMarker(clear(reopenTask(untagged)), 'I');
		case 'in-progress':
			return setInProgress(untagged, true, rules, useMarker);
		default:
			return line;
	}
}

/** Cards a column draws before asking; keeps a board over thousands of done tasks quick to redraw. */
export const CARD_LIMIT = 100;

/** The cards a column draws, and how many more it holds; an expanded column draws them all. */
export function visibleCards(tasks: TaskRef[], expanded: boolean, limit = CARD_LIMIT): { shown: TaskRef[]; hidden: number } {
	if (expanded || tasks.length <= limit) return { shown: tasks, hidden: 0 };
	return { shown: tasks.slice(0, limit), hidden: tasks.length - limit };
}
