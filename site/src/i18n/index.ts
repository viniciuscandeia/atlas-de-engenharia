import type { Locale } from '../cases/types';
import { t as pt } from './pt-br';
import { t as en } from './en';

export const strings = { 'pt-br': pt, en };
export const htmlLang: Record<Locale, string> = { 'pt-br': 'pt-BR', en: 'en' };

/** Idioma pela URL: tudo sob /en/ é inglês. */
export const localeOf = (u: URL): Locale => (/\/en(\/|$)/.test(u.pathname) ? 'en' : 'pt-br');

/** Troca {chave} pelo valor. */
export const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
