import { moment } from 'obsidian';
import { describe, expect, test, vi } from 'vitest';
import { DEFAULT_NOTE_FORMATS, periodNames } from '../../src/core/periodPaths';
import {
	ALL_MARKERS,
	addTag,
	appendBlock,
	addTaskLine,
	isParkedMarker,
	moveDoneToSection,
	prependBlock,
	outdentBlock,
	taskBlockEnd,
	lineSpans,
	parseTaskLine,
	plainLineToTask,
	removeDoneStamp,
	removeTags,
	reopenTask,
	setChecked,
	setInProgressMarker,
	setOpenMarker,
	setSchedule,
	renameScheduleLinks,
	taskMarker,
	toggleCancelled,
	toggleIdea,
	toggleNext,
	toggleQuestion,
	toggleSomeday,
} from '../../src/core/taskLine';

vi.mock('obsidian', async () => ({ moment: (await import('moment')).default }));

/** Week notes named like Periodic Notes' default, `gggg-[W]ww`: ISO 2027-W01 is `2027-W02` in moment's `en` locale. */
const localeWeeks = periodNames({ ...DEFAULT_NOTE_FORMATS, week: 'gggg-[W]ww' }, (d, f) => moment(d).format(f));

describe('addTag with a week name that is not an ISO week', () => {
	test('puts the tag before the link', () => {
		// In US English, ISO 2028-W52 is named 2028-W53, which isn't an ISO week.
		expect(addTag('- [ ] x >[[2028-W53]]', 'high')).toBe('- [ ] x #high >[[2028-W53]]');
	});
});

describe('renameScheduleLinks', () => {
	const iso = periodNames(DEFAULT_NOTE_FORMATS, (d, f) => moment(d).format(f));
	test('rewrites week links in tasks so they keep their week when week names change', () => {
		const text = ['- [ ] Plan >[[2027-W01]]', '  - [x] Sub >[[2027-W05]] (@done [[2027-01-30]])', '- [ ] Day >[[2027-01-04]]'].join('\n');
		const { text: out, count } = renameScheduleLinks(text, iso, localeWeeks);
		expect(out).toBe(
			['- [ ] Plan >[[2027-W02]]', '  - [x] Sub >[[2027-W06]] (@done [[2027-01-30]])', '- [ ] Day >[[2027-01-04]]'].join('\n'),
		);
		expect(count).toBe(2);
		// And back again.
		expect(renameScheduleLinks(out, localeWeeks, iso)).toEqual({ text, count: 2 });
	});
	test('gives a week 53 link the name its format has for that week', () => {
		expect(renameScheduleLinks('- [ ] Wrap up >[[2026-W53]]', iso, localeWeeks).text).toBe('- [ ] Wrap up >[[2027-W01]]');
	});
	test('leaves lines that are not tasks, and links it cannot read, alone', () => {
		const text = 'Notes >[[2027-W01]]\n- [ ] Plan >[[Meeting]]\n- [ ] Plan [[2027-W01]]';
		expect(renameScheduleLinks(text, iso, localeWeeks)).toEqual({ text, count: 0 });
	});
	test('leaves code blocks and tasks with a marker that is off alone', () => {
		const text = ['```', '- [ ] demo >[[2027-W01]]', '```', '- [?] Ask >[[2027-W01]]'].join('\n');
		expect(renameScheduleLinks(text, iso, localeWeeks, { ...ALL_MARKERS, question: false })).toEqual({ text, count: 0 });
		expect(renameScheduleLinks(text, iso, localeWeeks).count).toBe(1);
	});
	test('keeps Windows line endings', () => {
		expect(renameScheduleLinks('- [ ] A >[[2027-W01]]\r\n- [ ] B', iso, localeWeeks).text).toBe('- [ ] A >[[2027-W02]]\r\n- [ ] B');
	});
});

