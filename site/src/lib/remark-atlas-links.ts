import fs from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';
import { atlasTitle } from './url';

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
      const alvo = [path.join(ATLAS_ROOT, `${id}.md`), path.join(ATLAS_ROOT, id, 'INDICE.md')].find((f) => fs.existsSync(f));
      if (id !== '' && !alvo) throw new Error(`[atlas] ${path.relative(ATLAS_ROOT, filePath)}: link para "${url}" não existe`);
      node.url = `${prefix}/atlas/${id ? `${id}/` : ''}${frag ? `#${frag}` : ''}`;
      // "Ver 01, 04": o número sozinho não diz o destino (WCAG 2.4.4); o nome acessível começa pelo número visível.
      const rotulo = node.children.length === 1 && node.children[0].type === 'text' ? node.children[0].value.trim() : '';
      if (alvo && /^\d{1,3}$/.test(rotulo)) {
        node.data = { ...node.data, hProperties: { ...node.data?.hProperties, ariaLabel: `${rotulo}: ${atlasTitle(fs.readFileSync(alvo, 'utf8'), id)}` } };
      }
    });

    // Checklist: a caixa de seleção desabilitada do GFM vira marca de texto (☐/☑) escondida do leitor de tela;
    // o leitor ouve a lista, não 18 "caixas de seleção esmaecidas".
    visit(tree, 'list', (list: any) => {
      if (!list.children.some((i: any) => typeof i.checked === 'boolean')) return;
      list.data = { ...list.data, hProperties: { className: ['contains-task-list'] } };
      for (const item of list.children) {
        if (typeof item.checked !== 'boolean') continue;
        const marca = {
          type: 'marcaChecklist',
          data: { hName: 'span', hProperties: { className: ['marca-checklist'], ariaHidden: 'true' } },
          children: [{ type: 'text', value: item.checked ? '☑' : '☐' }],
        };
        item.checked = null;
        item.data = { ...item.data, hProperties: { className: ['task-list-item'] } };
        const p = item.children[0];
        if (p?.type === 'paragraph') p.children.unshift(marca, { type: 'text', value: ' ' });
        else item.children.unshift(marca);
      }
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
