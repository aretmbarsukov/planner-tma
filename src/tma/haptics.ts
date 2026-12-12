import { safeCall } from './webApp';

type Impact = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type Notice = 'error' | 'success' | 'warning';

const STORAGE_KEY = 'planner:haptics';

function load(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

let enabled = load();

export function setHapticsEnabled(value: boolean): void {
  enabled = value;
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off');
  } catch {
    /* storage unavailable: the choice lasts until the app is closed */
  }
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