describe('schedule links named by the week format', () => {
	test('reads a link by the note name and gives the ISO week', () => {
		expect(parseTaskLine('- [ ] Plan >[[2027-W02]]', ALL_MARKERS, localeWeeks)?.scheduleKey).toBe('2027-W01');
		expect(lineSpans('- [ ] Plan >[[2027-W02]]', localeWeeks).schedule[0]?.key).toBe('2027-W01');
	});
	test('writes the link with the note name', () => {
		expect(setSchedule('- [ ] Plan', '2027-W01', localeWeeks)).toBe('- [ ] Plan >[[2027-W02]]');
		expect(setSchedule('- [ ] Plan >[[2027-W02]]', '2027-W03', localeWeeks)).toBe('- [ ] Plan >[[2027-W04]]');
	});
});

describe('parseTaskLine', () => {
	test('schedule link must be > plus a valid period', () => {
		expect(parseTaskLine('- [ ] Call Sam >[[2026-10-23]]')!.scheduleKey).toBe('2026-10-23');
		expect(parseTaskLine('- [ ] Plan >[[2026-W43]]')!.scheduleKey).toBe('2026-W43');
		expect(parseTaskLine('- [ ] See [[2026-10-23]]')!.scheduleKey).toBeNull();
		expect(parseTaskLine('- [ ] Read >[[Meeting notes]]')!.scheduleKey).toBeNull();
		expect(parseTaskLine('- [ ] A >[[2026-10-01]] then >[[2026-10-23]]')!.scheduleKey).toBe('2026-10-23');
		expect(parseTaskLine('Just text')).toBeNull();
	});

	test('earlier schedule links are not left in the text', () => {
		expect(parseTaskLine('- [ ] A >[[2026-10-01]] then >[[2026-10-23]]')).toMatchObject({ text: 'A then', scheduleKey: '2026-10-23' });
	});

	test('reads checked state, text and done stamp', () => {
		expect(parseTaskLine('- [ ] Open')).toEqual({
			checked: false,
			cancelled: false,
			inProgress: false,
			next: false,
			someday: false,
			question: false,
			idea: false,
			text: 'Open',
			scheduleKey: null,
			doneDate: null,
		});
		expect(parseTaskLine('  * [x] Done >[[2026-10-23]] (@done [[2026-10-19]])')).toEqual({
			checked: true,
			cancelled: false,
			inProgress: false,
			next: false,
			someday: false,
			question: false,
			idea: false,
			text: 'Done',
			scheduleKey: '2026-10-23',
			doneDate: '2026-10-19',
		});
	});

	test('only x or X is checked; - is cancelled; / is in progress', () => {
		expect(parseTaskLine('- [X] Upper')).toMatchObject({ checked: true, cancelled: false, inProgress: false });
		expect(parseTaskLine('+ [-] Cancelled')).toMatchObject({ checked: false, cancelled: true, inProgress: false });
		expect(parseTaskLine('- [/] Started')).toMatchObject({ checked: false, cancelled: false, inProgress: true });
	});

	test('> is next; < is someday', () => {
		expect(parseTaskLine('- [>] Soon')).toMatchObject({ checked: false, cancelled: false, inProgress: false, next: true, someday: false });
		expect(parseTaskLine('- [<] Later')).toMatchObject({ checked: false, cancelled: false, next: false, someday: true });
	});

	test('a > or < marker that is switched off is not a task', () => {
		expect(parseTaskLine('- [>] Soon', { ...ALL_MARKERS, next: false })).toBeNull();
		expect(parseTaskLine('- [<] Later', { ...ALL_MARKERS, someday: false })).toBeNull();
		expect(parseTaskLine('- [ ] Plain', { next: false, someday: false, question: false, idea: false })).not.toBeNull();
	});

	test('? is a question; I is an idea', () => {
		expect(parseTaskLine('- [?] Why')).toMatchObject({
			checked: false,
			cancelled: false,
			someday: false,
			question: true,
			idea: false,
			text: 'Why',
		});
		expect(parseTaskLine('- [I] Habit view')).toMatchObject({
			checked: false,
			cancelled: false,
			someday: false,
			question: false,
			idea: true,
		});
		expect(parseTaskLine('- [ ] Plain')).toMatchObject({ question: false, idea: false });
	});

	test('a ? or I marker that is switched off is not a task', () => {
		expect(parseTaskLine('- [?] Why', { ...ALL_MARKERS, question: false })).toBeNull();
		expect(parseTaskLine('- [I] Habit view', { ...ALL_MARKERS, idea: false })).toBeNull();
	});

	test('a lower-case i is not an idea', () => {
		expect(parseTaskLine('- [i] Info')).toBeNull();
	});

	test('any other marker is not a task', () => {
		for (const m of ['!', '*', '"', 'i']) expect(parseTaskLine(`- [${m}] Other`)).toBeNull();
	});
});

