// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: 'https://kyleaddis.com',
	vite: {
		// corrode ships TypeScript source, which Node can't run from node_modules:
		// let Vite compile it when pages are rendered at build time.
		ssr: { noExternal: ['corrode'] },
	},
});
