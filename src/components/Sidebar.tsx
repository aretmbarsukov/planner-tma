import type { VaultState } from '../api/types';
import { ALL_IDEAS, SECTIONS, type Section } from '../lib/sections';
import type { IdeaFilter } from '../views/IdeasView';
import { Icon } from './Icon';
import { projectScope } from './ProjectTag';

interface Props {
  state: VaultState;
  section: Section;
  filter: IdeaFilter;
  onGo: (section: Section, filter?: IdeaFilter) => void;
}

const ROW = 'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 font-medium';

export function Sidebar({ state, section, filter, onGo }: Props) {
  return (
    <nav aria-label="Розділи" className="scroll-y flex w-60 shrink-0 flex-col gap-1 border-r border-line p-3 pt-4">
      {SECTIONS.map(({ id, label, icon }) => {
        const on = section === id && (id !== 'ideas' || !filter.projectId);
        return (
          <button
            key={id}
            type="button"
            aria-current={on ? 'page' : undefined}
            className={`${ROW} ${on ? 'bg-card' : ''}`}
            onClick={() => onGo(id, id === 'ideas' ? ALL_IDEAS : undefined)}
          >
            <Icon name={icon} size={20} />
            <span className="flex-1">{id === 'ideas' ? 'Усі ідеї' : label}</span>
            {id === 'ideas' && <span className="text-sm tabular-nums text-muted">{state.stats.activeIdeas}</span>}
          </button>
        );
      })}
      <div className="mt-4 flex flex-col gap-1 border-t border-line pt-4">
        {state.projects
          .filter((p) => p.status === 'active')
          .map((p) => {
            const on = section === 'ideas' && filter.projectId === p.id;
            const scope = projectScope(p.id);
            return (
              <button
                key={p.id}
                type="button"
                aria-current={on ? 'page' : undefined}
                className={`${scope.className} ${ROW} ${on ? 'bg-project-soft' : ''}`}
                style={scope.style}
                onClick={() => onGo('ideas', { ...ALL_IDEAS, projectId: p.id })}
              >
                <span className="mx-1 h-3 w-3 shrink-0 rounded-full bg-project" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <span className="text-sm tabular-nums text-muted">{p.active_count}</span>
              </button>
            );
          })}
      </div>
    </nav>
  );
}