describe('setSchedule', () => {
	test('replaces the last valid link, or appends', () => {
		expect(setSchedule('- [ ] Plan', '2026-W43')).toBe('- [ ] Plan >[[2026-W43]]');
		expect(setSchedule('- [ ] Plan (@done [[2026-10-19]])', '2026-W43')).toBe('- [ ] Plan >[[2026-W43]] (@done [[2026-10-19]])');
		expect(setSchedule('  - [ ] Nested >[[2026-10-23]]', null)).toBe('  - [ ] Nested');
	});

	test('keeps a single schedule link: earlier valid links are removed', () => {
		expect(setSchedule('- [ ] A >[[2026-10-01]] then >[[2026-10-23]]', '2026-10-24')).toBe('- [ ] A then >[[2026-10-24]]');
		expect(setSchedule('- [ ] >[[2026-10-01]] A >[[2026-10-23]]', '2026-10-24')).toBe('- [ ] A >[[2026-10-24]]');
		expect(setSchedule('- [ ] A >[[2026-10-01]] >[[2026-10-23]]', null)).toBe('- [ ] A');
		expect(setSchedule('- [ ] A >[[Notes]] >[[2026-10-01]] >[[2026-10-23]]', '2026-10-24')).toBe('- [ ] A >[[Notes]] >[[2026-10-24]]');
	});

	test('leaves non-task lines alone and ignores invalid links', () => {
		expect(setSchedule('Just text', '2026-10-23')).toBe('Just text');
		expect(setSchedule('- [ ] Read >[[Meeting notes]]', '2026-10-23')).toBe('- [ ] Read >[[Meeting notes]] >[[2026-10-23]]');
	});
});

describe('setChecked', () => {
	test('done stamp is idempotent', () => {
		const ticked = setChecked('- [ ] Ship it', true, '2026-10-19', true);
		expect(ticked).toBe('- [x] Ship it (@done [[2026-10-19]])');
		expect(setChecked(ticked, true, '2026-10-20', true)).toBe(ticked);
		expect(setChecked(ticked, false, '2026-10-20', true)).toBe('- [ ] Ship it');
		expect(setChecked('- [ ] Ship it', true, '2026-10-19', false)).toBe('- [x] Ship it');
	});

	test('checking any non-x marker sets x; X stays X', () => {
		expect(setChecked('- [/] Started', true, '2026-10-19', false)).toBe('- [x] Started');
		expect(setChecked('- [X] Upper', true, '2026-10-19', true)).toBe('- [X] Upper (@done [[2026-10-19]])');
	});

	test('keeps indentation and marker', () => {
		expect(setChecked('\t* [ ] Nested', true, '2026-10-19', true)).toBe('\t* [x] Nested (@done [[2026-10-19]])');
	});
});

