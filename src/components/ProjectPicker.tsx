import { useState } from 'react';
import type { Project } from '../api/types';
import { haptics } from '../tma/haptics';
import { Button } from './Button';
import { Icon } from './Icon';
import { projectScope } from './ProjectTag';

interface Props {
  projects: Project[];
  suggested?: string | null;
  currentId?: number | null;
  disabled?: boolean;
  /** Whether picking a project with a description also rewrites the idea for it. */
  adapts?: boolean;
  onPick: (project: Project) => void;
  /** When set, a new project can be created right here. */
  onCreate?: (name: string) => void;
}

export function ProjectPicker({ projects, suggested = null, currentId = null, disabled = false, adapts = false, onPick, onCreate }: Props) {
  const [creating, setCreating] = useState(false);
  const ordered = [...projects].sort((a, b) => Number(b.name === suggested) - Number(a.name === suggested));
  const noteFor = (project: Project) => {
    if (project.id === currentId) return 'Ідея вже тут';
    return [project.name === suggested && 'AI радить цей', adapts && project.has_context && 'Адаптую під опис проєкту'].filter(Boolean).join('. ');
  };

  if (creating && onCreate) {
    return <NewProjectForm submitLabel="Створити і зберегти" disabled={disabled} onSubmit={onCreate} onCancel={() => setCreating(false)} />;
  }
  return (
    <div className="flex flex-col gap-2">
      {ordered.map((project) => {
        const scope = projectScope(project.id);
        const note = noteFor(project);
        return (
          <button
            key={project.id}
            type="button"
            disabled={disabled || project.id === currentId}
            onClick={() => {
              haptics.impact('light');
              onPick(project);
            }}
            className={`${scope.className} flex min-h-13 items-center gap-3 rounded-2xl bg-project-soft px-4 py-2.5`}
            style={scope.style}
          >
            <span className="h-3 w-3 shrink-0 rounded-full bg-project" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{project.name}</span>
              {note && <span className="block text-sm text-muted">{note}</span>}
            </span>
            {adapts && project.has_context && <Icon name="target" size={18} className="text-project" />}
          </button>
        );
      })}
      {onCreate && (
        <Button icon="plus" disabled={disabled} onClick={() => setCreating(true)}>
          Новий проєкт
        </Button>
      )}
    </div>
  );
}

interface FormProps {
  submitLabel: string;
  busyLabel?: string;
  disabled?: boolean;
  onSubmit: (name: string) => void;
  onCancel?: () => void;
}

export function NewProjectForm({ submitLabel, busyLabel, disabled, onSubmit, onCancel }: FormProps) {
  const [name, setName] = useState('');
  const trimmed = name.trim();
  const isLink = /github\.com\//i.test(trimmed);
  const tooLong = !isLink && trimmed.length > 50;
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (trimmed && !tooLong) onSubmit(trimmed);
      }}
    >
      <input
        autoFocus
        className="field"
        placeholder="Назва або посилання на GitHub"
        aria-label="Назва або посилання на GitHub"
        value={name}
        maxLength={300}
        onChange={(e) => setName(e.target.value)}
      />
      <p className={`text-sm ${tooLong ? 'text-danger' : 'text-muted'}`}>
        {tooLong ? 'Назва задовга, максимум 50 символів.' : 'З посилання AI сам прочитає README і запам\'ятає стек та цілі.'}
      </p>
      <div className="flex gap-2">
        {onCancel && (
          <Button className="flex-1" onClick={onCancel}>
            Назад
          </Button>
        )}
        <Button type="submit" variant="primary" className="flex-[2]" disabled={!trimmed || tooLong || disabled} busyLabel={busyLabel}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
