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

	it('has no rule for [x] or [X]', () => {
		expect(css).not.toMatch(/klaar-checkboxes[^{]*data-task="[xX]"/);
	});

	it('scopes every data-task checkbox rule to body.klaar-checkboxes', () => {
		for (const selector of selectorsMentioning(css, 'task-list-item-checkbox[data-task')) {
			expect(selector.trim().startsWith('body.klaar-checkboxes')).toBe(true);
		}
	});
});
