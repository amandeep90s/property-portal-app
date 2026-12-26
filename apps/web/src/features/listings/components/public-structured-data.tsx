"use client";

import { useCspNonce } from "@/components/providers/csp-nonce-provider";

import { serializeStructuredData } from "../lib/serialize-structured-data";

export function PublicStructuredData({ data }: { data: Record<string, unknown> }) {
  const nonce = useCspNonce();

  return (
    <script
      nonce={nonce}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeStructuredData(data) }}
    />
  );
}
