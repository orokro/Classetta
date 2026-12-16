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
| `sample_code/` | Source text for the "Show Extra Code Samples" snippets. `makeJavaString.py` turns them into JS strings. |

### Adding a language

1. Add `js_raw/code_generators/FooCodeGenerator.js` with a class that extends `CodeGenerator`. Copy an existing one to start.
2. Import it in `js_raw/ClassDesignApp.js` and push it onto `this.codeGenerators` along with its tab page.
3. Add a `<li id="tab_Foo">` to `#topTabs` in `index.html`. `TabManager` creates the matching `#tabPage_Foo` itself. Then add the tab's colour and icon in `sass/tabbed_area.scss`. The icons come from `public/img/Icon_Sprites*.png`.

## History

The project was written in 2015 with a gulp + Babel 5 build. That build no longer installs. In 2026 it moved to Vite, and the scripts became ES modules instead of being joined into one global `script.js`. The site looks and behaves the same as before.
