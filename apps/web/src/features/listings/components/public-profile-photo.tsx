"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";

export function PublicProfilePhoto({ url, children }: { url: string | null; children: ReactNode }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!url || failedUrl === url) return <>{children}</>;
  return (
    <div className="absolute inset-0 overflow-hidden rounded-2xl">
      <Image
        src={url}
        alt=""
        fill
        sizes="(max-width: 640px) 160px, 240px"
        referrerPolicy="no-referrer"
        className="object-cover object-top"
        onError={() => setFailedUrl(url)}
      />
    </div>
  );
}
