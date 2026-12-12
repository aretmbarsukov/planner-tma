import type { Effort } from '../api/types';

export const EFFORT: Record<Effort, { label: string; hint: string; bars: number }> = {
  easy: { label: 'Легко', hint: '1–2 години', bars: 1 },
  medium: { label: 'Середньо', hint: '1–2 дні', bars: 2 },
  hard: { label: 'Складно', hint: 'велика фіча', bars: 3 },
};
export const EFFORTS: Effort[] = ['easy', 'medium', 'hard'];

const rules = new Intl.PluralRules('uk-UA');

type Forms = [one: string, few: string, many: string];

export function pluralWord(n: number, [one, few, many]: Forms): string {
  const rule = rules.select(n);
  return rule === 'one' ? one : rule === 'few' ? few : many;
}

/** plural(5, ['ідея', 'ідеї', 'ідей']) -> "5 ідей" */
export const plural = (n: number, forms: Forms): string => `${n} ${pluralWord(n, forms)}`;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** SQLite stores "YYYY-MM-DD HH:MM:SS" in UTC. */
export function formatDate(value: string): string {
  const date = new Date(`${value.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (days === 0) return date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  if (days === 1) return 'вчора';
  return date.toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}

export function formatTimer(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export type TextBlock = { type: 'text'; text: string } | { type: 'steps'; items: string[] };

/** Turns "1. …\n2. …" lines into step lists and leaves the rest as paragraphs. */
export function parseBlocks(text: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim().replace(/\*\*/g, '');
    if (!line) continue;
    const step = /^(?:\d+[.)]|[-•*])\s+(.+)$/.exec(line);
    const last = blocks[blocks.length - 1];
    if (!step) blocks.push({ type: 'text', text: line });
    else if (last?.type === 'steps') last.items.push(step[1]);
    else blocks.push({ type: 'steps', items: [step[1]] });
  }
  return blocks;
}

const HUES = [255, 40, 155, 320, 85, 205, 10, 285];
/** Each project keeps its own colour everywhere; IDs never change, so neither does the colour. */
export const projectHue = (projectId: number): number => HUES[(projectId - 1) % HUES.length];
