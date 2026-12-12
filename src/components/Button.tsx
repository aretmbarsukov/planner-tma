import { motion, type HTMLMotionProps } from 'framer-motion';
import { haptics } from '../tma/haptics';

type Variant = 'primary' | 'secondary' | 'danger';

interface Props extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  children: React.ReactNode;
}

const STYLES: Record<Variant, string> = {
  primary: 'bg-accent text-accent-fg',
  secondary: 'bg-surface text-fg',
  danger: 'bg-surface text-danger',
};

export function Button({ variant = 'primary', className = '', onClick, children, ...rest }: Props) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.12 }}
      className={`min-h-12 w-full rounded-xl px-4 font-semibold ${STYLES[variant]} ${className}`}
      onClick={(e) => {
        haptics.impact(variant === 'danger' ? 'medium' : 'light');
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
