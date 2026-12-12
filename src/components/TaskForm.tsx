import { useState } from 'react';
import type { Priority, Task } from '../data/types';
import { haptics } from '../tma/haptics';
import { Button } from './Button';

interface Props {
  onSubmit: (task: Omit<Task, 'id' | 'done'>) => void;
}

const PRIORITIES: { id: Priority; label: string }[] = [
  { id: 'low', label: 'Низький' },
  { id: 'medium', label: 'Середній' },
  { id: 'high', label: 'Високий' },
];

const MAX_TITLE = 120;

export function TaskForm({ onSubmit }: Props) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [due, setDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<Priority>('medium');

  const trimmed = title.trim();
  const valid = trimmed.length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(due);

  const field =
    'w-full rounded-xl border border-line bg-surface px-3 py-3 text-fg placeholder:text-hint';

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) {
          haptics.notify('error');
          return;
        }
        haptics.notify('success');
        onSubmit({ title: trimmed, subject: subject.trim() || 'Загальне', due, priority });
      }}
    >
      <input
        className={field}
        placeholder="Назва завдання"
        value={title}
        maxLength={MAX_TITLE}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Назва завдання"
        // 16px+ prevents iOS from zooming the page on focus.
        style={{ fontSize: 16 }}
      />
      <input
        className={field}
        placeholder="Предмет"
        value={subject}
        maxLength={60}
        onChange={(e) => setSubject(e.target.value)}
        aria-label="Предмет"
        style={{ fontSize: 16 }}
      />
      <input
        className={field}
        type="date"
        value={due}
        onChange={(e) => setDue(e.target.value)}
        aria-label="Термін"
        style={{ fontSize: 16 }}
      />
      <div role="radiogroup" aria-label="Пріоритет" className="flex gap-2">
        {PRIORITIES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={priority === p.id}
            onClick={() => {
              haptics.selection();
              setPriority(p.id);
            }}
            className={`min-h-11 flex-1 rounded-xl border text-sm font-medium ${
              priority === p.id ? 'border-accent bg-accent text-accent-fg' : 'border-line bg-surface text-fg'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <Button type="submit" disabled={!valid} className="disabled:opacity-50">
        Додати
      </Button>
    </form>
  );
}
