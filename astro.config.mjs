// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages: https://hubbit005.github.io/candy-fitness-demo-Paulina-/
export default defineConfig({
  site: 'https://hubbit005.github.io',
  base: '/candy-fitness-demo-Paulina-/',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
});
