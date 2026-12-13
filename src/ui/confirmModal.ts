import { type App, Modal, Setting } from 'obsidian';

interface ConfirmOptions {
	title: string;
	message: string;
	/** The button that says yes. */
	action: string;
	/** The button that says no; Cancel when left out. */
	cancel?: string;
}

class ConfirmModal extends Modal {
	private answered = false;

	constructor(
		app: App,
		private readonly options: ConfirmOptions,
		private readonly onAnswer: (yes: boolean) => void,
	) {
		super(app);
	}

	onOpen(): void {
		this.setTitle(this.options.title);
		this.contentEl.createEl('p', { text: this.options.message });
		new Setting(this.contentEl)
			.addButton((b) => b.setButtonText(this.options.cancel ?? 'Cancel').onClick(() => this.close()))
			.addButton((b) =>
				b
					.setButtonText(this.options.action)
					.setCta()
					.onClick(() => {
						this.answer(true);
						this.close();
					}),
			);
	}

	onClose(): void {
		this.answer(false);
		this.contentEl.empty();
	}

	private answer(yes: boolean): void {
		if (this.answered) return;
		this.answered = true;
		this.onAnswer(yes);
	}
}

/** Asks a yes/no question; resolves true only if the user picks the action button. */
export function confirm(app: App, options: ConfirmOptions): Promise<boolean> {
	return new Promise((resolve) => new ConfirmModal(app, options, resolve).open());
}

/** Asks whether to create the note at `path`; resolves true only if the user picks Create. */
export function confirmCreate(app: App, path: string): Promise<boolean> {
	return confirm(app, { title: 'Create journal note?', message: `${path} doesn't exist yet.`, action: 'Create' });
}

interface ChoiceOptions<T> {
	title: string;
	message: string;
	/** The buttons, left to right; the last is the main one. */
	choices: { text: string; value: T }[];
}

class ChoiceModal<T> extends Modal {
	private answered = false;

	constructor(
		app: App,
		private readonly options: ChoiceOptions<T>,
		private readonly onAnswer: (value: T | null) => void,
	) {
		super(app);
	}

	onOpen(): void {
		this.setTitle(this.options.title);
		this.contentEl.createEl('p', { text: this.options.message });
		const row = new Setting(this.contentEl);
		const { choices } = this.options;
		for (const [i, choice] of choices.entries()) {
			row.addButton((b) => {
				b.setButtonText(choice.text).onClick(() => {
					this.answer(choice.value);
					this.close();
				});
				if (i === choices.length - 1) b.setCta();
			});
		}
	}

	onClose(): void {
		this.answer(null);
		this.contentEl.empty();
	}

	private answer(value: T | null): void {
		if (this.answered) return;
		this.answered = true;
		this.onAnswer(value);
	}
}

/** Asks a question with several answers; resolves the picked one's value, or null when the dialog is closed. */
export function choose<T>(app: App, options: ChoiceOptions<T>): Promise<T | null> {
	return new Promise((resolve) => new ChoiceModal(app, options, resolve).open());
}
