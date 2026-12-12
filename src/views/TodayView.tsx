import { MOCK_LESSONS } from '../data/mock';
import type { Task } from '../data/types';
import { LessonCard } from '../components/LessonCard';
import { TasksView } from './TasksView';

interface Props {
  tasks: Task[];
  onToggle: (id: string) => void;
  onMore: (task: Task) => void;
}

export function TodayView({ tasks, onToggle, onMore }: Props) {
  const now = new Date();
  const weekday = (now.getDay() + 6) % 7;
  const today = now.toISOString().slice(0, 10);
  const lessons = MOCK_LESSONS.filter((l) => l.weekday === weekday);
  const dueTasks = tasks.filter((t) => t.due <= today && !t.done);

  return (
    <>
      <section className="px-4 pt-4">
        <h1 className="text-2xl font-bold">Сьогодні</h1>
        <p className="text-hint">
          {now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <h2 className="mb-2 mt-4 font-semibold">Пари</h2>
        {lessons.length === 0 ? (
          <p className="rounded-2xl border border-line bg-card p-4 text-hint">Сьогодні пар немає</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {lessons.map((l) => (
              <LessonCard key={l.id} lesson={l} />
            ))}
          </ul>
        )}
      </section>
      <TasksView
        tasks={dueTasks}
        onToggle={onToggle}
        onMore={onMore}
        title="До здачі"
        emptyText="Усе здано. Гарна робота!"
      />
    </>
  );
}
