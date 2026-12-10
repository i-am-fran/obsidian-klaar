import { describe, expect, test } from 'vitest';
import { isPlainTextLine, textColumn } from '../../src/core/textColumn';

const sizer = { left: 100, paddingLeft: 0 };
const line = (left: number, width: number, paddingLeft = 0, paddingRight = 0) => ({ left, width, paddingLeft, paddingRight });

describe('textColumn', () => {
	test('a theme that narrows the sizer itself: the text fills it', () => {
		expect(textColumn(sizer, line(100, 700))).toEqual({ start: 0, width: 700 });
	});
	test('a theme that pads the content or gives each line margins: the section moves in with the text', () => {
		expect(textColumn(sizer, line(124, 652))).toEqual({ start: 24, width: 652 });
	});
	test("the line's own padding is not text", () => {
		expect(textColumn(sizer, line(100, 700, 6, 2))).toEqual({ start: 6, width: 692 });
	});
	test("measured from the sizer's content edge, where the section's margin starts", () => {
		expect(textColumn({ left: 100, paddingLeft: 16 }, line(116, 358))).toEqual({ start: 0, width: 358 });
	});
	test('rounds to whole pixels', () => {
		expect(textColumn(sizer, line(124.4, 651.6))).toEqual({ start: 24, width: 652 });
	});
	test('null when the line is not laid out (a hidden tab)', () => {
		expect(textColumn(sizer, line(0, 0))).toBeNull();
	});
});

describe('isPlainTextLine', () => {
	test('a paragraph or heading line starts at the text column', () => {
		expect(isPlainTextLine(['cm-line'])).toBe(true);
		expect(isPlainTextLine(['cm-line', 'HyperMD-header', 'HyperMD-header-1'])).toBe(true);
	});
	test('a list, task, quote or code line is indented', () => {
		expect(isPlainTextLine(['cm-line', 'HyperMD-list-line', 'HyperMD-list-line-1', 'HyperMD-task-line'])).toBe(false);
		expect(isPlainTextLine(['cm-line', 'HyperMD-quote', 'HyperMD-quote-1'])).toBe(false);
		expect(isPlainTextLine(['cm-line', 'HyperMD-codeblock', 'HyperMD-codeblock-bg'])).toBe(false);
	});
});
