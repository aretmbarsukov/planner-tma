import { getWebApp, safeCall } from './webApp';

const DARK_FALLBACK: Record<string, string> = {
  bg_color: '#17212b',
  text_color: '#f5f7fa',
  hint_color: '#9aa7b4',
  link_color: '#6ab3f3',
  button_color: '#5288c1',
  button_text_color: '#ffffff',
  secondary_bg_color: '#0e1621',
  section_bg_color: '#17212b',
  destructive_text_color: '#ff7b72',
  section_separator_color: '#2b3a4a',
};

function setVars(params: Record<string, string | undefined>): void {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value)) {
      // Telegram keys are snake_case; CSS variables are kebab-case.
      root.style.setProperty(`--tg-theme-${key.replace(/_/g, '-')}`, value);
    }
  }
  const sep = params.section_separator_color;
  if (sep) root.style.setProperty('--tg-theme-separator-color', sep);
}

function applyTheme(): void {
  const app = getWebApp();
  const root = document.documentElement;
  if (app) {
    setVars({ ...app.themeParams });
    root.dataset.scheme = app.colorScheme;
    root.style.colorScheme = app.colorScheme;
    safeCall((a) => {
      const bg = a.themeParams.secondary_bg_color ?? a.themeParams.bg_color;
      if (bg) {
        a.setHeaderColor(bg as `#${string}`);
        a.setBackgroundColor(bg as `#${string}`);
      }
    });
    return;
  }
  // Browser fallback: follow the OS scheme.
  const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  if (dark) setVars(DARK_FALLBACK);
  root.dataset.scheme = dark ? 'dark' : 'light';
  root.style.colorScheme = dark ? 'dark' : 'light';
}

/** Applies the theme and keeps it in sync; returns an unsubscribe function. */
export function initTheme(): () => void {
  applyTheme();
  const app = getWebApp();
  if (app) {
    app.onEvent('themeChanged', applyTheme);
    return () => app.offEvent('themeChanged', applyTheme);
  }
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
  mq?.addEventListener('change', applyTheme);
  return () => mq?.removeEventListener('change', applyTheme);
}
