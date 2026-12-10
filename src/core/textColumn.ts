/** The horizontal geometry of an element, as read from its bounding box and computed style. */
export interface LineBox {
	left: number;
	width: number;
	paddingLeft: number;
	paddingRight: number;
}

/**
 * Where a block inside the editor's sizer must sit to span the same columns as the note's text, given the sizer and one
 * of the note's text lines. Themes narrow the text in different ways (narrowing the sizer, padding the content, or giving
 * each line margins), but the line itself always shows where the text is. `start` is the left margin, counted from the
 * sizer's content edge. Null when the line isn't laid out, as in a hidden tab.
 */
export function textColumn(sizer: { left: number; paddingLeft: number }, line: LineBox): { start: number; width: number } | null {
	const width = line.width - line.paddingLeft - line.paddingRight;
	if (width <= 0) return null;
	return { start: Math.round(line.left + line.paddingLeft - sizer.left - sizer.paddingLeft), width: Math.round(width) };
}

/**
 * Editor line classes whose left padding is an indent, not the edge of the text: lists and tasks (a hanging indent),
 * quotes and code blocks. Such a line can't show where the text column starts.
 */
const INDENTED_LINE = ['HyperMD-list-line', 'HyperMD-quote', 'HyperMD-codeblock'];

/** Whether an editor line (by its class list) starts at the text column, so it can be measured for `textColumn`. */
export function isPlainTextLine(classes: string[]): boolean {
	return !classes.some((c) => INDENTED_LINE.includes(c));
}
