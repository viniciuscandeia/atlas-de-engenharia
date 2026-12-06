import { Fragment, type ReactNode } from 'react';

/** Termo já ensinado: forma em minúsculas -> link para a página de conceitos e definição curta. */
export type Termos = Map<string, { href: string; titulo: string }>;

/** Texto curto com **negrito** e `código`, o único markdown dos casos. Negrito que é termo ensinado vira link. */
export function inline(text: string, termos?: Termos): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**')) {
      const palavra = part.slice(2, -2);
      const t = termos?.get(palavra.toLowerCase());
      return t ? (
        <a key={i} className="termo" href={t.href} title={t.titulo}>
          <strong>{palavra}</strong>
        </a>
      ) : (
        <strong key={i}>{palavra}</strong>
      );
    }
    return part.startsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : <Fragment key={i}>{part}</Fragment>;
  });
}

export default function Rich({ text }: { text: string }) {
  return <>{inline(text)}</>;
}
