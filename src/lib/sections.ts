import type { IconName } from '../components/Icon';
import type { IdeaFilter } from '../views/IdeasView';

export type Section = 'ideas' | 'projects' | 'more';

export const SECTIONS: { id: Section; label: string; icon: IconName }[] = [
  { id: 'ideas', label: 'Ідеї', icon: 'ideas' },
  { id: 'projects', label: 'Проєкти', icon: 'projects' },
  { id: 'more', label: 'Ще', icon: 'more' },
];

export const ALL_IDEAS: IdeaFilter = { status: 'active', projectId: null, effort: null };
