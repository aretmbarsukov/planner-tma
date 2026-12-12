import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { api } from '../api/client';
import type { Effort, IdeaSummary, VaultState } from '../api/types';
import { Button, IconButton } from '../components/Button';
import { CaptureCard } from '../components/CaptureCard';
import { EffortMark } from '../components/EffortMark';
import { Icon } from '../components/Icon';
import { IdeaCard } from '../components/IdeaCard';
import { projectScope } from '../components/ProjectTag';
import { Segmented } from '../components/Segmented';
import { EFFORT, EFFORTS } from '../lib/format';
import { useVault } from '../store/vault';
import { haptics } from '../tma/haptics';

export interface IdeaFilter {
  status: 'active' | 'done';
  projectId: number | null;
  effort: Effort | null;
}

interface Props {
  state: VaultState;
  filter: IdeaFilter;
  onFilter: (filter: IdeaFilter) => void;
  openId: number | null;
  onOpen: (id: number) => void;
  onCapture: () => void;
}

const SEARCH_DELAY_MS = 300;

/** Server-side search: it also looks inside the plan, which the list does not have. */
function useSearch(query: string, rev: string) {
  const [result, setResult] = useState<{ query: string; ids: Set<number> } | null>(null);
  const [failedQuery, setFailedQuery] = useState<string | null>(null);
  const { notify } = useVault();
  useEffect(() => {
    if (!query) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { ids } = await api.search(query);
        if (cancelled) return;
        setResult({ query, ids: new Set(ids) });
        setFailedQuery(null);
      } catch (err) {
        if (cancelled) return;
        setFailedQuery(query);
        notify(err instanceof Error ? err.message : 'Пошук не спрацював', 'error');
      }
    }, SEARCH_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, rev, notify]);
  if (!query) return { ids: null, pending: false };
  return { ids: result?.ids ?? new Set<number>(), pending: result?.query !== query && failedQuery !== query };
}

