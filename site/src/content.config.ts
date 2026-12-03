import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { publishedAtlasIds } from './cases';

// Só os tópicos citados pelos casos entram no site.
const patterns = [...publishedAtlasIds].map((id) => `${id}.md`);

const atlas = defineCollection({
  loader: glob({
    pattern: patterns,
    base: '../assuntos',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.object({
    assunto: z.string(),
    topico: z.string(),
    resumo: z.string(),
    quando_ler: z.string().optional(),
    relacionados: z.array(z.string()).optional(),
  }),
});

export const collections = { atlas };
