import { useEffect, useRef, useState } from 'react';
import type { IdeaInput } from '../api/types';
import { MAX_RECORDING_MS, RecorderError, isRecordingSupported, startRecording, type Recording } from '../audio/recorder';
import { formatTimer } from '../lib/format';
import { haptics } from '../tma/haptics';
import { Button, IconButton } from './Button';

const MAX_TEXT = 8000;
const BARS = 28;

interface Props {
  placeholder: string;
  submitLabel: string;
  /** Start recording as soon as the composer opens. */
  startWithVoice?: boolean;
  onSubmit: (input: IdeaInput) => void;
}

type Mode = 'text' | 'starting' | 'recording' | 'encoding';

export function Composer({ placeholder, submitLabel, startWithVoice = false, onSubmit }: Props) {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<Mode>(startWithVoice ? 'starting' : 'text');
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState<Recording | null>(null);
  const active = useRef<Recording | null>(null);
  const mounted = useRef(true);
  const autoStarted = useRef(false);

  const record = async () => {
    setError(null);
    setMode('starting');
    try {
      if (!isRecordingSupported()) throw new RecorderError('Тут запис не підтримується. Надішли голосове боту в чат.');
      const next = await startRecording();
      if (!mounted.current) {
        next.cancel();
        return;
      }
      haptics.impact('medium');
      active.current = next;
      setRecording(next);
      setMode('recording');
    } catch (err) {
      if (!mounted.current) return;
      setError(err instanceof RecorderError ? err.message : 'Не вдалося почати запис.');
      setMode('text');
    }
  };

  useEffect(() => {
    mounted.current = true;
    if (startWithVoice && !autoStarted.current) {
      autoStarted.current = true;
      void record();
    }
    return () => {
      mounted.current = false;
      active.current?.cancel();
      active.current = null;
    };
    // Runs once per opening
  }, []);

  const stop = async (send: boolean) => {
    const current = active.current;
    if (!current) return;
    active.current = null;
    if (!send) {
      current.cancel();
      setRecording(null);
      setMode('text');
      return;
    }
    setMode('encoding');
    try {
      onSubmit({ audio: await current.finish() });
    } catch (err) {
      setError(err instanceof RecorderError ? err.message : 'Не вдалося обробити запис.');
      setRecording(null);
      setMode('text');
    }
  };

  const trimmed = text.trim();
  const submitText = () => {
    if (trimmed) onSubmit({ text: trimmed });
  };

  if (mode !== 'text') {
    return (
      <div className="flex flex-col gap-5 pt-2">
        <Meter recording={recording} onLimit={() => void stop(true)} />
        <div className="flex gap-2">
          <Button className="flex-1" disabled={mode !== 'recording'} onClick={() => void stop(false)}>
            Скасувати
          </Button>
          <Button
            variant="accent"
            icon="send"
            className="flex-[2]"
            disabled={mode === 'starting'}
            busyLabel={mode === 'encoding' ? 'Готую запис…' : undefined}
            onClick={() => void stop(true)}
          >
            {submitLabel}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        submitText();
      }}
    >
      <textarea
        autoFocus={!startWithVoice}
        className="field scroll-y min-h-32 resize-none text-[17px] wide:min-h-44"
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={MAX_TEXT}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            submitText();
          }
        }}
      />
      {error && <p className="text-[15px] text-danger" role="alert">{error}</p>}
      <div className="flex gap-2">
        <IconButton icon="mic" label="Надиктувати" className="h-12 w-12 bg-fill" onClick={() => void record()} />
        <Button type="submit" variant="accent" className="flex-1" disabled={!trimmed}>
          {submitLabel}
        </Button>
      </div>
      <p className="hidden text-sm text-muted wide:block">Ctrl + Enter, щоб надіслати</p>
    </form>
  );
}

/** Timer and live waveform; bars are moved with transforms outside of React rendering. */
function Meter({ recording, onLimit }: { recording: Recording | null; onLimit: () => void }) {
  const bars = useRef<HTMLDivElement>(null);
  const [elapsed, setElapsed] = useState(0);
  const limit = useRef(onLimit);
  useEffect(() => {
    limit.current = onLimit;
  });

  useEffect(() => {
    if (!recording) return undefined;
    const startedAt = Date.now();
    const levels = new Array<number>(BARS).fill(0);
    let frame = 0;
    let lastPush = 0;
    const draw = (time: number) => {
      if (time - lastPush > 60) {
        lastPush = time;
        levels.shift();
        levels.push(recording.level());
        const nodes = bars.current?.children;
        if (nodes) levels.forEach((level, i) => ((nodes[i] as HTMLElement).style.transform = `scaleY(${0.08 + level * 0.92})`));
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const timer = setInterval(() => {
      const ms = Date.now() - startedAt;
      setElapsed(ms);
      if (ms >= MAX_RECORDING_MS) {
        clearInterval(timer);
        limit.current();
      }
    }, 250);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
    };
  }, [recording]);

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="font-display text-4xl font-bold tabular-nums" aria-live="off">
        {formatTimer(elapsed)}
      </p>
      <div ref={bars} className="flex h-16 w-full items-center justify-center gap-1" aria-hidden>
        {Array.from({ length: BARS }, (_, i) => (
          <span key={i} className="h-full w-1.5 rounded-full bg-accent" style={{ transform: 'scaleY(0.08)' }} />
        ))}
      </div>
      <p className="text-[15px] text-muted">{recording ? 'Говори, я слухаю' : 'Вмикаю мікрофон…'}</p>
    </div>
  );
}
