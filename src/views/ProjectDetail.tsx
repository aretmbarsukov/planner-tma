import { useRef, useState } from 'react';
import type { Project, ProjectContext } from '../api/types';
import { Button, IconButton } from '../components/Button';
import { Icon, Spinner } from '../components/Icon';
import { projectScope } from '../components/ProjectTag';
import { Sheet } from '../components/Sheet';
import { plural } from '../lib/format';
import { readTextFile } from '../lib/textFile';
import { useVault } from '../store/vault';
import { openLink } from '../tma/webApp';

type SheetName = 'github' | 'context' | 'delete';

// Same limits as PROJECT_CONTEXT_LIMITS on the server
const FIELDS: { key: keyof ProjectContext; label: string; placeholder: string; max: number; rows: number }[] = [
  { key: 'description', label: 'Що це', placeholder: 'Для кого проєкт і що він робить', max: 30_000, rows: 8 },
  { key: 'tech_stack', label: 'Стек', placeholder: 'Наприклад: Node.js, React, SQLite', max: 5000, rows: 2 },
  { key: 'goals', label: 'Цілі', placeholder: 'Чого хочеш досягти найближчим часом', max: 30_000, rows: 4 },
];

const DESCRIPTION_MAX = FIELDS[0].max;
/** Longer texts are collapsed on the project page. */
const COLLAPSE_OVER = 600;

interface Props {
  project: Project;
  onClose: () => void;
  onShowIdeas: (projectId: number) => void;
}

export function ProjectDetail({ project, onClose, onShowIdeas }: Props) {
  const vault = useVault();
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const closeSheet = () => setSheet(null);
  const busyLabel = vault.busy[`project:${project.id}`];
  const isBusy = busyLabel !== undefined;
  const archived = project.status === 'archived';
  const doneCount = project.total_count - project.active_count;
  const scope = projectScope(archived ? null : project.id);
  const filled = FIELDS.filter(({ key }) => project[key]);
  const githubUrl = project.github_url;

  return (
    <article className="scroll-y h-full">
      <header className={`${scope.className} bg-project-soft px-5 pb-6 pt-4 wide:px-8 wide:pt-6`} style={scope.style}>
        <IconButton icon="back" label="Назад до проєктів" className="-ml-2 wide:hidden" onClick={onClose} />
        <h1 className="mt-2 break-words text-[26px] font-bold leading-tight wide:text-[32px]">{project.name}</h1>
        <p className="mt-2 text-muted">
          {plural(project.active_count, ['активна ідея', 'активні ідеї', 'активних ідей'])}
          {doneCount > 0 && `, ${plural(doneCount, ['виконана', 'виконані', 'виконаних'])}`}
        </p>
        {githubUrl && (
          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => {
              e.preventDefault();
              openLink(githubUrl);
            }}
            className="mt-2 inline-flex min-h-11 max-w-full items-center gap-2 font-semibold text-project"
          >
            <Icon name="github" size={20} />
            <span className="truncate">{githubUrl.replace('https://github.com/', '')}</span>
          </a>
        )}
        {isBusy && (
          <p className="mt-3 flex items-center gap-2 font-semibold" role="status">
            <Spinner /> {busyLabel}
          </p>
        )}
      </header>

      <div
        className="flex max-w-[70ch] flex-col gap-7 px-5 py-6 wide:px-8"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
      >
        {project.active_count > 0 && (
          <Button variant="primary" icon="ideas" onClick={() => onShowIdeas(project.id)}>
            Показати ідеї проєкту
          </Button>
        )}

        <section>
          <h2 className="text-xl font-bold">Що AI знає про проєкт</h2>
          {filled.length > 0 ? (
            <dl className="mt-3 flex select-text flex-col gap-4">
              {filled.map(({ key, label }) => (
                <div key={key}>
                  <dt className="text-sm font-semibold text-muted">{label}</dt>
                  <dd>
                    <LongText key={project.id} text={project[key] ?? ''} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-muted">Поки нічого. Додай репозиторій або опиши проєкт, і нові ідеї писатимуться під його стек і цілі.</p>
          )}
          <div className="mt-4 flex flex-col gap-2">
            {githubUrl && (
              <Button icon="refresh" disabled={isBusy} onClick={() => void vault.linkGithub(project.id)}>
                Перечитати з GitHub
              </Button>
            )}
            <Button icon="github" disabled={isBusy} onClick={() => setSheet('github')}>
              {githubUrl ? 'Інший репозиторій' : 'Прив\'язати GitHub'}
            </Button>
            <Button icon="edit" disabled={isBusy} onClick={() => setSheet('context')}>
              {project.has_context ? 'Змінити опис' : 'Описати вручну'}
            </Button>
          </div>
        </section>

        <section className="flex flex-col gap-2 border-t border-line pt-6">
          <Button
            icon={archived ? 'undo' : 'archive'}
            disabled={isBusy}
            onClick={() => void vault.setProjectStatus(project.id, archived ? 'active' : 'archived')}
          >
            {archived ? 'Повернути з архіву' : 'В архів'}
          </Button>
          {project.total_count === 0 && (
            <Button variant="danger" icon="trash" disabled={isBusy} onClick={() => setSheet('delete')}>
              Видалити проєкт
            </Button>
          )}
        </section>
      </div>

      <Sheet open={sheet === 'github'} onClose={closeSheet} title="Репозиторій на GitHub">
        <GithubForm
          initial={githubUrl ?? ''}
          onSubmit={(url) => {
            closeSheet();
            void vault.linkGithub(project.id, url);
          }}
        />
      </Sheet>
      <Sheet open={sheet === 'context'} onClose={closeSheet} title="Опис проєкту">
        <ContextForm
          project={project}
          onSubmit={async (context) => {
            const saved = (await vault.setProjectContext(project.id, context)) !== null;
            if (saved) closeSheet();
            return saved;
          }}
        />
      </Sheet>
      <Sheet open={sheet === 'delete'} onClose={closeSheet} title="Видалити проєкт?">
        <p className="text-muted">«{project.name}» зникне і тут, і в боті. Ідей у ньому немає, тож вони не постраждають.</p>
        <div className="mt-5 flex gap-2">
          <Button className="flex-1" onClick={closeSheet}>
            Залишити
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={async () => {
              closeSheet();
              if (await vault.deleteProject(project.id)) onClose();
            }}
          >
            Видалити
          </Button>
        </div>
      </Sheet>
    </article>
  );
}

function GithubForm({ initial, onSubmit }: { initial: string; onSubmit: (url: string) => void }) {
  const [url, setUrl] = useState(initial);
  const valid = /github\.com\/[^/\s]+\/[^/\s]+/i.test(url.trim());
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(url.trim());
      }}
    >
      <input
        autoFocus
        className="field"
        inputMode="url"
        placeholder="https://github.com/user/repo"
        aria-label="Посилання на репозиторій"
        maxLength={300}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      <p className="text-sm text-muted">AI прочитає README, мови й залежності та замінить короткий опис проєкту. Довгий опис, який ти додаєш сам, лишиться.</p>
      <Button type="submit" variant="primary" disabled={!valid}>
        Прочитати
      </Button>
    </form>
  );
}