describe('CRLF lines', () => {
	test('parse ignores a trailing \\r', () => {
		expect(parseTaskLine('- [x] Done >[[2026-10-23]] (@done [[2026-10-19]])\r')).toMatchObject({
			text: 'Done',
			scheduleKey: '2026-10-23',
			doneDate: '2026-10-19',
		});
	});
	test('setSchedule keeps the trailing \\r', () => {
		expect(setSchedule('- [ ] Plan\r', '2026-W43')).toBe('- [ ] Plan >[[2026-W43]]\r');
		expect(setSchedule('- [ ] Plan >[[2026-10-23]]\r', '2026-10-24')).toBe('- [ ] Plan >[[2026-10-24]]\r');
		expect(setSchedule('- [ ] Plan >[[2026-10-23]]\r', null)).toBe('- [ ] Plan\r');
		expect(setSchedule('- [ ] Plan (@done [[2026-10-19]])\r', '2026-W43')).toBe('- [ ] Plan >[[2026-W43]] (@done [[2026-10-19]])\r');
	});
	test('setChecked keeps the trailing \\r', () => {
		const ticked = setChecked('- [ ] Ship it\r', true, '2026-10-19', true);
		expect(ticked).toBe('- [x] Ship it (@done [[2026-10-19]])\r');
		expect(setChecked(ticked, true, '2026-10-20', true)).toBe(ticked);
		expect(setChecked(ticked, false, '2026-10-20', true)).toBe('- [ ] Ship it\r');
		expect(setChecked('- [ ] Ship it\r', true, '2026-10-19', false)).toBe('- [x] Ship it\r');
	});
});

describe('removeDoneStamp', () => {
	test('drops the stamp and keeps the marker', () => {
		expect(removeDoneStamp('- [ ] A >[[2026-10-23]] (@done [[2026-10-19]])')).toBe('- [ ] A >[[2026-10-23]]');
		expect(removeDoneStamp('- [/] A (@done [[2026-10-19]])')).toBe('- [/] A');
	});
	test('keeps the trailing \\r', () => {
		expect(removeDoneStamp('- [ ] A (@done [[2026-10-19]])\r')).toBe('- [ ] A\r');
	});
	test('lines without a stamp and non-task lines are unchanged', () => {
		expect(removeDoneStamp('- [ ] A')).toBe('- [ ] A');
		expect(removeDoneStamp('Just text (@done [[2026-10-19]])')).toBe('Just text (@done [[2026-10-19]])');
	});
});

describe('markers are plain text', () => {
	test('!!! and >> stay in the text', () => {
		expect(parseTaskLine('- [ ] >> !! Ship it')).toMatchObject({ text: '>> !! Ship it' });
	});
});

describe('addTag', () => {
	test('goes at the end of the text, before the schedule link and stamp', () => {
		expect(addTag('- [ ] Ship it', 'p1')).toBe('- [ ] Ship it #p1');
		expect(addTag('- [ ] Ship it >[[2026-10-23]]', '#p1')).toBe('- [ ] Ship it #p1 >[[2026-10-23]]');
		expect(addTag('\t* [x] A (@done [[2026-10-19]])\r', 'p1')).toBe('\t* [x] A #p1 (@done [[2026-10-19]])\r');
		expect(addTag('- [ ] ', 'p1')).toBe('- [ ] #p1');
	});
	test('already there (any case) or not a task: unchanged', () => {
		expect(addTag('- [ ] A #P1', 'p1')).toBe('- [ ] A #P1');
		expect(addTag('Just text', 'p1')).toBe('Just text');
	});
});

describe('removeTags', () => {
	test('removes whole tags only, any case, with their space', () => {
		expect(removeTags('- [ ] #p1 A #P1 #p10 #p1/x >[[2026-10-23]]', ['p1'])).toBe('- [ ] A #p10 #p1/x >[[2026-10-23]]');
		expect(removeTags('- [ ] A #p2 #bugs', ['#p2', 'bugs'])).toBe('- [ ] A');
	});
	test('not a task: unchanged', () => {
		expect(removeTags('Just #p1', ['p1'])).toBe('Just #p1');
	});
});

