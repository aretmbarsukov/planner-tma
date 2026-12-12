import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import { haptics } from '../tma/haptics';
import { useBackButton } from '../tma/useBackButton';
import { useIsWide } from '../lib/useIsWide';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const CLOSE_OFFSET = 100;
const CLOSE_VELOCITY = 500;

/** Bottom sheet on phones, centred dialog on wide screens. */
export function Sheet({ open, ...rest }: Props) {
  return <AnimatePresence>{open && <SheetBody {...rest} />}</AnimatePresence>;
}

function SheetBody({ onClose, title, children }: Omit<Props, 'open'>) {
  const controls = useDragControls();
  const wide = useIsWide();
  const panel = useRef<HTMLDivElement>(null);
  useBackButton(true, onClose);

  useEffect(() => {
    const previous = document.activeElement;
    if (panel.current && !panel.current.contains(previous)) panel.current.focus();
    return () => {
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, []);

  // On window: focus falls back to the page when the focused button disappears
  useEffect(() => {
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [onClose]);

  const trapFocus = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !panel.current) return;
    // Keep keyboard focus inside the dialog
    const focusable = panel.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea, a[href]');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first) return;
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const handleDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (info.offset.y > CLOSE_OFFSET || info.velocity.y > CLOSE_VELOCITY) {
      haptics.impact('light');
      onClose();
    }
  };

  const hidden = wide ? { opacity: 0, y: 12, scale: 0.98 } : { y: '100%' };
  return (
    <div className="fixed inset-0 z-50" onKeyDown={trapFocus}>
      <motion.div
        className="absolute inset-0 bg-black/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        aria-hidden
      />
      {/* The wrapper is lifted over the keyboard with a transform, so the layout never jumps. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 wide:inset-0 wide:flex wide:items-center wide:justify-center wide:p-8"
        style={{ transform: 'translateY(calc(-1 * var(--kb-offset)))' }}
      >
        <motion.div
          ref={panel}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="pointer-events-auto mx-auto flex w-full max-w-xl flex-col rounded-t-[28px] bg-card outline-none wide:mx-0 wide:rounded-[28px]"
          style={{ maxHeight: 'calc(min(var(--app-vh), 100dvh) - var(--kb-offset) - var(--safe-top) - 24px)' }}
          initial={hidden}
          animate={wide ? { opacity: 1, y: 0, scale: 1 } : { y: 0 }}
          exit={hidden}
          transition={wide ? { duration: 0.18 } : { type: 'spring', stiffness: 420, damping: 40 }}
          drag={wide ? false : 'y'}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.6 }}
          dragListener={false}
          dragControls={controls}
          onDragEnd={handleDragEnd}
        >
          <div
            className="shrink-0 touch-none px-5 pb-3 pt-2.5 wide:pt-6"
            onPointerDown={(e) => {
              if (!wide) controls.start(e);
            }}
          >
            <span className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-fill wide:hidden" aria-hidden />
            <h2 className="text-xl font-bold">{title}</h2>
          </div>
          {/* Only the header starts the drag, so scrolling the content never closes the sheet. */}
          <div className="scroll-y min-h-0 px-5" style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
