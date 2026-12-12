import WebApp from '@twa-dev/sdk';

type TgWebApp = typeof WebApp;

/** Returns the Telegram WebApp only when running inside the Telegram client. */
function resolve(): TgWebApp | null {
  try {
    // initData is an empty string when the page is opened in a regular browser.
    if (WebApp && typeof WebApp.initData === 'string' && WebApp.initData !== '') return WebApp;
  } catch {
    /* SDK script not available */
  }
  return null;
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