describe('lineSpans', () => {
	test('offsets of valid schedule links and the done stamp', () => {
		const line = '  - [x] A >[[2026-10-23]] see [[Note]] (@done [[2026-10-20]])';
		const spans = lineSpans(line);
		expect(spans.schedule.map((s) => [line.slice(s.from, s.to), s.key])).toEqual([['>[[2026-10-23]]', '2026-10-23']]);
		expect(spans.done && [line.slice(spans.done.from, spans.done.to), spans.done.date]).toEqual(['(@done [[2026-10-20]])', '2026-10-20']);
	});
	test('every valid schedule link counts; no stamp gives null', () => {
		const line = '- [ ] A >[[2026-10-01]] then >[[2026-W43]] >[[Meeting]]';
		expect(lineSpans(line).schedule.map((s) => line.slice(s.from, s.to))).toEqual(['>[[2026-10-01]]', '>[[2026-W43]]']);
		expect(lineSpans(line).done).toBeNull();
	});
	test('non-task lines have none', () => {
		expect(lineSpans('Just >[[2026-10-23]]')).toEqual({ schedule: [], done: null });
	});
});

describe('unknown markers are left alone', () => {
	test('rewrites return the line unchanged', () => {
		expect(setSchedule('- [!] A', '2026-10-23')).toBe('- [!] A');
		expect(setChecked('- [!] A', true, '2026-10-21', true)).toBe('- [!] A');
		expect(addTag('- [!] A', 'p1')).toBe('- [!] A');
		expect(lineSpans('- [!] A >[[2026-10-23]]')).toEqual({ schedule: [], done: null });
	});
});

describe('question and idea markers', () => {
	test('ticking writes [x]; unticking gives [ ]', () => {
		expect(setChecked('- [?] A', true, '2026-10-21', true)).toBe('- [x] A (@done [[2026-10-21]])');
		expect(setChecked('- [I] A', true, '2026-10-21', false)).toBe('- [x] A');
		expect(setChecked('- [x] A (@done [[2026-10-21]])', false, '2026-10-21', true)).toBe('- [ ] A');
	});
	test('reopenTask turns them into [ ]', () => {
		expect(reopenTask('- [?] A')).toBe('- [ ] A');
		expect(reopenTask('- [I] A')).toBe('- [ ] A');
	});
	test('setOpenMarker swaps to and from them', () => {
		expect(setOpenMarker('- [ ] A', '?')).toBe('- [?] A');
		expect(setOpenMarker('- [<] A', 'I')).toBe('- [I] A');
		expect(setOpenMarker('- [?] A', '>')).toBe('- [>] A');
		expect(setOpenMarker('- [x] A', '?')).toBe('- [x] A');
	});
	test('rewrites keep the marker', () => {
		expect(setSchedule('- [?] A', '2026-10-23')).toBe('- [?] A >[[2026-10-23]]');
		expect(toggleSomeday('- [I] A')).toBe('- [<] A');
		expect(toggleCancelled('- [?] A')).toBe('- [-] A');
	});
	test('plainLineToTask turns a bullet or plain text into a question or idea', () => {
		expect(plainLineToTask('- A', '?')).toBe('- [?] A');
		expect(plainLineToTask('\t* A', 'I')).toBe('\t* [I] A');
		expect(plainLineToTask('A thought', 'I')).toBe('- [I] A thought');
		expect(plainLineToTask('  A thought\r', '?')).toBe('  - [?] A thought\r');
		expect(plainLineToTask('#tag first', '?')).toBe('- [?] #tag first');
	});
	test('plainLineToTask leaves other lines alone', () => {
		for (const line of ['', '   ', '## Heading', '> quote', '| a | b |', '```', '---', '1. A', '- [!] A', '- [I] A', '- [ ] A']) {
			expect(plainLineToTask(line, '?')).toBeNull();
		}
	});
	test('isParked: someday, question and idea, when in use', () => {
		expect(isParkedMarker('<', ALL_MARKERS)).toBe(true);
		expect(isParkedMarker('?', ALL_MARKERS)).toBe(true);
		expect(isParkedMarker('I', ALL_MARKERS)).toBe(true);
		expect(isParkedMarker('?', { ...ALL_MARKERS, question: false })).toBe(false);
		expect(isParkedMarker(' ', ALL_MARKERS)).toBe(false);
		expect(isParkedMarker('>', ALL_MARKERS)).toBe(false);
	});
});

