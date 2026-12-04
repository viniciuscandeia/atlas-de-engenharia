import fs from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';

// Ajusta o markdown do atlas para o site:
// - links relativos entre tópicos viram rotas do site (o #fragmento fica); destino inexistente falha o build;
// - link para fora de assuntos/ (README, docs) vira texto;
// - HTML cru vira texto (o atlas usa placeholders como <alternativas>, que sumiriam).

const ATLAS_ROOT = path.resolve(process.cwd(), '../assuntos');

interface Options {
  base: string;
}

export function remarkAtlasLinks({ base }: Options) {
  const prefix = base.replace(/\/$/, '');
  return (tree: any, file: any) => {
    const filePath: string | undefined = file.path ?? file.history?.[0];
    if (!filePath || !filePath.startsWith(ATLAS_ROOT)) return;
    const dir = path.dirname(filePath);

    // O h1 é renderizado pelo template (antes do resumo); tira o do markdown.
    const h1 = tree.children.findIndex((n: any) => n.type === 'heading' && n.depth === 1);
    if (h1 !== -1) tree.children.splice(h1, 1);

    visit(tree, 'html', (node: any) => {
      if (node.value.startsWith('<!--')) {
        node.type = 'text';
        node.value = '';
        return;
      }
      node.type = 'text';
    });

    visit(tree, 'link', (node: any, index, parent: any) => {
      const url: string = node.url;
      if (/^[a-z]+:/i.test(url) || url.startsWith('#')) return;
      const [target, frag] = url.split('#');
      const abs = path.resolve(dir, target);
      const rel = path.relative(ATLAS_ROOT, abs);
      if (rel.startsWith('..')) {
        if (parent && index !== undefined) {
          parent.children.splice(index, 1, ...node.children);
          return index;
        }
        return;
      }
      const id = rel.replace(/\.md$/, '').replace(/\/?(INDICE)?$/, '');
      const existe = id === '' || fs.existsSync(path.join(ATLAS_ROOT, `${id}.md`)) || fs.existsSync(path.join(ATLAS_ROOT, id, 'INDICE.md'));
      if (!existe) throw new Error(`[atlas] ${path.relative(ATLAS_ROOT, filePath)}: link para "${url}" não existe`);
      node.url = `${prefix}/atlas/${id ? `${id}/` : ''}${frag ? `#${frag}` : ''}`;
    });

    // Tabela larga rola de lado dentro de um envoltório; quando de fato rola, o Base.astro o torna região
    // focável e rotulada (teclado no Safari). A tabela segue display: table, com a semântica no VoiceOver.
    // Rótulo: o título que vem antes.
    const texto = (n: any): string => n.value ?? (n.children ?? []).map(texto).join('');
    visit(tree, 'table', (node: any, index, parent: any) => {
      if (!parent || index === undefined || parent.type === 'tabela') return;
      const titulo = parent.children.slice(0, index).findLast((n: any) => n.type === 'heading');
      const rotulo = titulo ? `Tabela: ${texto(titulo)}` : 'Tabela';
      parent.children[index] = {
        type: 'tabela',
        data: { hName: 'div', hProperties: { className: ['tabela'], dataRotulo: rotulo } },
        children: [node],
      };
    });
  };
}
