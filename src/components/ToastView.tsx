import { AnimatePresence, motion } from 'framer-motion';
import { useVault } from '../store/vault';

export function ToastView() {
  const { toast, dismissToast } = useVault();
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4"
      // Above the bottom bars, so it never hides a title or a main button
      style={{ bottom: 'calc(var(--kb-offset) + env(safe-area-inset-bottom) + 136px)' }}
      role="status"
      aria-live="polite"
    >
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl bg-fg py-1 pl-4 pr-1 text-[15px] text-card"
          >
            <button type="button" className="whitespace-pre-line py-2 pr-3" onClick={dismissToast}>
              {toast.text}
            </button>
            {toast.action && (
              <button
                type="button"
                className="min-h-10 shrink-0 rounded-xl px-3 font-bold"
                onClick={() => {
                  toast.action?.run();
                  dismissToast();
                }}
              >
                {toast.action.label}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
