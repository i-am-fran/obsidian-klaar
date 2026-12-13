import { type App, Events, MarkdownView, TFile, debounce, type CachedMetadata } from 'obsidian';
import { todayIso } from '../core/dates';
import { newlyChecked, newlyUnchecked } from '../core/newlyChecked';
import { markersOf, removeDoneStamp, setChecked } from '../core/taskLine';
import { extractTasks, locateTaskLine, type TaskRef } from '../core/tasks';
import type { KlaarSettings } from '../settings';
import { editTask } from './editTask';
import { namesOf, periodOfFile } from './periodNotes';

/** Every task in the vault, kept in memory. Fires 'updated' (debounced) when it changes. */
export class TaskIndex extends Events {
	private byPath = new Map<string, TaskRef[]>();
	/** Paths changed, renamed or deleted while a build is reading; the build keeps their live entries when it swaps. */
	private touched: Set<string> | null = null;
	private readonly notify = debounce(() => this.trigger('updated'), 300, true);

	constructor(
		private app: App,
		private getSettings: () => KlaarSettings,
	) {
		super();
	}

	all(): TaskRef[] {
		return [...this.byPath.values()].flat();
	}

	forPath(path: string): TaskRef[] {
		return this.byPath.get(path) ?? [];
	}

	/**
	 * Reads every markdown file that has tasks. Tasks come from the metadata cache's list items, so a note whose cache
	 * lists none (or that has no cache yet) would give none: it isn't read, which on a phone saves most of the startup
	 * reads. A note indexed later fires 'changed' and is picked up then. Never stamps: there is no previous snapshot yet.
	 * Builds into a new map and swaps it in at the end, so while the reads are pending (a rebuild after a settings change)
	 * the sections and the done stamp keep using the old tasks instead of an empty or half-filled index. A note that
	 * changes during the reads keeps its newer tasks rather than the build's earlier read.
	 */
	async build(): Promise<void> {
		const files = this.app.vault.getMarkdownFiles();
		const next = new Map<string, TaskRef[]>();
		const touched = new Set<string>();
		this.touched = touched;
		await Promise.all(
			files.map(async (file) => {
				const items = this.app.metadataCache.getFileCache(file)?.listItems;
				if (items?.some((item) => item.task !== undefined)) next.set(file.path, this.read(file, await this.app.vault.cachedRead(file)));
			}),
		);
		for (const path of touched) {
			const live = this.byPath.get(path);
			if (live) next.set(path, live);
			else next.delete(path);
		}
		this.byPath = next;
		if (this.touched === touched) this.touched = null;
		this.notify();
	}

	/** Wire up the vault and metadata listeners; call once the layout is ready. */
	register(register: (ref: ReturnType<Events['on']>) => void): void {
		const { vault, metadataCache } = this.app;
		register(metadataCache.on('changed', (file, data, cache) => this.onChanged(file, data, cache)));
		register(
			vault.on('delete', (file) => {
				this.touched?.add(file.path);
				if (this.byPath.delete(file.path)) this.notify();
			}),
		);
		register(
			vault.on('rename', (file, oldPath) => {
				this.touched?.add(oldPath);
				this.byPath.delete(oldPath);
				if (file instanceof TFile && file.extension === 'md') {
					void this.app.vault.cachedRead(file).then((data) => {
						this.store(file, data);
						this.notify();
					});
				} else this.notify();
			}),
		);
	}

	private extract(file: TFile, data: string, cache: CachedMetadata | null): TaskRef[] {
		const items = cache?.listItems ?? [];
		const taskLines = items.filter((item) => item.task !== undefined).map((item) => item.position.start.line);
		const parents = new Map(items.map((item) => [item.position.start.line, item.parent]));
		// Same split as editTask, so `raw` matches byte-for-byte.
		const settings = this.getSettings();
		const period = periodOfFile(file, settings);
		const headings = (cache?.headings ?? []).map((h) => ({ line: h.position.start.line, heading: h.heading }));
		return extractTasks(
			file.path,
			data.split('\n'),
			taskLines,
			period,
			headings,
			settings.tags,
			settings.slashInProgress,
			markersOf(settings),
			parents,
			namesOf(settings),
		);
	}

	/** A file's tasks, from its text and its current metadata cache. */
	private read(file: TFile, data: string): TaskRef[] {
		return this.extract(file, data, this.app.metadataCache.getFileCache(file));
	}

	private store(file: TFile, data: string): TaskRef[] {
		const tasks = this.read(file, data);
		this.touched?.add(file.path);
		this.byPath.set(file.path, tasks);
		return tasks;
	}

	private onChanged(file: TFile, data: string, cache: CachedMetadata): void {
		if (file.extension !== 'md') return;
		const prev = this.byPath.get(file.path);
		const next = this.extract(file, data, cache);
		this.touched?.add(file.path);
		this.byPath.set(file.path, next);
		this.notify();

		if (!prev || !this.getSettings().stampDone) return;
		const stamp = (line: string) => setChecked(line, true, todayIso(), true);
		const ticked = newlyChecked(prev, next);
		if (ticked.length > 0) this.rewriteInActiveView(file.path, ticked, stamp);
		const unticked = newlyUnchecked(prev, next);
		if (unticked.length > 0) this.rewriteInActiveView(file.path, unticked, removeDoneStamp);
	}

	/**
	 * Adds or removes the done stamp through the view the user (un)ticked in.
	 * Changes with no active view on that file (sync, other plugins, background
	 * edits) are never touched. Our own rewrite re-fires 'changed' with the stamp
	 * already right, which newlyChecked and newlyUnchecked ignore.
	 */
	private rewriteInActiveView(path: string, refs: TaskRef[], change: (line: string) => string): void {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (view?.file?.path !== path) return;
		// Reading mode keeps a stale editor buffer and nobody is typing, so write the file.
		if (view.getMode() === 'preview') {
			for (const ref of refs) void editTask(this.app, ref, change, { silent: true });
			return;
		}
		const editor = view.editor;
		for (const ref of refs) {
			const n = locateTaskLine(editor.getValue().split('\n'), ref);
			if (n === null) continue;
			editor.setLine(n, change(editor.getLine(n)));
		}
	}
}
