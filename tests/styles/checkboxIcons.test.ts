/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
// Vite's `?raw` hands over the file as a string (the lint rules forbid Node's fs).
import css from '../../styles.css?raw';

const MARKERS = ['/', '-', '>', '<', '?', 'I'];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');

/** Every selector (split on commas) of every rule whose selector list contains `needle`. */
function selectorsMentioning(source: string, needle: string): string[] {
	const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, '');
	const selectors: string[] = [];
	for (const match of withoutComments.matchAll(/([^{}]+)\{/g)) {
		const list = match[1] ?? '';
		if (list.includes(needle)) selectors.push(...list.split(','));
	}
	return selectors;
}

describe('checkbox icons', () => {
	it.each(MARKERS)('has an icon rule for [%s]', (m) => {
		const re = new RegExp(
			`body\\.klaar-checkboxes [^{]*input\\.task-list-item-checkbox\\[data-task="${escape(m)}"\\]:checked::?after\\s*\\{[^}]*-webkit-mask-image:\\s*url\\("data:image/svg\\+xml[^"]*<svg[^"]*"\\)`,
		);
		expect(css).toMatch(re);
	});

	// Reading mode puts `data-task` on the list item, not the checkbox (inside a <p> in a loose list).
	it.each(MARKERS)('covers reading mode for [%s]', (m) => {
		const li = `body.klaar-checkboxes li[data-task="${m}"]`;
		const rules = selectorsMentioning(css, `li[data-task="${m}"]`).map((s) => s.trim());
		expect(rules).toContain(`${li} > input.task-list-item-checkbox:checked::after`);
		expect(rules).toContain(`${li} > p > input.task-list-item-checkbox:checked::after`);
	});

	it('has no rule for [x] or [X]', () => {
		expect(css).not.toMatch(/klaar-checkboxes[^{]*data-task="[xX]"/);
	});

	it('scopes every data-task checkbox rule to body.klaar-checkboxes', () => {
		const selectors = [...selectorsMentioning(css, 'task-list-item-checkbox[data-task'), ...selectorsMentioning(css, 'li[data-task')];
		for (const selector of selectors) {
			expect(selector.trim().startsWith('body.klaar-checkboxes')).toBe(true);
		}
	});
});
