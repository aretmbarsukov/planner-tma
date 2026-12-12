import type { Lesson, Task } from './types';

function isoOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const MOCK_TASKS: Task[] = [
  { id: 't1', title: 'Лабораторна №3 з фізики', subject: 'Фізика', due: isoOffset(0), priority: 'high', done: false },
  { id: 't2', title: 'Реферат про мережеві протоколи', subject: 'Мережі', due: isoOffset(2), priority: 'medium', done: false },
  { id: 't3', title: 'Повторити інтеграли', subject: 'Математика', due: isoOffset(1), priority: 'medium', done: true },
  { id: 't4', title: 'Підготувати презентацію до семінару', subject: 'Історія', due: isoOffset(5), priority: 'low', done: false },
];

export const MOCK_LESSONS: Lesson[] = [
  { id: 'l1', title: 'Математичний аналіз', room: 'А-204', weekday: 0, start: '08:30', end: '10:05', kind: 'lecture' },
  { id: 'l2', title: 'Програмування', room: 'Лаб. 3', weekday: 0, start: '10:25', end: '12:00', kind: 'lab' },
  { id: 'l3', title: 'Фізика', room: 'Б-112', weekday: 1, start: '09:00', end: '10:35', kind: 'practice' },
  { id: 'l4', title: 'Мережі', room: 'А-310', weekday: 2, start: '12:20', end: '13:55', kind: 'lecture' },
  { id: 'l5', title: 'Історія України', room: 'В-101', weekday: 3, start: '10:25', end: '12:00', kind: 'lecture' },
  { id: 'l6', title: 'Програмування', room: 'Лаб. 3', weekday: 4, start: '08:30', end: '10:05', kind: 'lab' },
];
