import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Project, VaultState } from '../api/types';
import { Button, IconButton } from '../components/Button';
import { Icon } from '../components/Icon';
import { NewProjectForm } from '../components/ProjectPicker';
import { projectScope } from '../components/ProjectTag';
import { Sheet } from '../components/Sheet';
import { pluralWord } from '../lib/format';
import { useVault } from '../store/vault';
import { haptics } from '../tma/haptics';

interface Props {
  state: VaultState;
  openId: number | null;
  onOpen: (id: number) => void;
}

export function ProjectsView({ state, openId, onOpen }: Props) {
  const { createProject, busy } = useVault();
  const [creating, setCreating] = useState(false);
  const active = state.projects.filter((p) => p.status === 'active');
  const archived = state.projects.filter((p) => p.status === 'archived');
  const renderTile = (p: Project) => <ProjectTile key={p.id} project={p} selected={p.id === openId} onOpen={onOpen} />;

  return (
    <div className="px-4 pb-6 pt-4">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-[28px] font-bold leading-tight">Проєкти</h1>
        <IconButton icon="plus" label="Новий проєкт" onClick={() => setCreating(true)} />
      </header>
      {active.length > 0 ? (
        <ul className="grid grid-cols-2 gap-2.5">{active.map(renderTile)}</ul>
      ) : (
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <p className="text-muted">Активних проєктів немає. Ідеї зберігаються в проєкти, тож почни з нього.</p>
          <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>
            Створити проєкт
          </Button>
        </div>
      )}
      {archived.length > 0 && (
        <section className="mt-7">
          <h2 className="mb-2 text-[17px] font-bold">Архів</h2>
          <ul className="grid grid-cols-2 gap-2.5">{archived.map(renderTile)}</ul>
        </section>
      )}
      <Sheet open={creating} onClose={() => setCreating(false)} title="Новий проєкт">
        <NewProjectForm
          submitLabel="Створити"
          busyLabel={busy['project:new']}
          onSubmit={async (name) => {
            const project = await createProject(name);
            if (!project) return;
            setCreating(false);
            onOpen(project.id);
          }}
        />
      </Sheet>
    </div>
  );
}

function ProjectTile({ project, selected, onOpen }: { project: Project; selected: boolean; onOpen: (id: number) => void }) {
  const scope = projectScope(project.status === 'active' ? project.id : null);
  return (
    <li>
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.12 }}
        aria-current={selected || undefined}
        onClick={() => {
          haptics.impact('light');
          onOpen(project.id);
        }}
        className={`${scope.className} flex h-full min-h-36 w-full flex-col justify-between gap-3 rounded-[22px] border-2 bg-project-soft p-4 ${selected ? 'border-fg' : 'border-transparent'}`}
        style={scope.style}
      >
        <span className="line-clamp-3 w-full break-words font-display text-[17px] font-bold leading-snug">{project.name}</span>
        <span className="flex w-full items-end justify-between gap-2">
          <span>
            <span className="block font-display text-3xl font-bold leading-none text-project">{project.active_count}</span>
            <span className="mt-1 block text-[13px] text-muted">{pluralWord(project.active_count, ['активна', 'активні', 'активних'])}</span>
          </span>
          <span className="flex gap-1.5 text-project">
            {project.github_url && <Icon name="github" size={18} />}
            {project.has_context && <Icon name="target" size={18} />}
          </span>
        </span>
      </motion.button>
    </li>
  );
}
