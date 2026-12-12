import { getWebApp } from './webApp';

/**
 * Publishes two CSS variables:
 *  --app-vh    layout height (Telegram's stable viewport, so the keyboard never resizes the layout)
 *  --kb-offset how much the on-screen keyboard covers (used to lift sheets via transform)
 */
function update(): void {
  const root = document.documentElement.style;
  const app = getWebApp();
  const vv = window.visualViewport;

  const stable = app?.viewportStableHeight || vv?.height || window.innerHeight;
  root.setProperty('--app-vh', `${Math.round(stable)}px`);

  let kb = 0;
  if (vv) kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
  // Ignore tiny deltas (browser UI bars) that are not a keyboard.
  root.setProperty('--kb-offset', `${kb > 80 ? kb : 0}px`);
}

export function initViewport(): () => void {
  update();
  const app = getWebApp();
  const vv = window.visualViewport;
  app?.onEvent('viewportChanged', update);
  vv?.addEventListener('resize', update);
  window.addEventListener('orientationchange', update);
  return () => {
    app?.offEvent('viewportChanged', update);
    vv?.removeEventListener('resize', update);
    window.removeEventListener('orientationchange', update);
  };
}
