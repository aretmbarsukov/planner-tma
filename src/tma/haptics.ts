import { safeCall } from './webApp';

type Impact = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type Notice = 'error' | 'success' | 'warning';

let enabled = true;

export function setHapticsEnabled(value: boolean): void {
  enabled = value;
}

export function isHapticsEnabled(): boolean {
  return enabled;
}

export const haptics = {
  impact(style: Impact = 'light'): void {
    if (enabled) safeCall((a) => a.HapticFeedback.impactOccurred(style));
  },
  selection(): void {
    if (enabled) safeCall((a) => a.HapticFeedback.selectionChanged());
  },
  notify(type: Notice): void {
    if (enabled) safeCall((a) => a.HapticFeedback.notificationOccurred(type));
  },
};
