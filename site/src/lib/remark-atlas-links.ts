import path from 'node:path';
import { visit } from 'unist-util-visit';

// Ajusta o markdown do atlas para o site:
// - links relativos entre tópicos viram rotas do site; link para tópico não publicado vira texto;
// - HTML cru vira texto (o atlas usa placeholders como <alternativas>, que sumiriam).

const ATLAS_ROOT = path.resolve(process.cwd(), '../assuntos');

interface Options {
  base: string;
  published: Set<string>;
}

export function remarkAtlasLinks({ base, published }: Options) {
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
      const [target] = url.split('#');
      const abs = path.resolve(dir, target);
      const id = path.relative(ATLAS_ROOT, abs).replace(/\.md$/, '').replace(/\/(INDICE)?$/, '');
      if (published.has(id)) {
        node.url = `${prefix}/atlas/${id}/`;
      } else if (parent && index !== undefined) {
        parent.children.splice(index, 1, ...node.children);
        return index;
      }
    });
  };
}
