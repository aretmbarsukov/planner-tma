import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, api } from '../api/client';
import type { Idea, IdeaInput, IdeaResult, IdeaSummary, Project, ProjectContext, ProjectResult, VaultState } from '../api/types';
import { haptics } from '../tma/haptics';
import { setClosingConfirmation } from '../tma/webApp';

const POLL_MS = 15_000;
const TOAST_MS = 2_500;
/** Errors take longer to read, and an action needs time to be pressed. */
const LONG_TOAST_MS = 6_000;

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'error';
  action?: { label: string; run: () => void };
}

/** An idea on its way through the AI. Failed ones stay here so nothing typed or recorded is lost. */
export interface Capture {
  key: number;
  input: IdeaInput;
  error: string | null;
}

type SaveTarget = { projectId: number } | { newProject: string };

const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Щось пішло не так. Спробуй ще раз.');

function useVaultStore() {
  const [state, setState] = useState<VaultState | null>(null);
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [details, setDetails] = useState<Record<number, Idea>>({});
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [captures, setCaptures] = useState<Capture[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [prompts, setPrompts] = useState<Record<string, string>>({});

  const revRef = useRef<string | undefined>(undefined);
  const counter = useRef(0);
  const refreshing = useRef<Promise<void> | null>(null);

  const notify = useCallback((text: string, tone: Toast['tone'] = 'info', action?: Toast['action']) => {
    counter.current += 1;
    setToast({ id: counter.current, text, tone, action });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast((t) => (t?.id === toast.id ? null : t)), toast.action || toast.text.length > 40 ? LONG_TOAST_MS : TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchState = useCallback(async () => {
    try {
      const next = await api.state(revRef.current);
      setLoadError(null);
      if (next.unchanged) return;
      revRef.current = next.rev;
      setState(next);
      // Drop cached cards that were changed or deleted elsewhere
      const updatedAt = new Map(next.ideas.map((i) => [i.id, i.updated_at]));
      setDetails((prev) => Object.fromEntries(Object.entries(prev).filter(([id, idea]) => updatedAt.get(Number(id)) === idea.updated_at)));
    } catch (err) {
      setLoadError(err instanceof ApiError ? err : new ApiError('unknown', errorText(err)));
    }
  }, []);

  /** Concurrent callers share one request. */
  const refresh = useCallback((): Promise<void> => {
    refreshing.current ??= fetchState().finally(() => {
      refreshing.current = null;
    });
    return refreshing.current;
  }, [fetchState]);

  /** Refresh that is guaranteed to start after the change it has to show. */
  const refreshAfterChange = useCallback(async () => {
    await refreshing.current;
    await refresh();
  }, [refresh]);

  useEffect(() => {
    void refresh();
    const tick = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [refresh]);

  const isSending = captures.some((c) => !c.error) || Object.keys(busy).length > 0;
  useEffect(() => setClosingConfirmation(isSending), [isSending]);

  const putIdea = useCallback((idea: Idea) => setDetails((prev) => ({ ...prev, [idea.id]: idea })), []);

  /** Runs an action with a visible "busy" label; reports errors and refreshes afterwards. */
  const run = useCallback(
    async <T,>(key: string, label: string, action: () => Promise<T>): Promise<T | null> => {
      setBusy((prev) => ({ ...prev, [key]: label }));
      try {
        const result = await action();
        await refreshAfterChange();
        return result;
      } catch (err) {
        haptics.notify('error');
        notify(errorText(err), 'error');
        void refreshAfterChange();
        return null;
      } finally {
        setBusy(({ [key]: _done, ...rest }) => rest);
      }
    },
    [notify, refreshAfterChange],
  );

  const runIdea = useCallback(
    async (id: number, label: string, success: string | null, action: () => Promise<IdeaResult>) => {
      const result = await run(`idea:${id}`, label, action);
      if (!result) return null;
      putIdea(result.idea);
      haptics.notify(result.warning ? 'warning' : 'success');
      if (result.warning ?? success) notify(result.warning ?? success ?? '');
      return result.idea;
    },
    [notify, putIdea, run],
  );

  const loadIdea = useCallback(
    async (id: number) => {
      const { idea } = await api.idea(id);
      putIdea(idea);
    },
    [putIdea],
  );

  const sendCapture = useCallback(
    async (key: number, input: IdeaInput): Promise<Idea | null> => {
      try {
        const { idea, warning } = await api.capture(input);
        putIdea(idea);
        await refreshAfterChange();
        setCaptures((prev) => prev.filter((c) => c.key !== key));
        haptics.notify(warning ? 'warning' : 'success');
        if (warning) notify(warning);
        return idea;
      } catch (err) {
        haptics.notify('error');
        setCaptures((prev) => prev.map((c) => (c.key === key ? { ...c, error: errorText(err) } : c)));
        return null;
      }
    },
    [notify, putIdea, refreshAfterChange],
  );

  const capture = useCallback(
    (input: IdeaInput) => {
      counter.current += 1;
      const key = counter.current;
      setCaptures((prev) => [{ key, input, error: null }, ...prev]);
      return sendCapture(key, input);
    },
    [sendCapture],
  );
  const retryCapture = useCallback(
    ({ key, input }: Capture) => {
      setCaptures((prev) => prev.map((c) => (c.key === key ? { ...c, error: null } : c)));
      return sendCapture(key, input);
    },
    [sendCapture],
  );
  const dropCapture = useCallback((key: number) => setCaptures((prev) => prev.filter((c) => c.key !== key)), []);

  const setStatus = useCallback(
    async (idea: IdeaSummary, status: 'active' | 'done') => {
      const result = await run(`idea:${idea.id}`, status === 'done' ? 'Позначаю…' : 'Повертаю…', () => api.setStatus(idea.id, status));
      if (!result) return false;
      putIdea(result.idea);
      haptics.notify('success');
      if (status === 'done') notify('Виконано. Гарна робота!', 'info', { label: 'Повернути', run: () => void setStatus(idea, 'active') });
      else notify('Ідея знову активна');
      return true;
    },
    [notify, putIdea, run],
  );

  const getPrompt = useCallback(
    async (idea: Idea) => {
      const key = `${idea.id}:${idea.updated_at}`;
      const result = await run(`prompt:${idea.id}`, 'Пишу промпт…', () => api.prompt(idea.id));
      if (result) setPrompts((prev) => ({ ...prev, [key]: result.prompt }));
      return result?.prompt ?? null;
    },
    [run],
  );

  const runProject = useCallback(
    async (key: string, label: string, success: string, action: () => Promise<ProjectResult | { project: Project }>) => {
      const result = await run(key, label, action);
      if (!result) return null;
      const warning = 'warning' in result ? result.warning : null;
      haptics.notify(warning ? 'warning' : 'success');
      notify(warning ?? success);
      return result.project;
    },
    [notify, run],
  );

  return useMemo(
    () => ({
      state,
      loadError,
      refresh,
      details,
      loadIdea,
      busy,
      toast,
      notify,
      dismissToast,
      captures,
      capture,
      retryCapture,
      dropCapture,
      prompts,
      getPrompt,
      setStatus,
      saveIdea: (id: number, target: SaveTarget, adapts: boolean) =>
        runIdea(id, adapts ? 'Адаптую під проєкт…' : 'Зберігаю…', 'Ідею збережено', () => api.save(id, target)),
      extendIdea: (id: number, input: IdeaInput) => runIdea(id, 'Доповнюю ідею…', 'Ідею оновлено', () => api.extend(id, input)),
      adaptIdea: (id: number, projectId: number) => runIdea(id, 'Адаптую під проєкт…', 'Ідею адаптовано', () => api.adapt(id, projectId)),
      moveIdea: (id: number, projectId: number) =>
        runIdea(id, 'Переношу…', 'Ідею перенесено', async () => ({ ...(await api.move(id, projectId)), warning: null })),
      deleteIdea: async (id: number) => {
        const ok = (await run(`idea:${id}`, 'Видаляю…', () => api.deleteIdea(id))) !== null;
        if (ok) notify('Ідею видалено');
        return ok;
      },
      randomIdea: async () => {
        const result = await run('random', 'Шукаю…', () => api.randomIdea());
        if (!result) return null;
        if (!result.idea) notify('Активних ідей поки немає');
        else putIdea(result.idea);
        return result.idea;
      },
      createProject: (name: string) => runProject('project:new', 'Створюю…', 'Проєкт створено', () => api.createProject(name)),
      setProjectStatus: (id: number, status: Project['status']) =>
        runProject(`project:${id}`, 'Зберігаю…', status === 'archived' ? 'Проєкт в архіві' : 'Проєкт відновлено', () => api.setProjectStatus(id, status)),
      setProjectContext: (id: number, context: ProjectContext) =>
        runProject(`project:${id}`, 'Зберігаю…', 'Опис збережено', () => api.setProjectContext(id, context)),
      linkGithub: (id: number, url?: string) =>
        runProject(`project:${id}`, 'Читаю репозиторій…', 'Репозиторій прочитано', () => api.linkGithub(id, url)),
      deleteProject: async (id: number) => {
        const ok = (await run(`project:${id}`, 'Видаляю…', () => api.deleteProject(id))) !== null;
        if (ok) notify('Проєкт видалено');
        return ok;
      },
      sendExport: async () => {
        if (await run('export', 'Надсилаю…', api.sendExport)) notify('Файл уже в чаті з ботом');
      },
      sendBackup: async () => {
        if (await run('backup', 'Надсилаю…', api.sendBackup)) notify('Копія вже в чаті з ботом');
      },
    }),
    [state, loadError, refresh, details, loadIdea, busy, toast, notify, dismissToast, captures, capture, retryCapture, dropCapture, prompts, getPrompt, setStatus, run, runIdea, runProject, putIdea],
  );
}

type Vault = ReturnType<typeof useVaultStore>;
const VaultContext = createContext<Vault | null>(null);

export function VaultProvider({ children }: { children: React.ReactNode }) {
  return <VaultContext.Provider value={useVaultStore()}>{children}</VaultContext.Provider>;
}

export function useVault(): Vault {
  const vault = useContext(VaultContext);
  if (!vault) throw new Error('useVault must be used inside VaultProvider');
  return vault;
}
