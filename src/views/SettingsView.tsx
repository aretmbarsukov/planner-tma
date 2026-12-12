import { useState } from 'react';
import { Toggle } from '../components/Toggle';
import { isHapticsEnabled, setHapticsEnabled } from '../tma/haptics';
import { isTelegram } from '../tma/webApp';

export function SettingsView() {
  const [haptic, setHaptic] = useState(isHapticsEnabled());

  return (
    <section className="p-4">
      <h1 className="mb-3 text-2xl font-bold">Налаштування</h1>
      <div className="rounded-2xl border border-line bg-card px-4">
        <div className="flex items-center justify-between py-1">
          <span>Тактильний відгук</span>
          <Toggle
            label="Тактильний відгук"
            checked={haptic}
            onChange={(v) => {
              setHaptic(v);
              setHapticsEnabled(v);
            }}
          />
        </div>
      </div>
      <p className="mt-4 text-sm text-hint">
        {isTelegram ? 'Підключено до Telegram.' : 'Демо-режим: відкрито поза Telegram, дані локальні.'}
      </p>
    </section>
  );
}
