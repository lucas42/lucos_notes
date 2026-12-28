import mustache from "mustache";
import { readFile } from 'fs/promises';

async function getTemplate(templateid) {
	return readFile(`templates/${templateid}.mustache`, { encoding: 'utf8' });
}

async function getAllTemplates() {
	const [listTemplate, phrasebookTemplate, listoflistsTemplate, errorTemplate] = await Promise.all([
		getTemplate('list'),
		getTemplate('phrasebook'),
		getTemplate('listoflists'),
		getTemplate('error'),
	]);
	return {
		'list': listTemplate,
		'phrasebook': phrasebookTemplate,
		'listoflists': listoflistsTemplate,
		'error': errorTemplate,
	}
}

export default async function templateEngine(filePath, data, callback) {
	const template = await readFile(filePath, { encoding: 'utf8' });
	const html = mustache.render(template, data, await getAllTemplates());
	callback(null, html);
}