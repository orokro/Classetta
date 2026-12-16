import { defineConfig } from 'vite';

export default defineConfig({
	// relative paths, so dist/ works from any folder on the server
	base: './',
	build: {
		outDir: 'dist',
		emptyOutDir: true,
		// don't minify the CSS: the minifier rewrites the old vendor-prefixed gradients
		// (-webkit-linear-gradient(top, ...)) and flips them upside down
		cssMinify: false,
	},
	css: {
		preprocessorOptions: {
			scss: {
				// the 2015 SASS uses @import and lighten()/darken(): still fine, just deprecated
				silenceDeprecations: ['import', 'global-builtin', 'color-functions'],
			},
		},
	},
});
