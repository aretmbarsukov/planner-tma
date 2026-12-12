import { motion } from 'framer-motion';
import type { IdeaSummary } from '../api/types';
import { formatDate } from '../lib/format';
import { haptics } from '../tma/haptics';
import { EffortMark } from './EffortMark';
import { Icon, Spinner } from './Icon';
import { ProjectTag } from './ProjectTag';

interface Props {
  idea: IdeaSummary;
  projectName: string | null;
  selected: boolean;
  busyLabel?: string;
  onOpen: (id: number) => void;
}

export function IdeaCard({ idea, projectName, selected, busyLabel, onOpen }: Props) {
  const draft = idea.status === 'draft';
  const border = selected ? 'border-fg' : draft ? 'border-dashed border-line' : 'border-transparent';
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.2 }}
    >
      <motion.button
        type="button"
        whileTap={{ scale: 0.985 }}
        transition={{ duration: 0.12 }}
        aria-current={selected || undefined}
        data-idea={idea.id}
        onClick={() => {
          haptics.impact('light');
          onOpen(idea.id);
        }}
        className={`block w-full rounded-[22px] border-2 bg-card px-4 py-3.5 ${border}`}
      >
        <span className="flex items-center justify-between gap-3">
          {draft ? (
            <span className="text-sm font-semibold text-muted">Обери проєкт</span>
          ) : (
            <ProjectTag id={idea.project_id} name={projectName ?? 'Без проєкту'} />
          )}
          <EffortMark effort={idea.effort} />
        </span>
        <span className={`mt-1.5 block font-display text-[17px] font-bold leading-snug ${idea.status === 'done' ? 'text-muted line-through' : ''}`}>
          {idea.title}
        </span>
        {idea.summary && <span className="mt-1 line-clamp-2 text-[15px] leading-snug text-muted">{idea.summary}</span>}
        <span className="mt-2 flex items-center gap-1.5 text-[13px] text-muted">
          {busyLabel ? (
            <>
              <Spinner size={14} /> {busyLabel}
            </>
          ) : (
            <>
              {idea.source === 'voice' && <Icon name="mic" size={14} />}
              {formatDate(idea.created_at)}
            </>
          )}
        </span>
      </motion.button>
    </motion.li>
  );
}
