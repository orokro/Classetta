// Lets plain Node import files with Vite's "?raw" suffix (as a string), so the generators run outside Vite too.
import fs from 'node:fs';

export async function resolve(specifier, context, next) {
	if (specifier.endsWith('?raw')) {
		const resolved = await next(specifier.slice(0, -4), context);
		return { ...resolved, url: resolved.url + '?raw', shortCircuit: true };
	}
	return next(specifier, context);
}

export async function load(url, context, next) {
	if (url.endsWith('?raw')) {
		const text = fs.readFileSync(new URL(url.slice(0, -4)), 'utf8').replace(/\r\n/g, '\n').replace(/\n+$/, '');
		return { format: 'module', source: 'export default ' + JSON.stringify(text) + ';', shortCircuit: true };
	}
	return next(url, context);
}
