import { useEffect, useState } from 'react';
import type { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { Icon, Spinner } from '../components/Icon';

const SLOW_AFTER_MS = 2_500;

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-8 text-center" style={{ height: 'var(--app-vh)' }}>
      {children}
    </div>
  );
}

/** Shown in a regular browser, where Telegram cannot confirm who is asking. */
export function OutsideTelegram() {
  return (
    <Screen>
      <Icon name="ideas" size={48} />
      <h1 className="text-2xl font-bold">Відкрий «Планер» у Telegram</h1>
      <p className="max-w-sm text-muted">
        Ідеї особисті, тому застосунок показує їх лише власнику бота. Зайди в чат з ботом і натисни кнопку меню.
      </p>
    </Screen>
  );
}

export function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Screen>
      <Spinner size={32} />
      <div role="status">
        <h1 className="text-xl font-bold">{slow ? 'Сервер прокидається' : 'Відкриваю ідеї'}</h1>
        {slow && <p className="mt-2 max-w-xs text-muted">Після паузи це займає до хвилини. Далі все працюватиме швидко.</p>}
      </div>
    </Screen>
  );
}

export function LoadFailed({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  return (
    <Screen>
      <h1 className="text-xl font-bold">{error.isAuth ? 'Немає доступу' : 'Не вдалося завантажити ідеї'}</h1>
      <p className="max-w-sm text-muted">{error.message}</p>
      {!error.isAuth && (
        <Button variant="primary" icon="refresh" onClick={onRetry}>
          Спробувати ще раз
        </Button>
      )}
    </Screen>
  );
}
