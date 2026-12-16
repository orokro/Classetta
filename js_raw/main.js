// Entry point: Vite builds this (plus everything it imports) into the site's JS bundle.
// jQuery ($) and highlight.js (hljs) are still plain globals, loaded by <script> tags in index.html.
import '../sass/style.scss';
import { ClassDesignApp } from './ClassDesignApp.js';

$(document).ready(function(){
	window.app = new ClassDesignApp();
});
