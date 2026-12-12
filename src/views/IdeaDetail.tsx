import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { Idea, IdeaSummary, VaultState } from '../api/types';
import { Button, IconButton } from '../components/Button';
import { Composer } from '../components/Composer';
import { EffortMark } from '../components/EffortMark';
import { Icon, Spinner, type IconName } from '../components/Icon';
import { ProjectPicker } from '../components/ProjectPicker';
import { ProjectTag, projectScope } from '../components/ProjectTag';
import { Sheet } from '../components/Sheet';
import { formatDate, parseBlocks } from '../lib/format';
import { useVault } from '../store/vault';
import { haptics } from '../tma/haptics';
import { copyText } from '../tma/webApp';

type SheetName = 'prompt' | 'extend' | 'adapt' | 'move' | 'delete';

interface Props {
  state: VaultState;
  summary: IdeaSummary;
  onClose: () => void;
}

/**
 * Loads the full card; it is fetched again whenever the idea changes in the bot.
 * The last known version stays on screen meanwhile, also while a deleted idea slides away.
 */
function useIdea(id: number) {
  const { details, loadIdea, state } = useVault();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const cached: Idea | undefined = details[id];
  const lastKnown = useRef(cached);
  if (cached) lastKnown.current = cached;
  const missing = cached === undefined && state?.ideas.some((i) => i.id === id) === true;
  useEffect(() => {
    if (!missing) return undefined;
    let cancelled = false;
    setError(null);
    loadIdea(id).catch((err: unknown) => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Не вдалося відкрити ідею.');
    });
    return () => {
      cancelled = true;
    };
  }, [id, missing, loadIdea, attempt]);
  return { idea: cached ?? lastKnown.current, error, retry: () => setAttempt((n) => n + 1) };
}

