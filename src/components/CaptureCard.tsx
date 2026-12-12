import { motion } from 'framer-motion';
import { useVault, type Capture } from '../store/vault';
import { Button } from './Button';
import { Spinner } from './Icon';

export function CaptureCard({ capture }: { capture: Capture }) {
  const { retryCapture, dropCapture } = useVault();
  const preview = 'text' in capture.input ? capture.input.text : 'Голосова ідея';
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="rounded-[22px] bg-card px-4 py-3.5"
    >
      <p className={`line-clamp-3 text-[15px] ${capture.error ? '' : 'breathe'}`}>{preview}</p>
      {capture.error ? (
        <>
          <p className="mt-2 whitespace-pre-line text-[15px] text-danger" role="alert">
            {capture.error}
          </p>
          <div className="mt-3 flex gap-2">
            <Button className="flex-1" onClick={() => dropCapture(capture.key)}>
              Прибрати
            </Button>
            <Button variant="primary" className="flex-1" onClick={() => void retryCapture(capture)}>
              Повторити
            </Button>
          </div>
        </>
      ) : (
        <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-muted">
          <Spinner size={15} /> AI складає картку, це до хвилини
        </p>
      )}
    </motion.li>
  );
}
