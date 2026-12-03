// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { unified } from '@astrojs/markdown-remark';
import { remarkAtlasLinks } from './src/lib/remark-atlas-links.ts';
import { publishedAtlasIds } from './src/cases/index.ts';

const base = '/atlas-de-engenharia';

export default defineConfig({
  site: 'https://viniciuscandeia.com.br',
  base,
  trailingSlash: 'always',
  integrations: [react()],
  // Astro 7 usa o Sätteri por padrão, que não roda plugins remark.
  markdown: {
    processor: unified({
      remarkPlugins: [[remarkAtlasLinks, { base, published: publishedAtlasIds }]],
    }),
  },
});
