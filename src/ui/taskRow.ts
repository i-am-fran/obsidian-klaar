import type { EditorView } from '@codemirror/view';
import { type App, Keymap, MarkdownView, Notice, setIcon, type PaneType } from 'obsidian';
import { todayIso } from '../core/dates';
import { TASK_DRAG_MIME, encodeDragPayload } from '../core/dragPayload';
import { parentLabel, parentOf, subtaskProgress } from '../core/subtasks';
import { setChecked, taskMarker } from '../core/taskLine';
import type { TaskRef } from '../core/tasks';
import { editTask } from '../obsidian/editTask';
import type { KlaarSettings } from '../settings';
import { flashLine } from './flashLine';
import { renderTaskText } from './tagHighlight';
import { showTaskMenu } from './taskMenu';

/** Lets the element be dropped on a calendar day to reschedule the task. */
export function makeDraggable(el: HTMLElement, ref: TaskRef): void {
	el.setAttr('draggable', 'true');
	el.addEventListener('dragstart', (e) => {
		e.dataTransfer?.setData(TASK_DRAG_MIME, encodeDragPayload(ref));
	});
}

/**
 * Checkbox that ticks or unticks the task in its source note. Marked up like Obsidian's editor (`data-task`, and
 * checked for any marker but a space), so the theme draws it, including its icons for `[/]` and `[-]`.
 */
export function renderCheckbox(el: HTMLElement, app: App, ref: TaskRef, settings: KlaarSettings): HTMLInputElement {
	const marker = taskMarker(ref.raw) ?? ' ';
	const box = el.createEl('input', { type: 'checkbox', cls: 'task-list-item-checkbox' });
	if (marker !== ' ') box.dataset.task = marker;
	const reset = () => (box.checked = marker !== ' ');
	reset();
	box.addEventListener('change', () => {
		editTask(app, ref, (line) => setChecked(line, !ref.checked, todayIso(), settings.stampDone))
			.then((ok) => {
				if (!ok) reset();
			})
			.catch(() => {
				reset();
				new Notice("Couldn't update the task.");
			});
	});
	return box;
}

/**
 * Opens the task's note at its line. In an editor the cursor goes to the end of the line and the line flashes;
 * reading mode only scrolls there.
 */
export async function openTaskLine(app: App, ref: TaskRef, newLeaf: PaneType | boolean): Promise<void> {
	const file = app.vault.getFileByPath(ref.path);
	if (!file) return;
	const leaf = app.workspace.getLeaf(newLeaf);
	await leaf.openFile(file, { eState: { line: ref.line } });
	const view = leaf.view;
	if (!(view instanceof MarkdownView) || view.getMode() !== 'source') return;
	const editor = view.editor;
	if (ref.line >= editor.lineCount()) return;
	const end = { line: ref.line, ch: editor.getLine(ref.line).length };
	editor.setCursor(end);
	editor.scrollIntoView({ from: end, to: end }, true);
	// Obsidian's Editor wraps the CodeMirror view as `cm`; it isn't in the public types.
	const cm = (editor as { cm?: EditorView }).cm;
	if (cm) flashLine(cm, ref.line);
}

/** Clicking `el` opens the task's note at its line (mod-click: new tab). Links inside keep their own clicks. */
export function makeOpenable(el: HTMLElement, app: App, ref: TaskRef): void {
	el.addClass('klaar-task-openable');
	el.addEventListener('click', (evt) => void openTaskLine(app, ref, Keymap.isModEvent(evt)));
}

/** Link to the source note, opening at the task's line (mod-click: new tab). */
export function renderSourceLink(el: HTMLElement, app: App, ref: TaskRef): HTMLElement {
	const file = app.vault.getFileByPath(ref.path);
	const link = el.createEl('a', { text: file?.basename ?? ref.path, cls: 'klaar-task-source' });
	link.addEventListener('click', (evt) => {
		evt.preventDefault();
		void openTaskLine(app, ref, Keymap.isModEvent(evt));
	});
	return link;
}

/**
 * For a subtask: a muted "↳ parent" line naming the task it sits under; clicking it opens the parent's line (mod-click:
 * new tab) without also opening the subtask. `noteTasks` are the tasks of the subtask's note. Nothing for a top-level task.
 */
export function renderParentLabel(el: HTMLElement, app: App, ref: TaskRef, noteTasks: readonly TaskRef[]): void {
	const parent = parentOf(noteTasks, ref);
	if (!parent) return;
	const label = parentLabel(parent.text);
	const line = el.createDiv({ cls: 'klaar-task-parent', attr: { 'aria-label': `Subtask of ${label}` } });
	setIcon(line.createSpan({ cls: 'klaar-task-parent-icon' }), 'corner-down-right');
	line.createSpan({ cls: 'klaar-task-parent-text', text: label });
	line.addEventListener('click', (evt) => {
		evt.stopPropagation();
		void openTaskLine(app, parent, Keymap.isModEvent(evt));
	});
}

/** For a task with subtasks: a "done/total" chip with a checklist icon. Nothing when it has none. */
export function renderSubtaskProgress(el: HTMLElement, ref: TaskRef, noteTasks: readonly TaskRef[]): void {
	const progress = subtaskProgress(noteTasks, ref);
	if (!progress) return;
	const chip = el.createSpan({
		cls: 'klaar-subtask-progress',
		attr: { 'aria-label': `${progress.done} of ${progress.total} subtasks done` },
	});
	chip.toggleClass('is-complete', progress.done === progress.total);
	setIcon(chip.createSpan({ cls: 'klaar-subtask-progress-icon' }), 'list-checks');
	chip.createSpan({ text: `${progress.done}/${progress.total}` });
}

/** "Task actions" button: opens the task's menu (send to a period, move to a note, someday, cancel). */
export function renderTaskMenuButton(el: HTMLElement, app: App, ref: TaskRef, settings: KlaarSettings): HTMLElement {
	const move = el.createEl('button', { cls: 'klaar-task-move clickable-icon', attr: { 'aria-label': 'Task actions' } });
	setIcon(move, 'more-horizontal');
	move.addEventListener('click', (evt) => showTaskMenu(evt, app, ref, settings));
	return move;
}

/**
 * One task row: checkbox, text, optional source link, "task actions" button; draggable onto the calendar. Clicking the
 * text opens the task's note at its line.
 */
export function renderTaskRow(el: HTMLElement, app: App, ref: TaskRef, settings: KlaarSettings, opts: { showSource: boolean }): void {
	const row = el.createDiv({ cls: 'klaar-task-row' });
	row.toggleClass('is-done', ref.checked && !ref.cancelled);
	row.toggleClass('is-cancelled', ref.cancelled);
	makeDraggable(row, ref);
	renderCheckbox(row, app, ref, settings);
	const text = row.createSpan({ cls: 'klaar-task-text' });
	makeOpenable(text, app, ref);
	renderTaskText(text, ref.text, settings.tags, app, ref.path);
	if (opts.showSource) renderSourceLink(row, app, ref);
	renderTaskMenuButton(row, app, ref, settings);
}
