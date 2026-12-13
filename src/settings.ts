import {
	type App,
	type ButtonComponent,
	Notice,
	PluginSettingTab,
	type Setting,
	type TFile,
	type SettingDefinition,
	type SettingDefinitionItem,
	type SettingDefinitionList,
	type SettingDefinitionPage,
	type TextComponent,
} from 'obsidian';
import { todayIso } from './core/dates';
import {
	DEFAULT_NOTE_FORMATS,
	asciiDigits,
	cleanFolder,
	formatProblem,
	importNoteSettings,
	isWeekName,
	weekDrift,
	weekNamesChoice,
	weekYearFix,
	weekYearToken,
	yearTurnKey,
	type NoteFormats,
} from './core/periodPaths';
import { parsePeriodKey, periodOf, type EnabledPeriods, type PeriodKind } from './core/periods';
import { formatDate, namesOf, notePathFor, readNoteSources } from './obsidian/periodNotes';
import { choose, confirm } from './ui/confirmModal';
import type { DateLabelStyle } from './core/dateLabels';
import { DEFAULT_TAG_RULES, ROLE_LABELS, canMarkInProgress, type TagRole, type TagRule } from './core/tagRules';
import type KlaarPlugin from './main';

export interface KlaarSettings {
	periodFolder: string;
	stampDone: boolean;
	/** Period kinds in use; the others are hidden from sections, the calendar and the date picker. */
	periods: EnabledPeriods;
	/** Set once the calendar has been auto-opened, so later launches respect where (and whether) the user keeps it. */
	calendarOpened: boolean;
	/** Remembered open/closed choice per accordion (see `stateKey`); a missing key means "use the default". */
	sectionOpen: Record<string, boolean>;
	/** `[/]` means in progress, and Klaar writes it when marking a task in progress (otherwise it adds an in-progress tag). */
	slashInProgress: boolean;
	/** `[>]` is a task to pick up next; off, Klaar ignores `[>]` lines. */
	nextMarker: boolean;
	/** `[<]` is a task parked for someday; off, Klaar ignores `[<]` lines. */
	somedayMarker: boolean;
	/** Experimental: `[?]` is a question, parked like someday; off, Klaar ignores `[?]` lines. */
	questionMarker: boolean;
	/** Experimental: `[I]` is an idea, parked like someday; off, Klaar ignores `[I]` lines. */
	ideaMarker: boolean;
	/** Draw Klaar's own icons for its markers, for themes that don't (styles.css, `body.klaar-checkboxes`). */
	checkboxIcons: boolean;
	/** Tags with a colour and a meaning (priority, in progress or just a label). */
	tags: TagRule[];
	/** How schedule chips read: `Fri 23 Oct` or the raw key. */
	dateLabels: DateLabelStyle;
	/** How the `(@done [[DATE]])` stamp shows in live preview and reading mode. */
	doneStamp: DoneStampStyle;
	/** Where a moved task goes in the other note ("Move task to note…", "Send task to…", Review overdue). */
	moveTo: MovePosition;
	/** Vault path of the template a new period note of each kind starts from; '' starts it empty. */
	templates: Record<PeriodKind, string>;
	/** Moment format of each kind's path below the journal folder (`YYYY/MM/YYYY-MM-DD`); its file name part is the key, except for weeks named by their format. */
	noteFormats: NoteFormats;
	/** Week notes and links to them are named by the week format, like Periodic Notes, instead of by the ISO week. */
	weekNamesFromFormat: boolean;
	/**
	 * How the week links in tasks are named: the week format they follow, or '' for ISO weeks. Kept apart from the
	 * settings above, so links are changed to match only when you're done with them. Unset in older settings.
	 */
	weekLinkNames?: string;
}

export type DoneStampStyle = 'muted' | 'hidden' | 'chip';
export type MovePosition = 'end' | 'start';

