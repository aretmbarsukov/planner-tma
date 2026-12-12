import sdk from '@twa-dev/sdk';

type TgWebApp = typeof sdk;

/** Returns the Telegram WebApp only when running inside the Telegram client. */
function resolve(): TgWebApp | null {
  // The package is CommonJS: depending on the bundler, the default import is either
  // the WebApp itself or the module object that holds it in `default`.
  const app = (sdk as TgWebApp & { default?: TgWebApp }).default ?? sdk;
  // initData is an empty string when the page is opened in a regular browser.
  return typeof app?.initData === 'string' && app.initData !== '' ? app : null;
}

const tg = resolve();

export const isTelegram = tg !== null;

export function getWebApp(): TgWebApp | null {
  return tg;
}

/** Runs a Telegram call safely; older clients may lack a method. */
export function safeCall(fn: (app: TgWebApp) => void): void {
  if (!tg) return;
  try {
    fn(tg);
  } catch {
    /* unsupported on this client version */
  }
}

export function initTelegram(): void {
  safeCall((app) => {
    app.ready();
    app.expand();
    // Prevent the sheet gestures from collapsing the whole mini app.
    if (app.isVersionAtLeast('7.7')) app.disableVerticalSwipes();
  });
}

const DESKTOP_PLATFORMS = ['tdesktop', 'macos', 'web', 'weba', 'webk', 'unigram'];

export const canFullscreen = (): boolean =>
  tg !== null && DESKTOP_PLATFORMS.includes(tg.platform) && tg.isVersionAtLeast('8.0');

export function toggleFullscreen(): void {
  safeCall((app) => (app.isFullscreen ? app.exitFullscreen() : app.requestFullscreen()));
}

/** Asks before closing while something is still being sent. */
export function setClosingConfirmation(enabled: boolean): void {
  safeCall((app) => (enabled ? app.enableClosingConfirmation() : app.disableClosingConfirmation()));
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Some Telegram WebViews block the Clipboard API
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

export function openLink(url: string): void {
  if (tg) safeCall((app) => app.openLink(url));
  else window.open(url, '_blank', 'noopener');
}