describe('next and someday markers', () => {
	test('toggleNext switches [ ] and [>]', () => {
		expect(toggleNext('- [ ] A')).toBe('- [>] A');
		expect(toggleNext('- [>] A')).toBe('- [ ] A');
	});
	test('toggleNext from any other state gives [>]', () => {
		expect(toggleNext('- [/] A')).toBe('- [>] A');
		expect(toggleNext('- [<] A')).toBe('- [>] A');
		expect(toggleNext('- [-] A')).toBe('- [>] A');
		expect(toggleNext('- [x] A >[[2026-10-21]] (@done [[2026-10-21]])')).toBe('- [>] A >[[2026-10-21]]');
	});
	test('toggleSomeday switches [ ] and [<]', () => {
		expect(toggleSomeday('- [ ] A')).toBe('- [<] A');
		expect(toggleSomeday('- [<] A')).toBe('- [ ] A');
		expect(toggleSomeday('- [>] A\r')).toBe('- [<] A\r');
		expect(toggleSomeday('- [X] A (@done [[2026-10-21]])')).toBe('- [<] A');
	});
	test('toggleQuestion switches [ ] and [?]', () => {
		expect(toggleQuestion('- [ ] A')).toBe('- [?] A');
		expect(toggleQuestion('- [?] A')).toBe('- [ ] A');
		expect(toggleQuestion('- [I] A')).toBe('- [?] A');
		expect(toggleQuestion('- [x] A (@done [[2026-10-21]])')).toBe('- [?] A');
	});
	test('toggleIdea switches [ ] and [I]', () => {
		expect(toggleIdea('- [ ] A')).toBe('- [I] A');
		expect(toggleIdea('- [I] A')).toBe('- [ ] A');
		expect(toggleIdea('- [<] A\r')).toBe('- [I] A\r');
		expect(toggleIdea('- [-] A')).toBe('- [I] A');
	});
	test('toggles leave non-task lines alone', () => {
		expect(toggleNext('- [!] A')).toBe('- [!] A');
		expect(toggleSomeday('Text')).toBe('Text');
	});
	test('reopenTask turns someday into [ ] and leaves next alone', () => {
		expect(reopenTask('- [<] A')).toBe('- [ ] A');
		expect(reopenTask('- [>] A')).toBe('- [>] A');
	});
	test('setOpenMarker only swaps unfinished markers', () => {
		expect(setOpenMarker('- [/] A', '<')).toBe('- [<] A');
		expect(setOpenMarker('- [x] A', '>')).toBe('- [x] A');
	});
	test('setInProgressMarker off leaves [>] and [<] alone', () => {
		expect(setInProgressMarker('- [>] A', false)).toBe('- [>] A');
		expect(setInProgressMarker('- [<] A', true)).toBe('- [/] A');
	});
	test('ticking [>] or [<] gives [x]', () => {
		expect(setChecked('- [>] A', true, '2026-10-21', false)).toBe('- [x] A');
		expect(setChecked('- [<] A', true, '2026-10-21', false)).toBe('- [x] A');
	});
});

describe('in progress marker', () => {
	test('ticking [/] gives [x] and the stamp', () => {
		expect(setChecked('- [/] A', true, '2026-10-21', true)).toBe('- [x] A (@done [[2026-10-21]])');
	});
	test('setInProgressMarker turns an open task on and off', () => {
		expect(setInProgressMarker('- [ ] A', true)).toBe('- [/] A');
		expect(setInProgressMarker('- [/] A', true)).toBe('- [/] A');
		expect(setInProgressMarker('- [/] A', false)).toBe('- [ ] A');
		expect(setInProgressMarker('- [ ] A', false)).toBe('- [ ] A');
	});
	test('setInProgressMarker leaves done, cancelled and non-task lines alone', () => {
		expect(setInProgressMarker('- [x] A (@done [[2026-10-01]])', true)).toBe('- [x] A (@done [[2026-10-01]])');
		expect(setInProgressMarker('- [-] A', true)).toBe('- [-] A');
		expect(setInProgressMarker('Just text', true)).toBe('Just text');
	});
	test('keeps CRLF', () => expect(setInProgressMarker('- [ ] A\r', true)).toBe('- [/] A\r'));
});