export const DEFAULT_SETTINGS: KlaarSettings = {
	periodFolder: 'Daily',
	stampDone: true,
	periods: { day: true, week: true, month: true, quarter: false, year: true },
	calendarOpened: false,
	sectionOpen: {},
	slashInProgress: true,
	nextMarker: true,
	somedayMarker: true,
	questionMarker: false,
	ideaMarker: false,
	checkboxIcons: false,
	tags: DEFAULT_TAG_RULES.map((r) => ({ ...r })),
	dateLabels: 'friendly',
	doneStamp: 'muted',
	moveTo: 'end',
	templates: { day: '', week: '', month: '', quarter: '', year: '' },
	noteFormats: { ...DEFAULT_NOTE_FORMATS },
	weekNamesFromFormat: false,
};

const PERIOD_TOGGLES: { kind: PeriodKind; name: string }[] = [
	{ kind: 'day', name: 'Daily' },
	{ kind: 'week', name: 'Weekly' },
	{ kind: 'month', name: 'Monthly' },
	{ kind: 'quarter', name: 'Quarterly' },
	{ kind: 'year', name: 'Yearly' },
];

const KIND_NAMES = Object.fromEntries(PERIOD_TOGGLES.map(({ kind, name }) => [kind, name])) as Record<PeriodKind, string>;

/** Control keys for the period toggles: `periods.day`, `periods.week`... */
const PERIOD_KEY = 'periods.';
/** Control keys for the template pickers: `templates.day`, `templates.week`... */
const TEMPLATE_KEY = 'templates.';
/** Settings that change what counts as a task or its meaning, so they re-read the index (`saveTagSettings`). */
const TAG_KEYS = new Set(['slashInProgress', 'nextMarker', 'somedayMarker', 'questionMarker', 'ideaMarker']);
/** Settings that only change how chips look (`saveDisplaySettings`). */
const DISPLAY_KEYS = new Set(['dateLabels', 'doneStamp']);

/** Other words people search for the markers by. */
const MARKER_ALIASES = ['status', 'checkbox', 'task marker'];

const FEEDBACK_URL = `mailto:iamfranrealm@icloud.com?subject=${encodeURIComponent('Klaar feedback')}`;
const COFFEE_URL = 'https://www.buymeacoffee.com/iamfran';
/** The docs section on format letters, linked under every Format field. */
const FORMAT_HELP_URL = 'https://i-am-fran.github.io/obsidian-klaar/docs.html#note-formats';

/** What a period is called next to its path under a format field: `Week 1 of 2026, from 29 December 2025`, `January 2027`. */
function periodLabel(key: string): string {
	const period = parsePeriodKey(key);
	if (!period) return key;
	const date = (fmt: string) => asciiDigits(formatDate(period.start, fmt));
	switch (period.kind) {
		case 'day':
			return date('D MMMM YYYY');
		case 'week':
			return `Week ${Number(key.slice(6))} of ${key.slice(0, 4)}, from ${date('D MMMM YYYY')}`;
		case 'month':
			return date('MMMM YYYY');
		case 'quarter':
			return `${key.slice(5)} ${key.slice(0, 4)}`;
		case 'year':
			return key;
	}
}

/** Why a week format should use the week's year (`token`), from the week where it shows: YYYY puts week 1 of 2026 in 2025. */
function weekYearHint(token: 'GGGG' | 'gggg'): string {
	const key = yearTurnKey('week', todayIso());
	const monday = parsePeriodKey(key)?.start ?? key;
	return `Use ${token} for the week's year: YYYY puts week 1 of ${key.slice(0, 4)} in ${monday.slice(0, 4)}.`;
}

