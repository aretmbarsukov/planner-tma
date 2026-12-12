import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type { IdeaInput, VaultState } from './api/types';
import { IconButton } from './components/Button';
import { Composer } from './components/Composer';
import { Icon } from './components/Icon';
import { Sheet } from './components/Sheet';
import { Sidebar } from './components/Sidebar';
import { ToastView } from './components/ToastView';
import { ALL_IDEAS, SECTIONS, type Section } from './lib/sections';
import { useIsWide } from './lib/useIsWide';
import { useShortcuts } from './lib/useShortcuts';
import { VaultProvider, useVault } from './store/vault';
import { haptics } from './tma/haptics';
import { useBackButton } from './tma/useBackButton';
import { isTelegram } from './tma/webApp';
import { LoadFailed, Loading, OutsideTelegram } from './views/Gate';
import { IdeaDetail } from './views/IdeaDetail';
import { IdeasView, type IdeaFilter } from './views/IdeasView';
import { MoreView } from './views/MoreView';
import { ProjectDetail } from './views/ProjectDetail';
import { ProjectsView } from './views/ProjectsView';

type Detail = { type: 'idea' | 'project'; id: number };

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      {isTelegram ? (
        <VaultProvider>
          <Root />
          <ToastView />
        </VaultProvider>
      ) : (
        <OutsideTelegram />
      )}
    </MotionConfig>
  );
}

function Root() {
  const { state, loadError, refresh } = useVault();
  if (state) return <Workspace state={state} />;
  return loadError ? <LoadFailed error={loadError} onRetry={() => void refresh()} /> : <Loading />;
}

function Workspace({ state }: { state: VaultState }) {
  const { capture, loadError } = useVault();
  const wide = useIsWide();
  const [section, setSection] = useState<Section>('ideas');
  const [filter, setFilter] = useState<IdeaFilter>(ALL_IDEAS);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [composer, setComposer] = useState<'text' | 'voice' | null>(null);

  const scroller = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [section, filter.projectId]);

  const idea = detail?.type === 'idea' ? state.ideas.find((i) => i.id === detail.id) : undefined;
  const project = detail?.type === 'project' ? state.projects.find((p) => p.id === detail.id) : undefined;
  const closeDetail = useCallback(() => setDetail(null), []);
  const openIdea = useCallback((id: number) => setDetail({ type: 'idea', id }), []);
  const openProject = useCallback((id: number) => setDetail({ type: 'project', id }), []);
  useBackButton(Boolean(idea || project) && !wide, closeDetail);
  useShortcuts({ onCompose: setComposer, onSearch: () => setSection('ideas'), onClose: closeDetail, onOpenIdea: openIdea });

  const go = (next: Section, nextFilter?: IdeaFilter) => {
    haptics.selection();
    setSection(next);
    if (nextFilter) setFilter(nextFilter);
    setDetail(null);
  };
  const submitCapture = async (input: IdeaInput) => {
    setComposer(null);
    setSection('ideas');
    setFilter(ALL_IDEAS);
    setDetail(null);
    const created = await capture(input);
    // Go straight to choosing a project unless something else was opened meanwhile
    if (created) setDetail((current) => current ?? { type: 'idea', id: created.id });
  };

  const list = {
    ideas: <IdeasView state={state} filter={filter} onFilter={setFilter} openId={idea?.id ?? null} onOpen={openIdea} onCapture={() => setComposer('text')} />,
    projects: <ProjectsView state={state} openId={project?.id ?? null} onOpen={openProject} />,
    more: <MoreView state={state} />,
  }[section];
  const detailKey = `${detail?.type}-${detail?.id}`;
  const detailView = idea ? (
    <IdeaDetail key={detailKey} state={state} summary={idea} onClose={closeDetail} />
  ) : project ? (
    <ProjectDetail key={detailKey} project={project} onClose={closeDetail} onShowIdeas={(projectId) => go('ideas', { ...ALL_IDEAS, projectId })} />
  ) : null;

  return (
    <div
      className="relative mx-auto flex w-full max-w-2xl overflow-hidden wide:max-w-none"
      style={{ height: 'var(--app-vh)', paddingTop: 'var(--safe-top)' }}
    >
      {wide && <Sidebar state={state} section={section} filter={filter} onGo={go} />}

      <div className="flex min-w-0 flex-1 flex-col wide:w-[380px] wide:flex-none">
        {loadError && (
          <p className="shrink-0 bg-fill px-4 py-2 text-center text-sm" role="status">
            {loadError.isAuth ? loadError.message : 'Немає зв\'язку, показую останні дані'}
          </p>
        )}
        <main ref={scroller} className="scroll-y relative min-h-0 flex-1">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {list}
            </motion.div>
          </AnimatePresence>
        </main>
        <div className="shrink-0 border-t border-line bg-page" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="flex items-center gap-2 px-3 pt-3 wide:pb-3">
            <button
              type="button"
              onClick={() => {
                haptics.impact('light');
                setComposer('text');
              }}
              className="min-h-13 min-w-0 flex-1 rounded-[20px] bg-card px-5 text-[17px] text-muted"
            >
              Що придумав?
            </button>
            <IconButton icon="mic" label="Надиктувати ідею" className="h-13 w-13 bg-accent text-accent-fg" onClick={() => setComposer('voice')} />
          </div>
          <nav aria-label="Розділи" className="flex wide:hidden">
            {SECTIONS.map(({ id, label, icon }) => (
              <button
                key={id}
                type="button"
                aria-current={section === id ? 'page' : undefined}
                className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${section === id ? '' : 'text-muted'}`}
                onClick={() => go(id)}
              >
                <Icon name={icon} size={24} />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {wide ? (
        <div className="min-w-0 flex-1 border-l border-line bg-card">
          {detailView ?? (
            <p className="flex h-full items-center justify-center px-8 text-center text-muted">
              {section === 'projects' ? 'Вибери проєкт, щоб побачити його опис' : 'Вибери ідею, щоб побачити план'}
            </p>
          )}
        </div>
      ) : (
        <AnimatePresence>
          {detailView && (
            <motion.div
              key={detailKey}
              className="absolute inset-x-0 bottom-0 z-20 bg-card"
              style={{ top: 'var(--safe-top)' }}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 42 }}
            >
              {detailView}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      <Sheet open={composer !== null} onClose={() => setComposer(null)} title="Нова ідея">
        <Composer
          placeholder="Пиши як думається, AI наведе лад"
          submitLabel="Готово"
          startWithVoice={composer === 'voice'}
          onSubmit={(input) => void submitCapture(input)}
        />
      </Sheet>
    </div>
  );
}
