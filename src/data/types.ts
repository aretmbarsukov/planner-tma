export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  subject: string;
  /** ISO date (YYYY-MM-DD) */
  due: string;
  priority: Priority;
  done: boolean;
}

export interface Lesson {
  id: string;
  title: string;
  room: string;
  /** 0 = Monday ... 6 = Sunday */
  weekday: number;
  start: string; // HH:MM
  end: string; // HH:MM
  kind: 'lecture' | 'practice' | 'lab';
}
