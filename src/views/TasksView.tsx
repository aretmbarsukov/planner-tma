import { AnimatePresence } from 'framer-motion';
import type { Task } from '../data/types';
import { TaskCard } from '../components/TaskCard';

interface Props {
  tasks: Task[];
  onToggle: (id: string) => void;
  onMore: (task: Task) => void;
  title?: string;
  emptyText?: string;
}

export function TasksView({ tasks, onToggle, onMore, title = 'Завдання', emptyText = 'Завдань немає' }: Props) {
  const sorted = [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due));
  return (
    <section className="p-4">
      <h1 className="mb-3 text-2xl font-bold">{title}</h1>
      {sorted.length === 0 ? (
        <p className="py-10 text-center text-hint">{emptyText}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {sorted.map((t) => (
              <TaskCard key={t.id} task={t} onToggle={onToggle} onMore={onMore} />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
