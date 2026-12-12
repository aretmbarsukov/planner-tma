import { useState } from 'react';
import { MOCK_LESSONS } from '../data/mock';
import { LessonCard } from '../components/LessonCard';
import { haptics } from '../tma/haptics';

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

export function ScheduleView() {
  const [day, setDay] = useState(() => (new Date().getDay() + 6) % 7);
  const lessons = MOCK_LESSONS.filter((l) => l.weekday === day).sort((a, b) => a.start.localeCompare(b.start));

  return (
    <section className="p-4">
      <h1 className="mb-3 text-2xl font-bold">Розклад</h1>
      <div role="tablist" aria-label="День тижня" className="mb-3 flex gap-1">
        {DAYS.map((d, i) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={i === day}
            onClick={() => {
              haptics.selection();
              setDay(i);
            }}
            className={`min-h-11 flex-1 rounded-xl text-sm font-medium ${
              i === day ? 'bg-accent text-accent-fg' : 'bg-card text-fg'
            }`}
          >
            {d}
          </button>
        ))}
      </div>
      {lessons.length === 0 ? (
        <p className="py-10 text-center text-hint">Пар немає</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {lessons.map((l) => (
            <LessonCard key={l.id} lesson={l} />
          ))}
        </ul>
      )}
    </section>
  );
}
