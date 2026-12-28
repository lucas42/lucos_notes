import path from 'path';
import { fileURLToPath } from 'url';
import templateEngine from '../src/server/templates.js';

// `src/server/templates.js` resolves templates relative to the process'
// working directory (`templates/<id>.mustache`), because in production the
// contents of `src/` are copied to the container's working directory. Jest
// runs from the repo root, so the tests point the working directory at `src`
// for the duration of this file, and restore it afterwards.
const SRC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');

function renderPage(data) {
	return new Promise((resolve, reject) => {
		templateEngine('templates/page.mustache', data, (error, html) => {
			if (error) reject(error);
			else resolve(html);
		});
	});
}

// One entry per page type the server can render. `pagetype` selects the
// partial `page.mustache` includes with `{{> *pagetype}}`, so a page type
// missing from the server's template list silently renders an empty page —
// which is exactly what happened to phrasebook pages (#621). Each case
// therefore asserts on content that only exists inside that page type's
// partial.
const PAGES = [
	{
		pagetype: 'list',
		data: {
			pagetype: 'list',
			name: 'Shopping',
			slug: 'shopping',
			type: 'todo',
			items: [{ uuid: 'item-1', name: 'Buy milk', icon: '🥛' }],
		},
		content: ['Buy milk', 'new-item-button', 'View all'],
	},
	{
		pagetype: 'phrasebook',
		data: {
			pagetype: 'phrasebook',
			name: 'French',
			slug: 'french',
			type: 'phrasebook',
			items: [{ uuid: 'phrase-1', name: 'Bonjour', translation: 'Hello' }],
		},
		content: ['<main id="phrasebook">', 'Bonjour', 'Hello', 'new-phrase-button'],
	},
	{
		pagetype: 'listoflists',
		data: {
			pagetype: 'listoflists',
			name: 'Lists',
			listType: 'todo',
			listTypes: [{ slug: 'todo', current: true }],
			lists: [{ slug: 'shopping', name: 'Shopping', type: 'todo', icon: '🛒' }],
		},
		content: ['Shopping', 'new-list-button', 'edit-list-button'],
	},
	{
		pagetype: 'error',
		data: {
			pagetype: 'error',
			name: 'Error',
			message: 'Something went wrong',
		},
		content: ['error-message', 'Something went wrong'],
	},
];

describe('server template engine', () => {
	let originalCwd;

	beforeAll(() => {
		originalCwd = process.cwd();
		process.chdir(SRC_DIR);
	});

	afterAll(() => {
		process.chdir(originalCwd);
	});

	test.each(PAGES)('renders the $pagetype page with its content', async ({ pagetype, data, content }) => {
		const html = await renderPage(data);

		expect(html).toContain(`data-type="${pagetype}"`);
		for (const expected of content) {
			expect(html).toContain(expected);
		}
	});
});
