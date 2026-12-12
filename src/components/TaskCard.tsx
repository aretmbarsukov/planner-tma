import { motion } from 'framer-motion';
import type { Task } from '../data/types';
import { haptics } from '../tma/haptics';

interface Props {
  task: Task;
  onToggle: (id: string) => void;
  onMore: (task: Task) => void;
}

const PRIORITY_LABEL = { low: 'Низький', medium: 'Середній', high: 'Високий' } as const;
const PRIORITY_DOT = { low: 'bg-hint', medium: 'bg-link', high: 'bg-danger' } as const;

function formatDue(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
}

export function TaskCard({ task, onToggle, onMore }: Props) {
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.18 }}
      className="flex items-center gap-1 rounded-2xl border border-line bg-card pl-1 pr-1"
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={`Виконано: ${task.title}`}
        onClick={() => {
          haptics.notify(task.done ? 'warning' : 'success');
          onToggle(task.id);
        }}
        className="flex h-12 w-12 shrink-0 items-center justify-center"
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
            task.done ? 'border-accent bg-accent text-accent-fg' : 'border-hint'
          }`}
        >
          {task.done && (
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
      </button>
      <div className="min-w-0 flex-1 py-3">
        <p className={`truncate font-medium ${task.done ? 'text-hint line-through' : 'text-fg'}`}>{task.title}</p>
        <p className="mt-0.5 flex items-center gap-2 text-sm text-hint">
          <span className={`h-2 w-2 rounded-full ${PRIORITY_DOT[task.priority]}`} aria-hidden />
          <span>{PRIORITY_LABEL[task.priority]}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{task.subject}</span>
          <span aria-hidden>·</span>
          <span>{formatDue(task.due)}</span>
        </p>
      </div>
      <button
        type="button"
        aria-label="Дії із завданням"
        onClick={() => {
          haptics.impact('light');
          onMore(task);
        }}
        className="flex h-12 w-12 shrink-0 items-center justify-center text-hint"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
    </motion.li>
  );
}
