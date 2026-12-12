import { getWebApp } from './webApp';

/**
 * Publishes CSS variables:
 *  --app-vh    layout height (Telegram's stable viewport, so the keyboard never resizes the layout)
 *  --kb-offset how much the on-screen keyboard covers (used to lift sheets via transform)
 *  --safe-top  space taken by the notch and Telegram's own buttons in fullscreen
 */
function update(): void {
  const root = document.documentElement.style;
  const app = getWebApp();
  const vv = window.visualViewport;

  const stable = app?.viewportStableHeight || window.innerHeight;
  root.setProperty('--app-vh', `${Math.round(stable)}px`);

  const covered = vv ? Math.round(window.innerHeight - vv.height - vv.offsetTop) : 0;
  // Ignore tiny deltas (browser UI bars) that are not a keyboard.
  root.setProperty('--kb-offset', `${covered > 80 ? covered : 0}px`);
  root.setProperty('--safe-top', `${(app?.safeAreaInset?.top ?? 0) + (app?.contentSafeAreaInset?.top ?? 0)}px`);
}

const TG_EVENTS = ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged'] as const;

export function initViewport(): () => void {
  update();
  const app = getWebApp();
  const vv = window.visualViewport;
  TG_EVENTS.forEach((event) => app?.onEvent(event, update));
  vv?.addEventListener('resize', update);
  window.addEventListener('resize', update);
  return () => {
    TG_EVENTS.forEach((event) => app?.offEvent(event, update));
    vv?.removeEventListener('resize', update);
    window.removeEventListener('resize', update);
  };
}
