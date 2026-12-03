"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

type AuthMode = "login" | "register" | "forgot" | "reset" | "verify";

const endpointByMode: Record<AuthMode, string> = {
  login: "/login",
  register: "/register",
  forgot: "/forgot-password",
  reset: "/reset-password",
  verify: "/verify-email",
};

export function AuthForm({ mode, token }: { mode: AuthMode; token?: string }) {
  const t = useTranslations("Auth");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");

    let body: Record<string, string>;
    if (mode === "verify" || mode === "reset") {
      if (!token) {
        setError(t("missingToken"));
        setPending(false);
        return;
      }
      body = { token };
    } else {
      body = { email };
    }

    if (mode === "login" || mode === "register" || mode === "reset") {
      body.password = password;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"}/api/v1/auth${endpointByMode[mode]}`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const responseBody: unknown = await response.json().catch(() => undefined);

      if (!response.ok) {
        throw new Error(readApiError(responseBody) ?? t("requestFailed"));
      }

      if (mode === "login") {
        router.replace("/");
        router.refresh();
        return;
      }

      setMessage(readApiError(responseBody) ?? t(`success.${mode}`));
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : t("requestFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="w-full rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <Link href="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground">
        {t("brand")}
      </Link>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">{t(`title.${mode}`)}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t(`description.${mode}`)}</p>

      <form className="mt-6 space-y-4" onSubmit={submit}>
        {mode !== "verify" && mode !== "reset" && (
          <label className="block space-y-1.5 text-sm font-medium">
            <span>{t("email")}</span>
            <input
              autoComplete="email"
              className="h-10 w-full rounded-lg border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
              maxLength={320}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
        )}

        {(mode === "login" || mode === "register" || mode === "reset") && (
          <label className="block space-y-1.5 text-sm font-medium">
            <span>{t("password")}</span>
            <input
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="h-10 w-full rounded-lg border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
              maxLength={128}
              minLength={mode === "login" ? 1 : 12}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="rounded-lg bg-muted p-3 text-sm">
            {message}
          </p>
        )}

        <button
          className="h-10 w-full rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          {pending ? t("submitting") : t(`submit.${mode}`)}
        </button>
      </form>

      <nav className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
        {mode !== "login" && mode !== "verify" && (
          <Link className="hover:text-foreground" href="/login">
            {t("links.login")}
          </Link>
        )}
        {mode !== "register" && mode !== "verify" && (
          <Link className="hover:text-foreground" href="/register">
            {t("links.register")}
          </Link>
        )}
        {mode === "login" && (
          <Link className="hover:text-foreground" href="/forgot-password">
            {t("links.forgot")}
          </Link>
        )}
        {mode === "verify" && (
          <Link className="hover:text-foreground" href="/login">
            {t("links.login")}
          </Link>
        )}
      </nav>
    </section>
  );
}

function readApiError(responseBody: unknown): string | undefined {
  if (
    typeof responseBody === "object" &&
    responseBody !== null &&
    "message" in responseBody &&
    typeof responseBody.message === "string"
  ) {
    return responseBody.message;
  }
  return undefined;
}