export function IdeasView({ state, filter, onFilter, openId, onOpen, onCapture }: Props) {
  const { busy, captures, randomIdea } = useVault();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const search = useSearch(searching ? query.trim() : '', state.rev);

  const projectNames = useMemo(() => new Map(state.projects.map((p) => [p.id, p.name])), [state.projects]);
  const drafts = state.ideas.filter((i) => i.status === 'draft');
  const saved = state.ideas.filter((i) => {
    if (i.status === 'draft') return false;
    if (search.ids) return search.ids.has(i.id);
    return i.status === filter.status && (!filter.projectId || i.project_id === filter.projectId) && (!filter.effort || i.effort === filter.effort);
  });
  const activeProjects = state.projects.filter((p) => p.status === 'active');
  const currentProject = state.projects.find((p) => p.id === filter.projectId);
  const filtered = Boolean(filter.projectId || filter.effort);
  const hasUnsaved = !search.ids && !filtered && filter.status === 'active' && (captures.length > 0 || drafts.length > 0);
  const showEmpty = saved.length === 0 && !hasUnsaved;

  const closeSearch = () => {
    setSearching(false);
    setQuery('');
  };
  const renderCard = (idea: IdeaSummary) => (
    <IdeaCard
      key={idea.id}
      idea={idea}
      projectName={projectNames.get(idea.project_id ?? 0) ?? null}
      selected={idea.id === openId}
      busyLabel={busy[`idea:${idea.id}`]}
      onOpen={onOpen}
    />
  );

  return (
    <div className="px-4 pb-6 pt-4">
      {searching ? (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Icon name="search" size={20} className="pointer-events-none absolute left-3.5 top-3.5 text-muted" />
            <input
              autoFocus
              enterKeyHint="search"
              className="field pl-11"
              placeholder="Назва, суть або план"
              aria-label="Пошук ідей"
              maxLength={200}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  closeSearch();
                }
              }}
            />
          </div>
          <IconButton icon="close" label="Закрити пошук" onClick={closeSearch} />
        </div>
      ) : (
        <header className="flex items-center gap-2">
          <h1 className="min-w-0 flex-1 truncate text-[28px] font-bold leading-tight">{currentProject?.name ?? 'Ідеї'}</h1>
          <IconButton
            icon="dice"
            label="Швидка задача: випадкова легка ідея"
            busy={busy.random !== undefined}
            onClick={async () => {
              const idea = await randomIdea();
              if (idea) onOpen(idea.id);
            }}
          />
          <IconButton icon="search" label="Пошук" data-shortcut="search" onClick={() => setSearching(true)} />
        </header>
      )}

      {!search.ids && (
        <>
          <div className="mt-4">
            <Segmented
              label="Які ідеї показати"
              value={filter.status}
              options={[
                { value: 'active', label: 'Активні' },
                { value: 'done', label: 'Виконані' },
              ]}
              onChange={(status) => onFilter({ ...filter, status })}
            />
          </div>
          <div className="scroll-x -mx-4 mt-3 flex gap-2 px-4 py-1">
            {EFFORTS.map((effort) => {
              const on = filter.effort === effort;
              return (
                <FilterChip key={effort} on={on} onClick={() => onFilter({ ...filter, effort: on ? null : effort })}>
                  <EffortMark effort={effort} />
                  <span aria-hidden>{EFFORT[effort].label}</span>
                </FilterChip>
              );
            })}
            <span className="flex gap-2 wide:hidden">
              {activeProjects.map((project) => {
                const on = filter.projectId === project.id;
                const scope = projectScope(project.id);
                return (
                  <FilterChip key={project.id} on={on} onClick={() => onFilter({ ...filter, projectId: on ? null : project.id })}>
                    <span className={`${scope.className} h-2.5 w-2.5 rounded-full bg-project`} style={scope.style} aria-hidden />
                    {project.name}
                  </FilterChip>
                );
              })}
            </span>
          </div>
        </>
      )}

      {hasUnsaved && (
        <section className="mt-4">
          <h2 className="mb-2 text-[17px] font-bold">Ще не збережені</h2>
          <ul className="flex flex-col gap-2.5">
            <AnimatePresence initial={false} mode="popLayout">
              {captures.map((c) => (
                <CaptureCard key={`capture-${c.key}`} capture={c} />
              ))}
              {drafts.map(renderCard)}
            </AnimatePresence>
          </ul>
          {saved.length > 0 && <h2 className="mt-6 text-[17px] font-bold">Збережені</h2>}
        </section>
      )}

      {search.pending ? (
        <p className="breathe py-10 text-center text-muted">Шукаю…</p>
      ) : showEmpty ? (
        <EmptyList
          searching={search.ids !== null}
          filtered={filtered}
          done={filter.status === 'done'}
          onReset={() => onFilter({ ...filter, projectId: null, effort: null })}
          onCapture={onCapture}
        />
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5">
          <AnimatePresence initial={false} mode="popLayout">
            {saved.map(renderCard)}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        haptics.selection();
        onClick();
      }}
      className={`flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-2 bg-card px-3.5 text-[15px] font-medium ${on ? 'border-fg' : 'border-transparent'}`}
    >
      {children}
    </button>
  );
}

interface EmptyProps {
  searching: boolean;
  filtered: boolean;
  done: boolean;
  onReset: () => void;
  onCapture: () => void;
}

function EmptyList({ searching, filtered, done, onReset, onCapture }: EmptyProps) {
  if (searching) return <p className="py-12 text-center text-muted">Нічого не знайшлося. Спробуй інше слово.</p>;
  if (filtered) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
        <p className="text-muted">За цими фільтрами ідей немає.</p>
        <Button onClick={onReset}>Скинути фільтри</Button>
      </div>
    );
  }
  if (done) return <p className="px-4 py-12 text-center text-muted">Тут з'являться ідеї, які ти позначиш виконаними.</p>;
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
      <p className="text-muted">Напиши або надиктуй першу ідею, а AI складе з неї план.</p>
      <Button variant="primary" icon="plus" onClick={onCapture}>
        Додати ідею
      </Button>
    </div>
  );
}
