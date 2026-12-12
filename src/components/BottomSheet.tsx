import { useEffect } from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import { haptics } from '../tma/haptics';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

const CLOSE_OFFSET = 100;
const CLOSE_VELOCITY = 500;

export function BottomSheet({ open, onClose, title, children }: Props) {
  const controls = useDragControls();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (info.offset.y > CLOSE_OFFSET || info.velocity.y > CLOSE_VELOCITY) {
      haptics.impact('light');
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden
          />
          {/* The wrapper is lifted over the keyboard with a transform, never with top/bottom. */}
          <div
            className="absolute inset-x-0 bottom-0"
            style={{ transform: 'translateY(calc(-1 * var(--kb-offset)))' }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              className="mx-auto flex w-full max-w-xl flex-col rounded-t-3xl bg-bg"
              style={{ maxHeight: 'calc(var(--app-vh) - 48px)', willChange: 'transform' }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 38 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              dragListener={false}
              dragControls={controls}
              onDragEnd={handleDragEnd}
            >
              <DragHandle onStart={(e) => controls.start(e)} />
              {title && <h2 className="px-4 pb-2 text-lg font-semibold">{title}</h2>}
              <div
                className="scroll-y px-4 pb-4"
                style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
              >
                {children}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Only the handle starts the drag, so scrolling the sheet content never closes it. */
function DragHandle({ onStart }: { onStart: (e: React.PointerEvent) => void }) {
  return (
    <div className="flex h-8 shrink-0 cursor-grab touch-none items-center justify-center" onPointerDown={onStart}>
      <span className="h-1.5 w-10 rounded-full bg-line" aria-hidden />
    </div>
  );
}
