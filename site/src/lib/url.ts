/** Prefixa caminhos internos com o base do site (links em .astro e arquivos de public/ não recebem sozinhos). */
export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
