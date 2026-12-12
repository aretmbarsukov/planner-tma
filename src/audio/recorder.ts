export const MAX_RECORDING_MS = 5 * 60_000;
const SAMPLE_RATE = 16_000;
const MIN_RECORDING_MS = 600;

export class RecorderError extends Error {}

export const isRecordingSupported = (): boolean =>
  typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia) && typeof AudioContext !== 'undefined';

export interface Recording {
  /** Current loudness, 0..1 */
  level: () => number;
  /** Stops and returns the audio ready to be sent. */
  finish: () => Promise<Blob>;
  cancel: () => void;
}

function encodeWav(samples: Float32Array): Blob {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([view], { type: 'audio/wav' });
}

/** Phones record webm or mp4, which Gemini does not officially accept, so convert to 16 kHz mono WAV. */
async function toWav(blob: Blob, context: AudioContext): Promise<Blob> {
  const decoded = await context.decodeAudioData(await blob.arrayBuffer());
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * SAMPLE_RATE)), SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  return encodeWav((await offline.startRendering()).getChannelData(0));
}

function describeMicError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Немає доступу до мікрофона. Дозволь його для Telegram або надішли голосове боту в чат.';
  if (name === 'NotFoundError') return 'Мікрофон не знайдено.';
  return 'Не вдалося почати запис. Надішли голосове боту в чат.';
}

export async function startRecording(): Promise<Recording> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (err) {
    throw new RecorderError(describeMicError(err));
  }

  let context: AudioContext | undefined;
  const release = () => {
    stream.getTracks().forEach((track) => track.stop());
    if (context && context.state !== 'closed') void context.close();
  };
  try {
    context = new AudioContext();
    const audioContext = context;
    void audioContext.resume();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 512;
    audioContext.createMediaStreamSource(stream).connect(analyser);
    const buffer = new Uint8Array(analyser.fftSize);

    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.start(1000);
    const startedAt = Date.now();

    return {
      level: () => {
        analyser.getByteTimeDomainData(buffer);
        let sum = 0;
        for (const value of buffer) sum += ((value - 128) / 128) ** 2;
        return Math.min(1, Math.sqrt(sum / buffer.length) * 4);
      },
      finish: async () => {
        try {
          await new Promise<void>((resolve) => {
            recorder.onstop = () => resolve();
            if (recorder.state === 'inactive') resolve();
            else recorder.stop();
          });
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          if (Date.now() - startedAt < MIN_RECORDING_MS || blob.size === 0) throw new RecorderError('Запис закороткий. Спробуй ще раз.');
          try {
            return await toWav(blob, audioContext);
          } catch {
            return blob; // the server may still understand the original format
          }
        } finally {
          release();
        }
      },
      cancel: () => {
        if (recorder.state !== 'inactive') recorder.stop();
        release();
      },
    };
  } catch {
    release();
    throw new RecorderError('Не вдалося почати запис. Надішли голосове боту в чат.');
  }
}
