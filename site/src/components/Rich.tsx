import { Fragment, type ReactNode } from 'react';

/** Texto curto com **negrito** e `código`, o único markdown dos casos. */
export function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) =>
    part.startsWith('**') ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : part.startsWith('`') ? (
      <code key={i}>{part.slice(1, -1)}</code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export default function Rich({ text }: { text: string }) {
  return <>{inline(text)}</>;
}
