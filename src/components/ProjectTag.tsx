import type { CSSProperties } from 'react';
import { projectHue } from '../lib/format';

/** Props that give an element (and everything inside) the colour of a project. */
export function projectScope(projectId: number | null | undefined): { className: string; style?: CSSProperties } {
  if (!projectId) return { className: 'project-scope project-none' };
  return { className: 'project-scope', style: { '--hue': projectHue(projectId) } as CSSProperties };
}

export function ProjectTag({ id, name, className = '' }: { id: number | null; name: string; className?: string }) {
  const scope = projectScope(id);
  return (
    <span className={`${scope.className} inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold ${className}`} style={scope.style}>
      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-project" aria-hidden />
      <span className="truncate text-project">{name}</span>
    </span>
  );
}
