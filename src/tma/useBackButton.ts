import { useEffect, useRef } from 'react';
import { safeCall } from './webApp';

// The topmost layer (an open sheet over an open card) handles "back"
const layers: Array<() => void> = [];
const handleBack = () => layers[layers.length - 1]?.();

/** Shows Telegram's native back button while `visible` (it also handles the Android back gesture). */
export function useBackButton(visible: boolean, onBack: () => void): void {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    if (!visible) return undefined;
    const layer = () => latest.current();
    layers.push(layer);
    if (layers.length === 1) {
      safeCall((app) => {
        app.BackButton.onClick(handleBack);
        app.BackButton.show();
      });
    }
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      if (layers.length > 0) return;
      safeCall((app) => {
        app.BackButton.offClick(handleBack);
        app.BackButton.hide();
      });
    };
  }, [visible]);
}
