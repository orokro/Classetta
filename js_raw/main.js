// Entry point: Vite builds this (plus everything it imports) into the site's JS bundle.
// jQuery ($) and highlight.js (hljs) are still plain globals, loaded by <script> tags in index.html.
import '../sass/style.scss';
import { ClassDesignApp } from './ClassDesignApp.js';
import { registerExtraHighlightLanguages } from './extraHighlightLanguages.js';

// teach the bundled highlight.js the languages it doesn't know
registerExtraHighlightLanguages(window.hljs);

$(document).ready(function(){
	window.app = new ClassDesignApp();
});
