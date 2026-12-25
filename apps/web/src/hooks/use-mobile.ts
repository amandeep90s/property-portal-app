import * as React from "react";

const MOBILE_BREAKPOINT = 768;
const COMPACT_VIEWPORT_MAX_WIDTH = 1024;

function createMediaQueryStore(query: string) {
  return {
    subscribe(onStoreChange: () => void) {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener("change", onStoreChange);
      return () => mediaQuery.removeEventListener("change", onStoreChange);
    },
    getSnapshot: () => window.matchMedia(query).matches,
    getServerSnapshot: () => false,
  };
}

const mobileStore = createMediaQueryStore(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
const compactViewportStore = createMediaQueryStore(`(max-width: ${COMPACT_VIEWPORT_MAX_WIDTH - 1}px)`);

export function useIsMobile() {
  return React.useSyncExternalStore(mobileStore.subscribe, mobileStore.getSnapshot, mobileStore.getServerSnapshot);
}

export function useIsCompactViewport() {
  return React.useSyncExternalStore(
    compactViewportStore.subscribe,
    compactViewportStore.getSnapshot,
    compactViewportStore.getServerSnapshot,
  );
}