function LongText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > COLLAPSE_OVER;
  return (
    <>
      <p className={`whitespace-pre-wrap break-words leading-relaxed ${long && !expanded ? 'line-clamp-8' : ''}`}>{text}</p>
      {long && (
        <button type="button" className="min-h-11 font-semibold text-project" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Згорнути' : 'Показати повністю'}
        </button>
      )}
    </>
  );
}

/** `onSubmit` resolves to false when saving failed: the form then keeps the text. */
function ContextForm({ project, onSubmit }: { project: Project; onSubmit: (context: ProjectContext) => Promise<boolean> }) {
  const [values, setValues] = useState<ProjectContext>({
    description: project.description ?? '',
    tech_stack: project.tech_stack ?? '',
    goals: project.goals ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const loadFile = async (file: File) => {
    try {
      const text = await readTextFile(file);
      setValues((current) => ({ ...current, description: text.slice(0, DESCRIPTION_MAX) }));
      setFileNote(
        text.length > DESCRIPTION_MAX
          ? `${file.name}: текст задовгий, взято лише перші ${DESCRIPTION_MAX} символів.`
          : `${file.name} додано в поле «Що це». Перевір і збережи.`,
      );
    } catch (err) {
      setFileNote(err instanceof Error ? err.message : 'Не вдалося прочитати файл.');
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSaving(true);
        void onSubmit(values).then((saved) => {
          if (!saved) setSaving(false);
        });
      }}
    >
      <div>
        {/* No `accept`: some Android file pickers do not know .md and would not let it be chosen */}
        <input
          ref={fileInput}
          type="file"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void loadFile(file);
          }}
        />
        <Button icon="file" className="w-full" disabled={saving} onClick={() => fileInput.current?.click()}>
          Завантажити .md файл
        </Button>
        <p className="mt-2 text-sm text-muted" role="status">
          {fileNote ?? 'Текст файлу замінить поле «Що це».'}
        </p>
      </div>
      {FIELDS.map(({ key, label, placeholder, max, rows }, i) => (
        <label key={key} className="block">
          <span className="mb-1.5 block font-semibold">{label}</span>
          <textarea
            autoFocus={i === 0}
            disabled={saving}
            className="field resize-y"
            rows={rows}
            maxLength={max}
            placeholder={placeholder}
            value={values[key]}
            onChange={(e) => setValues({ ...values, [key]: e.target.value })}
          />
        </label>
      ))}
      {project.has_context && <p className="text-sm text-muted">Щоб AI забув про проєкт, очисть усі поля.</p>}
      <Button type="submit" variant="primary" busyLabel={saving ? 'Зберігаю…' : undefined}>
        Зберегти
      </Button>
    </form>
  );
}
