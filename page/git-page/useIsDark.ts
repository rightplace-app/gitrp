// Whether the app shows a dark theme now. The host puts `dark` on the page's root element, and
// changes it when the person changes the theme.

import { useSyncExternalStore } from "react";

export const isDark = () => document.documentElement.classList.contains("dark");

export function subscribe(changed: () => void): () => void {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export function useIsDark(): boolean {
  return useSyncExternalStore(subscribe, isDark, () => true);
}
