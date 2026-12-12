import { useCallback, useEffect, useState } from 'react';
import { MOCK_TASKS } from './mock';
import type { Priority, Task } from './types';

const KEY = 'planner-tma:tasks:v1';
const PRIORITIES: Priority[] = ['low', 'medium', 'high'];

function isTask(v: unknown): v is Task {
  if (!v || typeof v !== 'object') return false;
  const t = v as Record<string, unknown>;
  return (
    typeof t.id === 'string' &&
    typeof t.title === 'string' &&
    typeof t.subject === 'string' &&
    typeof t.due === 'string' &&
    typeof t.done === 'boolean' &&
    PRIORITIES.includes(t.priority as Priority)
  );
}

function load(): Task[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return MOCK_TASKS;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isTask)) return parsed;
  } catch {
    /* corrupted or unavailable storage: fall back to demo data */
  }
  return MOCK_TASKS;
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(tasks));
    } catch {
      /* quota or private mode: ignore */
    }
  }, [tasks]);

  const add = useCallback((t: Omit<Task, 'id' | 'done'>) => {
    const id = globalThis.crypto?.randomUUID?.() ?? `t${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
    setTasks((prev) => [{ ...t, id, done: false }, ...prev]);
  }, []);
  const toggle = useCallback(
    (id: string) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))),
    [],
  );
  const remove = useCallback((id: string) => setTasks((prev) => prev.filter((t) => t.id !== id)), []);

  return { tasks, add, toggle, remove };
}
