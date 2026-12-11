import obsidianmd from 'eslint-plugin-obsidianmd';
import prettier from 'eslint-config-prettier/flat';
import globals from 'globals';
import { globalIgnores, defineConfig } from 'eslint/config';

export default defineConfig(
	globalIgnores([
		'node_modules',
		'dist',
		'esbuild.config.mjs',
		'version-bump.mjs',
		'versions.json',
		'main.js',
		'package.json',
		'package-lock.json',
		'tsconfig.json',
		'.claude',
		'.delta',
		'docs',
		'brag-output',
		'test-vaults',
		'scripts/test-vaults.mjs',
	]),
	{
		languageOptions: {
			globals: {
				...globals.browser,
			},
			parserOptions: {
				projectService: {
					allowDefaultProject: ['eslint.config.mts', 'manifest.json'],
				},
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.json'],
			},
		},
	},
	...obsidianmd.configs.recommended,
	// One import per module, with type-only names marked inline: import { foo, type Bar } from './baz'.
	{
		rules: {
			'no-duplicate-imports': 'error',
			'@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports', disallowTypeAnnotations: false }],
		},
	},
	// Last, so Prettier alone decides formatting.
	prettier,
);
