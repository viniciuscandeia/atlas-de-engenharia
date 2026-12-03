import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// O atlas inteiro: tópicos e INDICE.md de assunto e de grupo. 'banco-de-dados/INDICE.md' vira 'banco-de-dados'.
const atlas = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: '../assuntos',
    generateId: ({ entry }) => entry.replace(/\.md$/, '').replace(/\/INDICE$/, ''),
  }),
  schema: z.object({
    assunto: z.string(),
    topico: z.string().optional(),
    resumo: z.string(),
    quando_ler: z.string().optional(),
    relacionados: z.array(z.string()).optional(),
  }),
});

export const collections = { atlas };
