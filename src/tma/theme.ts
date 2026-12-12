import { getWebApp, safeCall } from './webApp';

export type ThemeChoice = 'auto' | 'light' | 'dark';

const STORAGE_KEY = 'planner:theme';
const PREFIX = '--tg-theme-';

function load(): ThemeChoice {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

let choice = load();

export const getThemeChoice = (): ThemeChoice => choice;

export function setThemeChoice(value: ThemeChoice): void {
  choice = value;
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* storage unavailable: the choice lasts until the app is closed */
  }
  applyTheme();
}

function setVars(params: Record<string, string | undefined>): void {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value)) {
      // Telegram keys are snake_case; CSS variables are kebab-case.
      root.style.setProperty(`${PREFIX}${key.replace(/_/g, '-')}`, value);
    }
  }
}

/** Drops Telegram's colours (the SDK sets them inline too), so the palettes from index.css apply. */
function clearVars(): void {
  const { style } = document.documentElement;
  [...style].filter((name) => name.startsWith(PREFIX)).forEach((name) => style.removeProperty(name));
}

function applyTheme(): void {
  const app = getWebApp();
  const root = document.documentElement;
  const system = app?.colorScheme ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const scheme = choice === 'auto' ? system : choice;
  root.dataset.scheme = scheme;
  root.style.colorScheme = scheme;
  clearVars();
  // The user's own Telegram colours only fit the scheme they were made for
  if (app && scheme === system) setVars({ ...app.themeParams });

  const page = getComputedStyle(root).getPropertyValue(`${PREFIX}secondary-bg-color`).trim();
  if (/^#[0-9a-f]{6}$/i.test(page)) {
    safeCall((a) => {
      a.setHeaderColor(page as `#${string}`);
      a.setBackgroundColor(page as `#${string}`);
    });
  }
}

/** Applies the theme and keeps it in sync with Telegram or, in a browser, with the system. */
export function initTheme(): void {
  applyTheme();
  const app = getWebApp();
  if (app) app.onEvent('themeChanged', applyTheme);
  else window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
}
