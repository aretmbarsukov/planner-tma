import type { Effort } from '../api/types';
import { EFFORT } from '../lib/format';

/** Three rising bars: the more are filled, the bigger the idea. */
export function EffortMark({ effort, showLabel = false }: { effort: Effort | null; showLabel?: boolean }) {
  if (!effort) return null;
  const { label, hint, bars } = EFFORT[effort];
  return (
    <span className="inline-flex shrink-0 items-center gap-2" title={`${label}: ${hint}`}>
      <span className="flex items-end gap-[3px]" aria-hidden>
        {[7, 11, 15].map((height, i) => (
          <span key={height} className={`w-1 rounded-full bg-fg ${i < bars ? '' : 'opacity-20'}`} style={{ height }} />
        ))}
      </span>
      {showLabel ? (
        <span className="text-sm">
          <span className="font-semibold">{label}</span> <span className="text-muted">{hint}</span>
        </span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}