export function IdeaDetail({ state, summary, onClose }: Props) {
  const vault = useVault();
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const closeSheet = () => setSheet(null);

  const { id } = summary;
  const { idea, error, retry } = useIdea(id);
  const busyLabel = vault.busy[`idea:${id}`];
  const isBusy = busyLabel !== undefined;
  const draft = summary.status === 'draft';
  const done = summary.status === 'done';
  const activeProjects = state.projects.filter((p) => p.status === 'active');
  const adaptable = activeProjects.filter((p) => p.has_context);
  const projectName = state.projects.find((p) => p.id === summary.project_id)?.name ?? 'Без проєкту';
  const scope = projectScope(summary.project_id);
  const prompt = idea ? vault.prompts[`${id}:${idea.updated_at}`] : undefined;

  const openPrompt = () => {
    setSheet('prompt');
    if (idea && !prompt) void vault.getPrompt(idea);
  };
  const copyPrompt = async (text: string) => {
    const ok = await copyText(text);
    haptics.notify(ok ? 'success' : 'error');
    vault.notify(ok ? 'Промпт скопійовано' : 'Не вдалося скопіювати. Виділи текст вручну.', ok ? 'info' : 'error');
  };

  return (
    <article className="flex h-full flex-col">
      <div className="scroll-y min-h-0 flex-1">
        <header className={`${scope.className} bg-project-soft px-5 pb-6 pt-4 wide:px-8 wide:pt-6`} style={scope.style}>
          <div className="flex items-center gap-3">
            <IconButton icon="back" label="Назад до списку" className="-ml-2 wide:hidden" onClick={onClose} />
            <div className="min-w-0 flex-1">
              {draft ? (
                <span className="text-sm font-semibold text-muted">Ще не збережена</span>
              ) : (
                <button
                  type="button"
                  className="flex min-h-11 max-w-full items-center gap-1"
                  disabled={isBusy}
                  onClick={() => setSheet('move')}
                  aria-label={`Проєкт: ${projectName}. Змінити`}
                >
                  <ProjectTag id={summary.project_id} name={projectName} />
                  <Icon name="next" size={16} className="rotate-90 text-project" />
                </button>
              )}
            </div>
            <IconButton
              icon="trash"
              label={draft ? 'Видалити чернетку' : 'Видалити ідею'}
              className="-mr-2 text-muted"
              disabled={isBusy}
              onClick={() => setSheet('delete')}
            />
          </div>
          <h1 className="mt-2 text-[26px] font-bold leading-tight wide:text-[32px]">{summary.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
            <EffortMark effort={summary.effort} showLabel />
            <span className="text-sm text-muted">
              {summary.source === 'voice' ? 'Надиктовано' : 'Записано'} {formatDate(summary.created_at)}
            </span>
          </div>
          {isBusy && (
            <p className="mt-4 flex items-center gap-2 font-semibold" role="status">
              <Spinner /> {busyLabel}
            </p>
          )}
        </header>

        <div className="max-w-[70ch] px-5 py-6 wide:px-8">
          {idea ? (
            <IdeaBody idea={idea} />
          ) : error ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-danger">{error}</p>
              <Button onClick={retry}>Спробувати ще раз</Button>
            </div>
          ) : (
            <p className="breathe text-[17px] leading-relaxed text-muted">{summary.summary}</p>
          )}
          {draft && idea && (
            <section className="mt-8">
              <h2 className="mb-3 text-xl font-bold">Куди зберегти?</h2>
              <ProjectPicker
                adapts
                projects={activeProjects}
                suggested={summary.suggested_project}
                disabled={isBusy}
                onPick={(p) => void vault.saveIdea(id, { projectId: p.id }, p.has_context)}
                onCreate={(name) => void vault.saveIdea(id, { newProject: name }, /github\.com\//i.test(name))}
              />
            </section>
          )}
        </div>
      </div>

      {!draft && (
        <footer
          className="shrink-0 border-t border-line bg-card px-4 pt-3 wide:px-8"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
        >
          <div className="grid grid-cols-4 gap-2 wide:max-w-[70ch]">
            <Action primary icon="bolt" label="Промпт" disabled={!idea || isBusy} onClick={openPrompt} />
            <Action icon="edit" label="Доповнити" disabled={isBusy} onClick={() => setSheet('extend')} />
            <Action icon="target" label="Адаптувати" disabled={isBusy} onClick={() => setSheet('adapt')} />
            <Action
              icon={done ? 'undo' : 'check'}
              label={done ? 'Повернути' : 'Виконано'}
              disabled={isBusy}
              onClick={() => void vault.setStatus(summary, done ? 'active' : 'done')}
            />
          </div>
        </footer>
      )}

      <Sheet open={sheet === 'prompt'} onClose={closeSheet} title="Промпт для Claude Code">
        {prompt ? (
          <>
            <pre className="select-text whitespace-pre-wrap break-words rounded-2xl bg-fill p-4 font-mono text-[13px] leading-relaxed">{prompt}</pre>
            <div className="sticky bottom-0 bg-card pt-3">
              <Button variant="primary" icon="copy" className="w-full" onClick={() => void copyPrompt(prompt)}>
                Скопіювати
              </Button>
            </div>
          </>
        ) : vault.busy[`prompt:${id}`] ? (
          <p className="breathe py-8 text-center text-muted">Пишу технічне завдання англійською, це до хвилини…</p>
        ) : (
          <Button variant="primary" className="w-full" disabled={!idea} onClick={openPrompt}>
            Спробувати ще раз
          </Button>
        )}
      </Sheet>

      <Sheet open={sheet === 'extend'} onClose={closeSheet} title="Доповнити ідею">
        <Composer
          placeholder="Що додати або змінити?"
          submitLabel="Доповнити"
          onSubmit={(input) => {
            closeSheet();
            void vault.extendIdea(id, input);
          }}
        />
      </Sheet>

      <Sheet open={sheet === 'adapt'} onClose={closeSheet} title="Адаптувати під проєкт">
        {adaptable.length > 0 ? (
          <>
            <p className="mb-3 text-muted">AI перепише ідею під стек і цілі проєкту та перенесе її туди.</p>
            <ProjectPicker
              projects={adaptable}
              onPick={(p) => {
                closeSheet();
                void vault.adaptIdea(id, p.id);
              }}
            />
          </>
        ) : (
          <p className="text-muted">Жоден проєкт ще не має опису. Відкрий проєкт і додай посилання на GitHub або опиши його вручну.</p>
        )}
      </Sheet>

      <Sheet open={sheet === 'move'} onClose={closeSheet} title="Перенести в проєкт">
        <ProjectPicker
          projects={activeProjects}
          currentId={summary.project_id}
          onPick={(p) => {
            closeSheet();
            void vault.moveIdea(id, p.id);
          }}
        />
      </Sheet>

      <Sheet open={sheet === 'delete'} onClose={closeSheet} title={draft ? 'Видалити чернетку?' : 'Видалити ідею?'}>
        <p className="text-muted">«{summary.title}» зникне і тут, і в боті. Повернути її не вийде.</p>
        <div className="mt-5 flex gap-2">
          <Button className="flex-1" onClick={closeSheet}>
            Залишити
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={async () => {
              closeSheet();
              if (await vault.deleteIdea(id)) onClose();
            }}
          >
            Видалити
          </Button>
        </div>
      </Sheet>
    </article>
  );
}

interface ActionProps {
  icon: IconName;
  label: string;
  primary?: boolean;
  disabled: boolean;
  onClick: () => void;
}

/** Icon over caption on phones, side by side on wide screens. */
function Action({ icon, label, primary = false, disabled, onClick }: ActionProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      transition={{ duration: 0.12 }}
      disabled={disabled}
      onClick={() => {
        haptics.impact('light');
        onClick();
      }}
      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-xs font-semibold wide:min-h-12 wide:flex-row wide:gap-2 wide:text-[15px] ${primary ? 'bg-fg text-card' : 'bg-fill'}`}
    >
      <Icon name={icon} size={20} />
      {label}
    </motion.button>
  );
}

// The AI module writes a dash when it has nothing to say
const hasText = (text: string | null): text is string => Boolean(text && text.trim() !== '—');

function IdeaBody({ idea }: { idea: Idea }) {
  return (
    <div className="flex select-text flex-col gap-7">
      <p className="whitespace-pre-line text-[17px] leading-relaxed">{idea.summary}</p>
      {hasText(idea.implementation) && (
        <Section title="Як реалізувати">
          <Blocks text={idea.implementation} />
        </Section>
      )}
      {hasText(idea.pitfalls) && (
        <Section title="Підводні камені">
          <Blocks text={idea.pitfalls} />
        </Section>
      )}
      {idea.raw_text && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold text-muted">Як було записано</summary>
          <p className="whitespace-pre-wrap text-[15px] text-muted">{idea.raw_text}</p>
        </details>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2.5 text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Blocks({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-3 leading-relaxed">
      {parseBlocks(text).map((block, i) =>
        block.type === 'text' ? (
          <p key={i}>{block.text}</p>
        ) : (
          <ol key={i} className="flex flex-col gap-3">
            {block.items.map((item, n) => (
              <li key={n} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-fill font-display text-sm font-bold" aria-hidden>
                  {n + 1}
                </span>
                <span className="min-w-0 pt-0.5">{item}</span>
              </li>
            ))}
          </ol>
        ),
      )}
    </div>
  );
}
