import { useId } from 'react';
import { motion } from 'framer-motion';
import { haptics } from '../tma/haptics';

interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="flex rounded-2xl bg-fill p-1">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            className={`relative min-h-10 flex-1 rounded-xl px-3 text-center text-[15px] font-semibold ${selected ? '' : 'text-muted'}`}
            onClick={() => {
              if (selected) return;
              haptics.selection();
              onChange(option.value);
            }}
          >
            {selected && (
              <motion.span
                layoutId={id}
                className="absolute inset-0 rounded-xl bg-card"
                transition={{ type: 'spring', stiffness: 520, damping: 42 }}
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
