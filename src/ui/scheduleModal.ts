import { type App, SuggestModal } from 'obsidian';
import { matchDateOptions, type DateOption } from '../core/dateOptions';
import { todayIso } from '../core/dates';
import { namesOf } from '../obsidian/periodNotes';
import type { KlaarSettings } from '../settings';

type ScheduleSettings = Pick<KlaarSettings, 'periods' | 'noteFormats' | 'weekNamesFromFormat'>;

class ScheduleModal extends SuggestModal<DateOption> {
	constructor(
		app: App,
		private readonly settings: ScheduleSettings,
		private readonly onPick: (key: string) => void,
	) {
		super(app);
		this.setPlaceholder('Schedule task for…');
	}

	getSuggestions(query: string): DateOption[] {
		return matchDateOptions(query, todayIso(), this.settings.periods, namesOf(this.settings));
	}

	renderSuggestion(option: DateOption, el: HTMLElement): void {
		el.createSpan({ text: option.label });
		el.createSpan({ text: namesOf(this.settings).nameOf(option.key), cls: 'klaar-suggest-key' });
	}

	onChooseSuggestion(option: DateOption): void {
		this.onPick(option.key);
	}
}

/**
 * Asks for a date or period of an enabled kind and calls `onPick` with its key. A typed week name reads like the
 * week's note, so with week names from the format `2027-W02` is the week that note is for.
 */
export function openScheduleModal(app: App, settings: ScheduleSettings, onPick: (key: string) => void): void {
	new ScheduleModal(app, settings, onPick).open();
}
