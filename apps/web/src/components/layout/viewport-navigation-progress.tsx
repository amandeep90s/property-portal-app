"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const RESET_DELAY_MS = 12_000;

export function ViewportNavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const currentRoute = `${pathname}${search ? `?${search}` : ""}`;
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const isPending = pendingRoute !== null && pendingRoute !== currentRoute;

  useEffect(() => {
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const link = target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;

      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (destination.href === window.location.href) return;
      if (destination.pathname === window.location.pathname && destination.search === window.location.search) return;

      setPendingRoute(`${destination.pathname}${destination.search}`);
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => setPendingRoute(null), RESET_DELAY_MS);
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, []);

  return (
    <div aria-hidden="true" className="viewport-navigation-progress" data-pending={isPending ? "true" : "false"}>
      <span className="viewport-navigation-progress__bar" />
    </div>
  );
}
