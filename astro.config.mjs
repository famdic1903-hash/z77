import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// GitHub Pages 项目页：https://famdic1903-hash.github.io/z77/
// 以后绑独立域名时，把 site 改域名、base 改成 '/'
export default defineConfig({
  site: 'https://famdic1903-hash.github.io',
  base: '/z77',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
});
