import { motion } from 'framer-motion';
import type { Lesson } from '../data/types';

const KIND_LABEL = { lecture: 'Лекція', practice: 'Практика', lab: 'Лабораторна' } as const;

export function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="flex gap-3 rounded-2xl border border-line bg-card p-3"
    >
      <div className="w-14 shrink-0 text-center tabular-nums">
        <p className="font-semibold">{lesson.start}</p>
        <p className="text-sm text-hint">{lesson.end}</p>
      </div>
      <div className="w-0.5 shrink-0 rounded-full bg-accent" aria-hidden />
      <div className="min-w-0">
        <p className="truncate font-medium">{lesson.title}</p>
        <p className="text-sm text-hint">
          {KIND_LABEL[lesson.kind]} · {lesson.room}
        </p>
      </div>
    </motion.li>
  );
}
