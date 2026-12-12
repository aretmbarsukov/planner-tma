import { motion } from 'framer-motion';
import { haptics } from '../tma/haptics';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface Props {
  items: NavItem[];
  active: string;
  onChange: (id: string) => void;
}

export function NavBar({ items, active, onChange }: Props) {
  return (
    <nav
      aria-label="Основна навігація"
      className="flex shrink-0 border-t border-line bg-bg"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {items.map((item) => {
        const selected = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={selected ? 'page' : undefined}
            onClick={() => {
              if (!selected) {
                haptics.selection();
                onChange(item.id);
              }
            }}
            className={`relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium ${
              selected ? 'text-link' : 'text-hint'
            }`}
          >
            {selected && (
              <motion.span
                layoutId="nav-indicator"
                className="absolute top-0 h-0.5 w-8 rounded-full bg-accent"
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
            <span className="h-6 w-6">{item.icon}</span>
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