describe('reopenTask', () => {
	test('unticks done and cancelled tasks, dropping the stamp', () => {
		expect(reopenTask('- [x] A (@done [[2026-10-01]])')).toBe('- [ ] A');
		expect(reopenTask('- [-] A')).toBe('- [ ] A');
	});
	test('open tasks and non-task lines are unchanged', () => {
		expect(reopenTask('- [/] A')).toBe('- [/] A');
		expect(reopenTask('- [ ] A ')).toBe('- [ ] A ');
		expect(reopenTask('Just text')).toBe('Just text');
	});
});

describe('taskMarker', () => {
	test('the character between the brackets', () => {
		expect(taskMarker('- [ ] A')).toBe(' ');
		expect(taskMarker('  * [/] A')).toBe('/');
		expect(taskMarker('- [X] A (@done [[2026-10-01]])')).toBe('X');
		expect(taskMarker('- [-] A')).toBe('-');
	});
	test('null for non-task lines and unknown markers', () => {
		expect(taskMarker('Just text')).toBeNull();
		expect(taskMarker('- [!] A')).toBeNull();
	});
});

describe('addTaskLine', () => {
	test('adds an open task on its own line at the end', () => {
		expect(addTaskLine('', 'Call Sam', 'end')).toBe('- [ ] Call Sam\n');
		expect(addTaskLine('# Notes\n', 'Call Sam', 'end')).toBe('# Notes\n- [ ] Call Sam\n');
		expect(addTaskLine('# Notes', 'Call Sam', 'end')).toBe('# Notes\n- [ ] Call Sam\n');
	});

	test('adds it at the top, after the frontmatter', () => {
		expect(addTaskLine('# Notes\n- [ ] B\n', 'Call Sam', 'start')).toBe('- [ ] Call Sam\n# Notes\n- [ ] B\n');
		expect(addTaskLine('---\ntags: x\n---\n# Notes\n', 'Call Sam', 'start')).toBe('---\ntags: x\n---\n- [ ] Call Sam\n# Notes\n');
	});

	test('trims the text', () => {
		expect(addTaskLine('', '  Call Sam  ', 'end')).toBe('- [ ] Call Sam\n');
	});
});

describe('taskBlockEnd', () => {
	const lines = ['- [ ] Trip', '\t- [ ] Book', '    - [ ] Pack', '  Notes', '- [ ] Next', '', '\t- [ ] After blank'];
	test('takes the lines indented further, up to the next sibling', () => {
		expect(taskBlockEnd(lines, 0)).toBe(4);
		expect(taskBlockEnd(lines, 1)).toBe(2);
	});
	test('stops at a blank line and at the end', () => {
		expect(taskBlockEnd(lines, 4)).toBe(5);
		expect(taskBlockEnd(lines, 6)).toBe(7);
	});
});

describe('outdentBlock', () => {
	test("strips the top task's indentation from every line", () => {
		expect(outdentBlock(['\t- [ ] Book', '\t\t- [ ] Train', '\tNote'])).toEqual(['- [ ] Book', '\t- [ ] Train', 'Note']);
		expect(outdentBlock(['- [ ] Trip', '\t- [ ] Book'])).toEqual(['- [ ] Trip', '\t- [ ] Book']);
	});
});

describe('appendBlock', () => {
	test('adds the lines at the end, on lines of their own', () => {
		expect(appendBlock('', ['- [ ] A', '\t- [ ] B'])).toBe('- [ ] A\n\t- [ ] B\n');
		expect(appendBlock('# Notes', ['- [ ] A'])).toBe('# Notes\n- [ ] A\n');
		expect(appendBlock('# Notes\n', ['- [ ] A'])).toBe('# Notes\n- [ ] A\n');
	});
});