/** `1 task`, `12 tasks`. */
function plural(count: number, noun: string): string {
	return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

interface WeekDriftNote {
	key: string;
	name: string;
	/** The week's Monday, like 4 January 2027. */
	date: string;
}

/** The first week from this year's first that `fmt` names differently from ISO, to show what the difference means. */
function weekDriftNote(fmt: string): WeekDriftNote | null {
	const drift = weekDrift(fmt, formatDate, `${todayIso().slice(0, 4)}-W01`);
	const start = drift ? parsePeriodKey(drift.key)?.start : undefined;
	return drift && start ? { ...drift, date: asciiDigits(formatDate(start, 'D MMMM YYYY')) } : null;
}

export class KlaarSettingTab extends PluginSettingTab {
	/** The week format changed since the settings opened: week links may need to follow it when they close. */
	private weekFormatEdited = false;
	/** A question about week links is open, or about to be: closing the settings leaves the links to it. */
	private deciding = false;

	constructor(
		app: App,
		private plugin: KlaarPlugin,
	) {
		super(app, plugin);
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				type: 'group',
				heading: 'Journal notes',
				items: [
					{
						name: 'Folder',
						desc: 'Where your day, week, month, quarter and year notes live, in this folder or below it.',
						aliases: ['journal notes folder', 'daily notes', 'periodic notes', 'path', 'location'],
						control: { type: 'folder', key: 'periodFolder', placeholder: DEFAULT_SETTINGS.periodFolder, includeRoot: true },
					},
					...this.importRow(),
					...PERIOD_TOGGLES.map(({ kind, name }) => this.periodPage(kind, name)),
				],
			},
			{
				type: 'group',
				heading: 'Tasks',
				items: [
					{
						name: 'Add done date',
						desc: 'Add the date when you tick a task.',
						aliases: ['done stamp', 'completion date'],
						control: { type: 'toggle', key: 'stampDone' },
					},
					{
						name: 'New and moved tasks go at',
						desc: 'In the note a task is moved or added to. The top is below any frontmatter.',
						aliases: ['position', 'top', 'bottom', 'end'],
						control: { type: 'dropdown', key: 'moveTo', options: { end: 'The end of the note', start: 'The top of the note' } },
					},
					this.tagsPage(),
				],
			},
			{
				type: 'group',
				heading: 'Markers',
				items: [
					{
						name: 'In progress with [/]',
						desc: 'Off: use a tag with the in progress role.',
						aliases: MARKER_ALIASES,
						control: { type: 'toggle', key: 'slashInProgress' },
					},
					{
						name: 'Next with [>]',
						desc: 'Tasks to pick up next.',
						aliases: MARKER_ALIASES,
						control: { type: 'toggle', key: 'nextMarker' },
					},
					{
						name: 'Someday with [<]',
						desc: 'Parked tasks, kept out of scheduled sections and the calendar.',
						aliases: MARKER_ALIASES,
						control: { type: 'toggle', key: 'somedayMarker' },
					},
					{
						name: 'Questions with [?]',
						desc: 'Experimental. Questions to think about, parked like someday, with their own status and board column.',
						aliases: MARKER_ALIASES,
						control: { type: 'toggle', key: 'questionMarker' },
					},
					{
						name: 'Ideas with [I]',
						desc: 'Experimental. Ideas for later (capital I), parked like someday, with their own status and board column.',
						aliases: MARKER_ALIASES,
						control: { type: 'toggle', key: 'ideaMarker' },
					},
				],
			},
			{
				type: 'group',
				heading: 'Appearance',
				items: [
					{
						name: 'Schedule labels',
						desc: 'Hover shows the date as written.',
						aliases: ['dates', 'date chips'],
						control: {
							type: 'dropdown',
							key: 'dateLabels',
							options: { friendly: 'Friendly (Fri 23 Oct)', key: 'Date as written (2026-10-23)' },
						},
					},
					{
						name: 'Done date',
						desc: 'Display only; the note keeps the date.',
						aliases: ['done stamp', 'dates'],
						visible: () => this.plugin.settings.stampDone,
						control: { type: 'dropdown', key: 'doneStamp', options: { muted: 'Small and muted', chip: 'Chip', hidden: 'Hidden' } },
					},
					{
						name: 'Checkbox icons',
						desc: 'Experimental. An icon for each marker on any theme. Leave off if your theme draws its own (Minimal, Things…).',
						aliases: MARKER_ALIASES,
						control: { type: 'toggle', key: 'checkboxIcons' },
					},
				],
			},
			{
				type: 'group',
				heading: 'Support',
				items: [
					{
						name: 'Send feedback',
						desc: 'Bug or missing feature? Email me.',
						render: (setting) => {
							setting.addButton((button) => button.setButtonText('Send feedback').onClick(() => window.open(FEEDBACK_URL)));
						},
					},
					{
						name: 'Buy me a coffee',
						desc: 'Klaar is free. A coffee helps me keep working on it.',
						render: (setting) => {
							setting.addButton((button) =>
								button
									.setButtonText('Buy me a coffee')
									.setCta()
									.onClick(() => window.open(COFFEE_URL)),
							);
						},
					},
				],
			},
		];
	}

	/** A period type's page: its toggle, then its template and note format while it's on. The entry shows On/Off, and a warning for a format that can't work. */
	private periodPage(kind: PeriodKind, name: string): SettingDefinitionPage {
		const settings = this.plugin.settings;
		const on = () => settings.periods[kind];
		return {
			type: 'page',
			name,
			displayValue: () => (on() ? 'On' : 'Off'),
			status: () => (on() && formatProblem(kind, settings.noteFormats[kind], formatDate) ? 'warning' : null),
			items: [
				{
					type: 'group',
					items: [
						{ name: `${name} notes`, control: { type: 'toggle', key: `${PERIOD_KEY}${kind}` } },
						{
							name: 'Template',
							desc: 'A new note starts from it, with {{title}}, {{date}} and {{date:FORMAT}} filled in.',
							visible: on,
							control: { type: 'file', key: `${TEMPLATE_KEY}${kind}`, filter: (file: TFile) => file.extension === 'md' },
						},
						{ name: 'Format', searchable: false, visible: on, render: (setting) => this.renderFormatRow(setting, kind) },
						...(kind === 'week'
							? [
									{
										name: 'Name week notes by this format',
										desc: 'Like Periodic Notes, instead of ISO weeks. Turn on if Periodic Notes made your week notes.',
										visible: on,
										control: { type: 'toggle' as const, key: 'weekNamesFromFormat' },
									},
								]
							: []),
					],
				},
			],
		};
	}

	/**
	 * A format field whose description shows where today's note and one at the turn of the year go, or what's wrong
	 * with the format. A week format that uses the calendar year gets a Fix button that swaps in the week's year.
	 */
	private renderFormatRow(setting: Setting, kind: PeriodKind): void {
		const settings = this.plugin.settings;
		let field: TextComponent | null = null;
		let fixButton: ButtonComponent | null = null;
		const describe = () => {
			const fmt = settings.noteFormats[kind];
			const fix = kind === 'week' ? weekYearFix(fmt) : null;
			const found = formatProblem(kind, fmt, formatDate, todayIso());
			// A problem the Fix button solves is already told by its own line.
			const problem = found && fix && !formatProblem(kind, fix, formatDate) ? null : found;
			const drift = kind === 'week' && !found ? weekDriftNote(fmt) : null;
			fixButton?.buttonEl.toggle(fix !== null);
			const desc = createFragment((f) => {
				f.appendText(
					kind === 'week'
						? 'Folders for new notes, like GGGG/GGGG-[W]WW. Text in [brackets] is kept as written.'
						: 'Folders for new notes, like YYYY/MM/YYYY-MM-DD. Text in [brackets] is kept as written; the file name is always the date as Klaar writes it.',
				);
				f.appendText(' ');
				f.createEl('a', { text: 'How formats work', href: FORMAT_HELP_URL });
				f.createEl('br');
				if (drift) {
					f.appendText(
						settings.weekNamesFromFormat
							? `Week notes use this format's names: the week of ${drift.date} is ${drift.name} (ISO ${drift.key}).`
							: `This format calls the week of ${drift.date} ${drift.name}; ISO, which Klaar uses, calls it ${drift.key}.`,
					);
					f.createEl('br');
				}
				if (fix) {
					f.createSpan({ text: weekYearHint(weekYearToken(fmt) ?? 'GGGG'), cls: 'mod-warning' });
					f.createEl('br');
				}
				if (problem) {
					f.createSpan({ text: problem, cls: 'mod-warning' });
					return;
				}
				const turn = yearTurnKey(kind, todayIso());
				f.appendText(`Today's: ${notePathFor(settings, periodOf(kind, todayIso()).key)}`);
				f.createEl('br');
				f.appendText(`${periodLabel(turn)}: ${notePathFor(settings, turn)}`);
			});
			setting.setDesc(desc);
		};
		setting.addText((text) => {
			field = text;
			text
				.setPlaceholder(DEFAULT_NOTE_FORMATS[kind])
				.setValue(settings.noteFormats[kind] === DEFAULT_NOTE_FORMATS[kind] ? '' : settings.noteFormats[kind])
				.onChange(async (value) => {
					settings.noteFormats[kind] = value.trim() || DEFAULT_NOTE_FORMATS[kind];
					if (kind === 'week') this.weekFormatEdited = true;
					describe();
					await this.plugin.saveNameSettings();
				});
		});
		if (kind === 'week') {
			setting.addButton((button) => {
				fixButton = button;
				button.setButtonText('Fix').onClick(async () => {
					const fixed = weekYearFix(settings.noteFormats.week);
					if (!fixed) return;
					settings.noteFormats.week = fixed;
					this.weekFormatEdited = true;
					field?.setValue(fixed === DEFAULT_NOTE_FORMATS.week ? '' : fixed);
					describe();
					await this.plugin.saveNameSettings();
				});
			});
		}
		describe();
	}

	/** "Use Daily notes settings" (or Periodic Notes'), when one of them is on. */
	private importRow(): SettingDefinition[] {
		const found = readNoteSources(this.app);
		if (!found) return [];
		return [
			{
				name: `Use ${found.from} settings`,
				desc: `Copy the folder, note formats and templates from ${found.from}.`,
				searchable: false,
				render: (setting) => {
					setting.addButton((button) => button.setButtonText('Copy').onClick(() => void this.importFrom(found.from, found.sources)));
				},
			},
		];
	}

	private async importFrom(from: string, sources: Parameters<typeof importNoteSettings>[0]): Promise<void> {
		const imported = importNoteSettings(sources);
		if (!imported) return;
		const kinds = Object.keys(imported.formats) as PeriodKind[];
		const formats = kinds.map((kind) => `${KIND_NAMES[kind].toLowerCase()} ${imported.formats[kind] ?? ''}`).join(', ');
		const message = `The journal notes folder becomes "${imported.folder || '/'}", with note formats ${formats}. Existing notes stay where they are.`;
		const yes = await confirm(this.app, { title: `Use ${from} settings?`, message, action: 'Copy' });
		if (!yes) return;

		const settings = this.plugin.settings;
		settings.periodFolder = imported.folder;
		Object.assign(settings.noteFormats, imported.formats);
		Object.assign(settings.templates, imported.templates);
		const week = imported.formats.week;
		const drift = week && !formatProblem('week', week, formatDate) ? weekDriftNote(week) : null;
		let weekNote = '';
		if (drift) {
			settings.weekNamesFromFormat = await this.chooseWeekNames(from, sources, drift);
			weekNote = settings.weekNamesFromFormat
				? `\nWeek notes are named like ${from}.`
				: '\nWeek notes keep ISO names, so task links stay right.';
		}
		await this.plugin.saveNameSettings();
		this.deciding = true;
		try {
			const changes = await this.plugin.weekLinkChanges(namesOf(settings));
			await this.plugin.syncWeekLinks(changes === 0 || (await this.askWeekLinks(changes, false)) === 'change');
		} finally {
			this.deciding = false;
		}
		this.weekFormatEdited = false;
		this.update();

		const problems = kinds.flatMap((kind) => {
			const problem = formatProblem(kind, settings.noteFormats[kind], formatDate);
			return problem ? [`${KIND_NAMES[kind]}: ${problem}`] : [];
		});
		new Notice(
			problems.length === 0
				? `Copied ${from} settings.${weekNote}`
				: `Copied ${from} settings.${weekNote}\nKlaar names notes its own way:\n${problems.join('\n')}`,
		);
	}

	/**
	 * Copying a week format that numbers weeks differently from ISO: whether to name week notes by it. Decided from the
	 * vault (see `weekNamesChoice`): Klaar's week links in tasks and the week notes in the copied weekly folder. Asks
	 * when there are week notes, as their names don't say who made them; no (or closing the dialog) keeps ISO names.
	 */
	private async chooseWeekNames(from: string, sources: Parameters<typeof importNoteSettings>[0], drift: WeekDriftNote): Promise<boolean> {
		const weekLinks = this.plugin.index.all().filter((t) => t.explicit && parsePeriodKey(t.scheduleKey ?? '')?.kind === 'week').length;
		const folder = cleanFolder(sources.find((s) => s.kind === 'week')?.folder ?? '');
		const inFolder = (path: string) => folder === '' || path.startsWith(`${folder}/`);
		const weekNotes = this.app.vault.getMarkdownFiles().filter((f) => inFolder(f.path) && isWeekName(f.basename)).length;
		const choice = weekNamesChoice({ weekLinks, weekNotes, current: this.plugin.settings.weekNamesFromFormat });
		if (choice !== 'ask') return choice === 'format';
		return confirm(this.app, {
			title: `Name week notes like ${from}?`,
			message:
				`${from} calls the week of ${drift.date} ${drift.name}; ISO, which Klaar uses, calls it ${drift.key}. ` +
				(weekLinks > 0
					? `You have ${plural(weekNotes, 'week note')} and ${plural(weekLinks, 'task')} linked to ISO weeks. `
					: `You have ${plural(weekNotes, 'week note')}. `) +
				`Name weeks like ${from} if ${from} made them; keep ISO weeks if Klaar did.`,
			action: `Like ${from}`,
			cancel: 'ISO weeks',
		});
	}

	/**
	 * Week notes are named a new way, and `changes` week links in tasks would read as other weeks. Klaar can't tell how
	 * they were written: its own suggestions name weeks the old way (change them, so each task keeps its week), but a
	 * link typed to match a week note's name already uses the new one (keep it). Closing the dialog cancels when
	 * `cancellable`, and otherwise changes the links, which is right for Klaar's own.
	 */
	private askWeekLinks(changes: number, cancellable: boolean): Promise<'change' | 'keep' | null> {
		return choose<'change' | 'keep' | null>(this.app, {
			title: 'Week links in tasks',
			message:
				`Week notes are now named a different way, and ${plural(changes, 'week link')} in your tasks would point to other weeks. ` +
				'Change them so each task keeps its week, or keep them as written if you typed them to match your week notes’ names.',
			choices: [
				...(cancellable ? [{ text: 'Cancel', value: null }] : []),
				{ text: 'Keep links', value: 'keep' },
				{ text: 'Change links', value: 'change' },
			],
		}).then((answer) => answer ?? (cancellable ? null : 'change'));
	}

	/**
	 * Leaving the settings after editing the week format while week names come from it: asks whether the week links
	 * in tasks follow the new names. A format with a problem leaves them as they are until it's fixed.
	 */
	hide(): void {
		super.hide();
		if (this.deciding || !this.weekFormatEdited) return;
		this.weekFormatEdited = false;
		const settings = this.plugin.settings;
		if (formatProblem('week', settings.noteFormats.week, formatDate) !== null) return;
		void (async () => {
			const changes = await this.plugin.weekLinkChanges(namesOf(settings));
			await this.plugin.syncWeekLinks(changes === 0 || (await this.askWeekLinks(changes, false)) === 'change');
		})();
	}

	/**
	 * Tags: a page with one row per tag (name, role, colour) and Obsidian's own add and delete buttons. The entry says
	 * what tags do (a list has no description of its own) and how many there are.
	 */
	private tagsPage(): SettingDefinitionPage {
		const tags = this.plugin.settings.tags;
		const list: SettingDefinitionList = {
			type: 'list',
			emptyState: 'No tags yet.',
			addItem: {
				name: 'Add tag',
				action: () => {
					tags.push({ tag: '', color: '#8e8e93', role: 'label' });
					void this.plugin.saveTagSettings();
					this.update();
				},
			},
			onDelete: (index) => {
				tags.splice(index, 1);
				void this.plugin.saveTagSettings();
				this.update();
			},
			items: tags.map((rule) => ({
				name: rule.tag === '' ? 'New tag' : `#${rule.tag}`,
				searchable: false,
				render: (setting) => this.renderTagRow(setting, rule),
			})),
		};
		return {
			type: 'page',
			name: 'Tags',
			desc: 'Listed tags are coloured everywhere. A role sets priority or in progress. Any tag can be a board column (Configure view).',
			displayValue: () => plural(tags.length, 'tag'),
			items: [list],
		};
	}

	private renderTagRow(setting: Setting, rule: TagRule): void {
		setting
			.setClass('klaar-tag-setting')
			.addText((text) =>
				text
					.setPlaceholder('Tag')
					.setValue(rule.tag)
					.onChange(async (value) => {
						rule.tag = value.trim().replace(/^#/, '');
						await this.plugin.saveTagSettings();
					}),
			)
			.addDropdown((dropdown) =>
				dropdown
					.addOptions(ROLE_LABELS)
					.setValue(rule.role)
					.onChange(async (value) => {
						rule.role = value as TagRole;
						await this.plugin.saveTagSettings();
					}),
			)
			.addColorPicker((picker) =>
				picker.setValue(rule.color).onChange(async (value) => {
					rule.color = value;
					await this.plugin.saveTagSettings();
				}),
			);
	}

	getControlValue(key: string): unknown {
		const settings = this.plugin.settings;
		if (key.startsWith(PERIOD_KEY)) return settings.periods[key.slice(PERIOD_KEY.length) as PeriodKind];
		if (key.startsWith(TEMPLATE_KEY)) return settings.templates[key.slice(TEMPLATE_KEY.length) as PeriodKind];
		return settings[key as keyof KlaarSettings];
	}

	/** Saves one control's value, then does what that setting needs: rebuild the index, redraw chips, or warn. */
	async setControlValue(key: string, value: unknown): Promise<void> {
		const settings = this.plugin.settings;
		if (key.startsWith(PERIOD_KEY)) settings.periods[key.slice(PERIOD_KEY.length) as PeriodKind] = value as boolean;
		else if (key.startsWith(TEMPLATE_KEY)) settings.templates[key.slice(TEMPLATE_KEY.length) as PeriodKind] = (value as string).trim();
		else if (key === 'periodFolder') settings.periodFolder = cleanFolder(value as string);
		else (settings as unknown as Record<string, unknown>)[key] = value;

		if (key === 'weekNamesFromFormat') {
			// Task links name weeks the old way; changing the names moves them to the same weeks under the new ones.
			this.deciding = true;
			try {
				const changes = await this.plugin.weekLinkChanges(namesOf(settings));
				const links = changes > 0 ? await this.askWeekLinks(changes, true) : 'change';
				if (links === null) {
					settings.weekNamesFromFormat = !(value as boolean);
					this.update();
					return;
				}
				await this.plugin.saveNameSettings();
				await this.plugin.syncWeekLinks(links === 'change');
			} finally {
				this.deciding = false;
			}
			this.update();
		} else if (TAG_KEYS.has(key)) {
			await this.plugin.saveTagSettings();
			if (key === 'slashInProgress' && !canMarkInProgress(settings.tags, settings.slashInProgress))
				new Notice('To mark tasks in progress, add a tag under tags and set its role to in progress.');
		} else if (DISPLAY_KEYS.has(key)) {
			await this.plugin.saveDisplaySettings();
		} else {
			await this.plugin.saveSettings();
			if (key === 'checkboxIcons') this.plugin.applyCheckboxIcons();
			if (key === 'periodFolder' || key.startsWith(PERIOD_KEY)) this.plugin.rebuildIndex();
			// A period page shows its template and format only while the type is on.
			if (key.startsWith(PERIOD_KEY) || key === 'stampDone') this.update();
		}
	}
}
