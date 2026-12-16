// Runs every code generator outside the browser and writes what it produces for a set of test
// classes to tools/out/<Language>/<Class>.<ext>, so the output can be read, diffed, and fed to real compilers.
//
//   node tools/dump-generated.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { register } from 'node:module';

// the generators import their sample code with Vite's ?raw suffix
register('./raw-loader.mjs', import.meta.url);

// The generators touch jQuery only to set up their DOM; a do-nothing stand-in is enough here.
const stub = new Proxy(function () {}, { get: (t, k) => (k === 'length' ? 0 : stub), apply: () => stub });
globalThis.$ = () => stub;
globalThis.hljs = { highlightBlock() {} };

const { demoClasses } = await import('../js_raw/demoClasses.js');
const { testClasses } = await import('./testClasses.mjs');
const gens = {
	Java: 'JavaCodeGenerator', CSharp: 'CSharpCodeGenerator', Python: 'PythonCodeGenerator', Ruby: 'RubyCodeGenerator',
	PHP: 'PHPCodeGenerator', VanillaJS: 'VanillaJSCodeGenerator', ES6: 'ES6CodeGenerator', TypeScript: 'TypeScriptCodeGenerator',
	VB6: 'VB6CodeGenerator', VBNet: 'VBNetCodeGenerator', Perl: 'PerlCodeGenerator', Cpp: 'CppCodeGenerator', Swift: 'SwiftCodeGenerator',
	Kotlin: 'KotlinCodeGenerator', Go: 'GoCodeGenerator', Rust: 'RustCodeGenerator', Dart: 'DartCodeGenerator',
	ObjC: 'ObjCCodeGenerator', Lua: 'LuaCodeGenerator', Scala: 'ScalaCodeGenerator', FSharp: 'FSharpCodeGenerator',
};
const ext = { Java: 'java', CSharp: 'cs', Python: 'py', Ruby: 'rb', PHP: 'php', VanillaJS: 'js', ES6: 'js', TypeScript: 'ts', VB6: 'cls', VBNet: 'vb', Perl: 'pm', Cpp: 'cpp', Swift: 'swift',
	Kotlin: 'kt', Go: 'go', Rust: 'rs', Dart: 'dart', ObjC: 'm', Lua: 'lua', Scala: 'scala', FSharp: 'fs' };

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, 'out');


// the generators build HTML-ish text (entities, <hr>); turn it back into plain source
const unhtml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

const classes = {
	ThoroughDemo: demoClasses.CompleteDemo(),
	RoboKitty: demoClasses.RoboKitty(),
	...Object.fromEntries(Object.entries(testClasses).map(([k, f]) => [k, f()])),
};

// pick languages on the command line, or do them all
const only = process.argv.slice(2);
for (const [lang, file] of Object.entries(gens)) {
	if (only.length && !only.includes(lang)) continue;
	const mod = await import(`../js_raw/code_generators/${file}.js`);
	const gen = new mod[file](stub);
	fs.rmSync(path.join(outDir, lang), { recursive: true, force: true });
	fs.mkdirSync(path.join(outDir, lang), { recursive: true });
	for (const [name, item] of Object.entries(classes)) {
		const code = gen.buildCode(item, gen.inspect(item));
		fs.writeFileSync(path.join(outDir, lang, `${name}.${ext[lang]}`), unhtml(code) + '\n');
	}
	fs.writeFileSync(path.join(outDir, lang, `_extras.${ext[lang]}`), unhtml(gen.buildExtraSamplesCode()) + '\n');
	fs.writeFileSync(path.join(outDir, lang, `_empty.${ext[lang]}`), unhtml(gen.buildDefaultComment()) + '\n');
}
console.log('wrote', outDir);
