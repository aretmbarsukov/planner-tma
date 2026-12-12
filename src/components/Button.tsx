import { motion, type HTMLMotionProps } from 'framer-motion';
import { haptics } from '../tma/haptics';
import { Icon, Spinner, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'danger' | 'accent';

const STYLES: Record<Variant, string> = {
  primary: 'bg-fg text-card',
  accent: 'bg-accent text-accent-fg',
  secondary: 'bg-fill text-fg',
  danger: 'bg-fill text-danger',
};

interface Props extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  icon?: IconName;
  /** Replaces the text and blocks the button while an action is running. */
  busyLabel?: string;
  children: React.ReactNode;
}

export function Button({ variant = 'secondary', icon, busyLabel, className = '', onClick, disabled, children, ...rest }: Props) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.12 }}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 py-2 text-center font-semibold ${STYLES[variant]} ${className}`}
      disabled={disabled || busyLabel !== undefined}
      onClick={(e) => {
        haptics.impact(variant === 'danger' ? 'medium' : 'light');
        onClick?.(e);
      }}
      {...rest}
    >
      {busyLabel !== undefined ? <Spinner /> : icon && <Icon name={icon} size={20} />}
      <span>{busyLabel ?? children}</span>
    </motion.button>
  );
}

interface IconButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  icon: IconName;
  label: string;
  busy?: boolean;
}

export function IconButton({ icon, label, busy = false, className = 'bg-fill', onClick, disabled, ...rest }: IconButtonProps) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      whileTap={{ scale: 0.92 }}
      transition={{ duration: 0.12 }}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${className}`}
      disabled={disabled || busy}
      onClick={(e) => {
        haptics.impact('light');
        onClick?.(e);
      }}
      {...rest}
    >
      {busy ? <Spinner /> : <Icon name={icon} />}
    </motion.button>
  );
}
