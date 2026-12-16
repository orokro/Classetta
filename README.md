# Classetta

*One Model, Many Languages.* Design a class once, then see it written out in Java, C#, Python, Ruby, PHP, JavaScript, VB, Perl, C++ and Swift.

Live at [classetta.com](https://classetta.com/).

## Building

You need Node 20.19 or newer (`.nvmrc` says 22). Then:

```sh
npm ci          # install the exact versions in package-lock.json
npm run dev     # dev server with live reload, http://localhost:5173
npm run build   # build the site into dist/
npm run preview # serve dist/ to check the build
```

The build is [Vite](https://vite.dev/) plus [Dart Sass](https://sass-lang.com/). These are the only two dependencies.

## Deploying

`dist/` is the whole site as plain static files with relative paths. Upload its contents to the web root (on the server, `/srv/www/classetta.com/public_html/`).

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | The page. Vite uses it as the entry point. |
| `js_raw/main.js` | JS entry point. It imports the SASS and starts `ClassDesignApp`. |
| `js_raw/` | The app, as ES modules. |
| `js_raw/code_generators/` | One `CodeGenerator` subclass per language. |
| `sass/style.scss` | Stylesheet entry point. It imports the other `.scss` files. |
| `public/` | Copied into `dist/` as-is: images, favicons, the highlight.js themes in `css/hljs/`, and jQuery 1.8.3 and highlight.js in `js/extern/` (still plain globals). |
| `sample_code/` | The "Show Extra Code Samples" snippets, one `.txt` per language. The generators import them as text (`?raw`), so editing the `.txt` is all it takes. |
| `tools/` | Scripts for checking the generators (see below). |

### Adding a language

1. Add `js_raw/code_generators/FooCodeGenerator.js` with a class that extends `CodeGenerator`. Copy an existing one to start.
2. Add `sample_code/Foo.txt` and have `buildExtraSamplesCode()` return it.
3. Add a `<li id="tab_Foo">` to `#topTabs` in `index.html`. `TabManager` creates the matching `#tabPage_Foo` itself. Then add the tab's colour and icon in `sass/tabbed_area.scss`. The icons come from `public/img/Icon_Sprites*.png`.
4. Import it in `js_raw/ClassDesignApp.js` and push it onto `this.codeGenerators` along with its tab page.
5. Add it to `gens` in `tools/dump-generated.mjs`, and give it a case in `tools/check-generated.sh` (see below).

## Checking the generators

`tools/check-generated.sh` runs what every generator writes through the language's real compiler or interpreter: javac, the .NET C# and VB compilers, python3, ruby, php, node, tsc, perl, g++ and swiftc. It uses the demo classes plus the test classes in `tools/testClasses.mjs`, and checks that the extra code samples parse. Run it on Linux or WSL, with whichever of those tools you have:

```sh
npm run dump-generated            # writes tools/out/<Language>/<Class>.<ext>
bash tools/check-generated.sh     # or name languages: bash tools/check-generated.sh Java Python
```

VB6 is the only language it can't check.

## History

The project was written in 2015 with a gulp + Babel 5 build. That build no longer installs. In 2026 it moved to Vite, and the scripts became ES modules instead of being joined into one global `script.js`. The site looks and behaves the same as before.
