import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['tests/**/*.test.ts'],
		// Lets tests/styles read styles.css with `?raw` (Vitest blanks CSS by default).
		css: { include: [/styles\.css/] },
	},
});
