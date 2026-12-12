import { useEffect } from 'react';

interface Options {
  onCompose: (mode: 'text' | 'voice') => void;
  onSearch: () => void;
  onClose: () => void;
  onOpenIdea: (id: number) => void;
}

/** Keyboard shortcuts; letters are matched by physical key, so they work in the Ukrainian layout too. */
export function useShortcuts({ onCompose, onSearch, onClose, onOpenIdea }: Options): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea');
      if (typing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]')) return;

      if (e.code === 'KeyN' || e.code === 'KeyM') {
        e.preventDefault();
        onCompose(e.code === 'KeyN' ? 'text' : 'voice');
      } else if (e.code === 'Slash') {
        e.preventDefault();
        onSearch();
        // The list may have to be mounted first
        requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-shortcut="search"]')?.click());
      } else if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const cards = [...document.querySelectorAll<HTMLElement>('[data-idea]')];
        if (cards.length === 0) return;
        e.preventDefault();
        const current = cards.findIndex((card) => card.hasAttribute('aria-current'));
        const step = e.key === 'ArrowDown' ? 1 : -1;
        const next = cards[current < 0 ? 0 : Math.min(cards.length - 1, Math.max(0, current + step))];
        next.scrollIntoView({ block: 'nearest' });
        onOpenIdea(Number(next.dataset.idea));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });
}
