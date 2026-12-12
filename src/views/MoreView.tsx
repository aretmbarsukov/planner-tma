import { useState } from 'react';
import type { VaultState } from '../api/types';
import { Icon, Spinner, type IconName } from '../components/Icon';
import { Segmented } from '../components/Segmented';
import { Toggle } from '../components/Toggle';
import { plural } from '../lib/format';
import { useVault } from '../store/vault';
import { haptics, isHapticsEnabled, setHapticsEnabled } from '../tma/haptics';
import { getThemeChoice, setThemeChoice, type ThemeChoice } from '../tma/theme';
import { canFullscreen, toggleFullscreen } from '../tma/webApp';

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: 'auto', label: 'Авто' },
  { value: 'light', label: 'Світла' },
  { value: 'dark', label: 'Темна' },
];

const SHORTCUTS = [
  ['N', 'нова ідея'],
  ['M', 'надиктувати'],
  ['/', 'пошук'],
  ['↑ ↓', 'гортати ідеї'],
  ['Esc', 'закрити'],
];

export function MoreView({ state }: { state: VaultState }) {
  const { busy, sendExport, sendBackup } = useVault();
  const [haptic, setHaptic] = useState(isHapticsEnabled);
  const [theme, setTheme] = useState(getThemeChoice);
  const { stats } = state;

  return (
    <div className="px-4 pb-6 pt-4">
      <h1 className="flex min-h-11 items-center text-[28px] font-bold leading-tight">Ще</h1>
      <p className="mt-2 text-[17px] leading-relaxed">
        У сховищі {plural(stats.totalIdeas, ['ідея', 'ідеї', 'ідей'])}: {plural(stats.activeIdeas, ['активна', 'активні', 'активних'])} і{' '}
        {plural(stats.doneIdeas, ['виконана', 'виконані', 'виконаних'])}.
      </p>

      <div className="mt-5 flex flex-col divide-y divide-line rounded-[22px] bg-card px-4">
        <Row
          icon="file"
          title="Експорт ідей"
          text="Бот надішле в чат файл з усіма активними ідеями"
          busy={busy.export !== undefined}
          onClick={() => void sendExport()}
        />
        <Row
          icon="archive"
          title="Резервна копія"
          text="Бот надішле в чат файл бази. Щоб відновити, перешли його боту"
          busy={busy.backup !== undefined}
          onClick={() => void sendBackup()}
        />
        {canFullscreen() && <Row icon="expand" title="На весь екран" text="Список і картка ідеї поруч" onClick={toggleFullscreen} />}
        <div className="flex items-center justify-between gap-3 py-2">
          <span className="font-semibold">Вібрація</span>
          <Toggle
            label="Вібрація"
            checked={haptic}
            onChange={(value) => {
              setHaptic(value);
              setHapticsEnabled(value);
            }}
          />
        </div>
      </div>

      <section className="mt-7">
        <h2 className="text-[17px] font-bold">Тема</h2>
        <p className="mb-3 text-sm text-muted">«Авто» бере кольори з твого Telegram</p>
        <Segmented
          label="Тема"
          value={theme}
          options={THEMES}
          onChange={(value) => {
            setTheme(value);
            setThemeChoice(value);
          }}
        />
      </section>

      <section className="mt-7 hidden wide:block">
        <h2 className="mb-3 text-[17px] font-bold">Гарячі клавіші</h2>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
          {SHORTCUTS.map(([key, label]) => (
            <div key={key} className="contents">
              <dt>
                <kbd className="inline-block min-w-9 rounded-lg bg-fill px-2 py-1 text-center font-sans text-sm font-semibold">{key}</kbd>
              </dt>
              <dd className="text-muted">{label}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

interface RowProps {
  icon: IconName;
  title: string;
  text: string;
  busy?: boolean;
  onClick: () => void;
}

function Row({ icon, title, text, busy = false, onClick }: RowProps) {
  return (
    <button
      type="button"
      disabled={busy}
      className="flex min-h-16 w-full items-center gap-3.5 py-3"
      onClick={() => {
        haptics.impact('light');
        onClick();
      }}
    >
      {busy ? <Spinner size={22} /> : <Icon name={icon} />}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
    </button>
  );
}
