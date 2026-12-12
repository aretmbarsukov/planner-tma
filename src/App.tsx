import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useTasks } from './data/store';
import type { Task } from './data/types';
import { ActionSheet } from './components/ActionSheet';
import { BottomSheet } from './components/BottomSheet';
import { NavBar, type NavItem } from './components/NavBar';
import { TaskForm } from './components/TaskForm';
import { ScheduleView } from './views/ScheduleView';
import { SettingsView } from './views/SettingsView';
import { TasksView } from './views/TasksView';
import { TodayView } from './views/TodayView';
import { haptics } from './tma/haptics';
import { initTheme } from './tma/theme';
import { initViewport } from './tma/viewport';
import { initTelegram, isTelegram } from './tma/webApp';

type Tab = 'today' | 'tasks' | 'schedule' | 'settings';
const ORDER: Tab[] = ['today', 'tasks', 'schedule', 'settings'];

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const NAV: NavItem[] = [
  { id: 'today', label: 'Сьогодні', icon: icon('M12 3v2M12 19v2M3 12h2M19 12h2M12 8a4 4 0 100 8 4 4 0 000-8z') },
  { id: 'tasks', label: 'Завдання', icon: icon('M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2') },
  { id: 'schedule', label: 'Розклад', icon: icon('M4 6h16v14H4zM4 10h16M8 3v4M16 3v4') },
  { id: 'settings', label: 'Налаштування', icon: icon('M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6') },
];

export default function App() {
  const { tasks, add, toggle, remove } = useTasks();
  const [tab, setTab] = useState<Tab>('today');
  const [dir, setDir] = useState(1);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Task | null>(null);

  useEffect(() => {
    initTelegram();
    const offTheme = initTheme();
    const offViewport = initViewport();
    return () => {
      offTheme();
      offViewport();
    };
  }, []);

  const changeTab = useCallback(
    (next: string) => {
      const n = next as Tab;
      setDir(ORDER.indexOf(n) > ORDER.indexOf(tab) ? 1 : -1);
      setTab(n);
    },
    [tab],
  );

  const view = {
    today: <TodayView tasks={tasks} onToggle={toggle} onMore={setSelected} />,
    tasks: <TasksView tasks={tasks} onToggle={toggle} onMore={setSelected} />,
    schedule: <ScheduleView />,
    settings: <SettingsView />,
  }[tab];

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex w-full max-w-xl flex-col bg-surface" style={{ height: 'var(--app-vh)' }}>
        {!isTelegram && (
          <div className="shrink-0 bg-accent px-3 py-1 text-center text-xs font-medium text-accent-fg">
            Demo mode
          </div>
        )}
        <main className="scroll-y relative min-h-0 flex-1">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div
              key={tab}
              custom={dir}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: 28 * d }),
                center: { opacity: 1, x: 0 },
                exit: (d: number) => ({ opacity: 0, x: -28 * d }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="pb-24"
            >
              {view}
            </motion.div>
          </AnimatePresence>
        </main>

        {(tab === 'tasks' || tab === 'today') && (
          <motion.button
            type="button"
            aria-label="Додати завдання"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              haptics.impact('medium');
              setAdding(true);
            }}
            className="fixed right-4 z-10 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-fg"
            style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </motion.button>
        )}

        <NavBar items={NAV} active={tab} onChange={changeTab} />
      </div>

      <BottomSheet open={adding} onClose={() => setAdding(false)} title="Нове завдання">
        <TaskForm
          onSubmit={(t) => {
            add(t);
            setAdding(false);
          }}
        />
      </BottomSheet>

      <ActionSheet
        open={selected !== null}
        title={selected?.title}
        onClose={() => setSelected(null)}
        actions={
          selected
            ? [
                { label: selected.done ? 'Позначити невиконаним' : 'Позначити виконаним', onSelect: () => toggle(selected.id) },
                { label: 'Видалити', destructive: true, onSelect: () => remove(selected.id) },
              ]
            : []
        }
      />
    </MotionConfig>
  );
}
