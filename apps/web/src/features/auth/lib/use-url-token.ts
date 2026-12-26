"use client";

import { useEffect, useState } from "react";

function readTokenFromHash(): string | undefined {
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash) return undefined;
  return new URLSearchParams(hash).get("token") ?? undefined;
}

export function useUrlToken(initialToken?: string): { token?: string; resolved: boolean } {
  const [state, setState] = useState<{ token?: string; resolved: boolean }>(() => ({
    token: initialToken,
    resolved: Boolean(initialToken),
  }));

  useEffect(() => {
    const resolveToken = () => {
      setState({ token: readTokenFromHash() ?? initialToken, resolved: true });
    };
    resolveToken();
    window.addEventListener("hashchange", resolveToken);
    return () => window.removeEventListener("hashchange", resolveToken);
  }, [initialToken]);

  return state;
}
