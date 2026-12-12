import { motion } from 'framer-motion';
import { haptics } from '../tma/haptics';

interface Props {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}

export function Toggle({ checked, onChange, label }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        haptics.selection();
        onChange(!checked);
      }}
      className="flex h-11 w-14 shrink-0 items-center justify-center"
    >
      <span
        className={`relative block h-7 w-12 rounded-full border border-line ${checked ? 'bg-accent' : 'bg-surface'}`}
      >
        <motion.span
          className="absolute left-0.5 top-0.5 block h-6 w-6 rounded-full bg-white"
          animate={{ x: checked ? 20 : 0 }}
          transition={{ type: 'spring', stiffness: 600, damping: 36 }}
        />
      </span>
    </button>
  );
}
