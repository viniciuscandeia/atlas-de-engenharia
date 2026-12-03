/** Prefixa caminhos internos com o base do site (links em .astro e arquivos de public/ não recebem sozinhos). */
export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Título de um tópico do atlas: o primeiro H1 do markdown (o frontmatter só traz o slug). */
export function atlasTitle(body: string | undefined, fallback: string): string {
  return body?.match(/^# (.+)$/m)?.[1].trim() ?? fallback;
}

/** Caminho de um item da trilha, sem o base: lição em /licoes/, caso em /casos/. */
export const itemPath = (i: { id: string; formato: 'licao' | 'caso' }) =>
  `/${i.formato === 'caso' ? 'casos' : 'licoes'}/${i.id}/`;