describe('prependBlock', () => {
	test('adds the lines at the start, on lines of their own', () => {
		expect(prependBlock('', ['- [ ] A', '\t- [ ] B'])).toBe('- [ ] A\n\t- [ ] B\n');
		expect(prependBlock('# Notes\n- [ ] B\n', ['- [ ] A'])).toBe('- [ ] A\n# Notes\n- [ ] B\n');
	});

	test('goes after the frontmatter', () => {
		expect(prependBlock('---\ntags: x\n---\n# Notes\n', ['- [ ] A'])).toBe('---\ntags: x\n---\n- [ ] A\n# Notes\n');
		expect(prependBlock('---\ntags: x\n---', ['- [ ] A'])).toBe('---\ntags: x\n---\n- [ ] A\n');
	});

	test('a note with an unclosed --- has no frontmatter', () => {
		expect(prependBlock('---\nnot closed\n', ['- [ ] A'])).toBe('- [ ] A\n---\nnot closed\n');
	});
});

describe('moveDoneToSection', () => {
	const move = (text: string) => moveDoneToSection(text.split('\n'))?.join('\n') ?? null;

	test('creates ## Done at the end and moves done tasks there, in order, with their subtasks', () => {
		expect(move('# Today\n- [x] A\n\t- [ ] A1\n- [ ] B\n- [X] C\n')).toBe('# Today\n- [ ] B\n\n## Done\n- [x] A\n\t- [ ] A1\n- [X] C\n');
	});

	test('adds to the end of an existing ## Done section, before the next heading', () => {
		expect(move('- [x] A\n- [ ] B\n\n## Done\n- [x] Old\n\n## Notes\ntext\n')).toBe(
			'- [ ] B\n\n## Done\n- [x] Old\n- [x] A\n\n## Notes\ntext\n',
		);
		expect(move('## done\n- [x] Old\n### Sub\n- [x] S\n- [x] A')).toBe(null);
	});

	test('leaves tasks already under ## Done, open, cancelled and nested done tasks alone', () => {
		expect(move('- [ ] A\n\t- [x] A1\n- [-] B\n\n## Done\n- [x] Old\n')).toBe(null);
		expect(move('- [ ] A\n')).toBe(null);
	});

	test('skips tasks in code blocks', () => {
		expect(move('```\n- [x] code\n```\n- [ ] A\n')).toBe(null);
	});

	test('a fence closes only on its own kind, and a subtask with open code stays', () => {
		expect(move('````md\n```\n- [x] code\n```\n````\n- [ ] A')).toBe(null);
		expect(move('```\n~~~\n- [x] code\n```\n- [ ] A')).toBe(null);
		expect(move('```npm run build``` is it\n- [x] A\n- [ ] B')).toBe('```npm run build``` is it\n- [ ] B\n\n## Done\n- [x] A');
		expect(move('- [x] A\n    ```\n    x\n\n    ```\n- [ ] B')).toBe(null);
	});

	test('a note without a trailing newline', () => {
		expect(move('- [x] A\n- [ ] B')).toBe('- [ ] B\n\n## Done\n- [x] A');
	});
});

describe('toggleCancelled', () => {
	test('switches [ ] and [-]', () => {
		expect(toggleCancelled('- [ ] A >[[2026-10-21]]')).toBe('- [-] A >[[2026-10-21]]');
		expect(toggleCancelled('- [-] A')).toBe('- [ ] A');
		expect(toggleCancelled('\t* [ ] A\r')).toBe('\t* [-] A\r');
	});
	test('from any other state gives [-], losing the done stamp', () => {
		expect(toggleCancelled('- [/] A')).toBe('- [-] A');
		expect(toggleCancelled('- [>] A')).toBe('- [-] A');
		expect(toggleCancelled('- [<] A')).toBe('- [-] A');
		expect(toggleCancelled('- [x] A (@done [[2026-10-21]])')).toBe('- [-] A');
	});
	test('leaves other lines alone', () => {
		expect(toggleCancelled('- [!] A')).toBe('- [!] A');
		expect(toggleCancelled('Text')).toBe('Text');
	});
});
