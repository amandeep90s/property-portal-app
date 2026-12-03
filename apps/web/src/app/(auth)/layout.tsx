import type { ReactNode } from "react";
import { LanguageSelector } from "@/features/language/language-selector";

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="min-h-screen bg-muted/40 px-4 py-8">
      <div className="mx-auto flex w-full max-w-5xl justify-end">
        <LanguageSelector />
      </div>
      <div className="mx-auto flex min-h-[calc(100vh-7rem)] max-w-md items-center justify-center">
        {children}
      </div>
    </main>
  );
}
