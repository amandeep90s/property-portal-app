"use client";

import Link from "next/link";
import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { Package, Plus, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { accountApi } from "@/features/account/lib/account-api";
import { authApi } from "@/features/auth/lib/auth-api";
import { formatInrAmount } from "@/lib/format-inr";
import { GoodsDraftForm } from "./components/goods-draft-form";
import { goodsApi } from "./lib/goods-api";

export function SellerGoodsPage() {
  const t = useTranslations("SellerGoods");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [editor, setEditor] = useState<string | null>(null);
  const session = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
  const userId = session.data?.user.id;
  const profile = useQuery({
    queryKey: ["account-profile", userId],
    queryFn: async () => {
      try {
        return await accountApi.getMyProfile();
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: Boolean(userId),
    retry: false,
  });
  const canManage = Boolean(profile.data?.capabilities.some((role) => role === "OWNER" || role === "DEALER"));
  const drafts = useInfiniteQuery({
    queryKey: ["seller-goods-drafts", userId],
    queryFn: ({ pageParam }) => goodsApi.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: Boolean(userId && canManage),
    retry: false,
  });
  const categories = useQuery({
    queryKey: ["goods-categories"],
    queryFn: goodsApi.categories,
    enabled: Boolean(userId && canManage && editor),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const draft = useQuery({
    queryKey: ["seller-goods-draft", userId, editor],
    queryFn: () => {
      if (!editor || editor === "new") throw new Error("A goods draft ID is required.");
      return goodsApi.get(editor);
    },
    enabled: Boolean(userId && canManage && editor && editor !== "new"),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const remove = useMutation({
    mutationFn: goodsApi.remove,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["seller-goods-drafts", userId] });
    },
  });
  function errorMessage(error: unknown, fallback: string) {
    if (error instanceof ApiClientError) {
      if (error.status === 401) return t("signInRequired");
      if (error.status === 403) return t("permissionFailed");
      if (error.status === 429) return t("rateLimited");
    }
    return fallback;
  }

  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
            <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
          </div>
          {userId && canManage && !editor && (
            <Button type="button" className="w-fit" onClick={() => setEditor("new")}>
              <Plus aria-hidden="true" />
              {t("create")}
            </Button>
          )}
        </header>

        <Alert>
          <AlertDescription>{t("privateNotice")}</AlertDescription>
        </Alert>
        {(session.isPending || (userId && profile.isPending)) && <Loading label={t("loading")} />}
        {session.isError && (
          <ErrorState message={errorMessage(session.error, t("requestFailed"))} retry={() => void session.refetch()} />
        )}
        {userId && profile.isError && (
          <ErrorState message={errorMessage(profile.error, t("requestFailed"))} retry={() => void profile.refetch()} />
        )}
        {userId && profile.isSuccess && !canManage && (
          <Card className="border-border shadow-none">
            <CardContent className="space-y-4 p-6">
              <h2 className="text-lg font-semibold">{t("capabilityTitle")}</h2>
              <p className="text-sm text-muted-foreground">{t("capabilityDescription")}</p>
              <Link href="/account" className={buttonVariants({ variant: "outline" })}>
                {t("account")}
              </Link>
            </CardContent>
          </Card>
        )}
        {userId && canManage && editor && (
          <section aria-label={t(editor === "new" ? "create" : "edit")}>
            {categories.isPending || (editor !== "new" && draft.isFetching) ? (
              <Loading label={t("loading")} />
            ) : categories.isError || (editor !== "new" && draft.isError) ? (
              <ErrorState
                message={errorMessage(categories.error ?? draft.error, t("editorLoadFailed"))}
                retry={() => {
                  if (categories.isError) void categories.refetch();
                  if (editor !== "new" && draft.isError) void draft.refetch();
                }}
              />
            ) : categories.data && (editor === "new" || draft.data) ? (
              <GoodsDraftForm
                key={editor}
                draft={editor === "new" ? null : (draft.data ?? null)}
                categories={categories.data}
                onCancel={() => setEditor(null)}
                onSaved={(saved) => {
                  queryClient.setQueryData(["seller-goods-draft", userId, saved.id], saved);
                  void queryClient.invalidateQueries({ queryKey: ["seller-goods-drafts", userId] });
                  setEditor(null);
                }}
              />
            ) : null}
            {(categories.isError || (editor !== "new" && draft.isError)) && (
              <Button type="button" variant="outline" className="mt-4" onClick={() => setEditor(null)}>
                {t("back")}
              </Button>
            )}
          </section>
        )}
        {userId && canManage && !editor && (
          <section className="space-y-4" aria-label={t("drafts")}>
            <h2 className="text-xl font-semibold">{t("drafts")}</h2>
            {drafts.isPending && <Loading label={t("loading")} />}
            {drafts.isError && (
              <ErrorState
                message={errorMessage(drafts.error, t("requestFailed"))}
                retry={() => void drafts.refetch()}
              />
            )}
            {drafts.isSuccess && drafts.data.pages.every((page) => page.items.length === 0) && (
              <Card className="border-dashed shadow-none">
                <CardContent className="flex flex-col items-start gap-4 p-6">
                  <Package aria-hidden="true" className="size-5 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">{t("empty")}</p>
                  <Button type="button" variant="outline" onClick={() => setEditor("new")}>
                    {t("create")}
                  </Button>
                </CardContent>
              </Card>
            )}
            {drafts.data?.pages
              .flatMap((page) => page.items)
              .map((item) => (
                <Card key={item.id} className="border-border shadow-none">
                  <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline">{t("draft")}</Badge>
                        <Badge variant="secondary">{t(`categories.${item.categoryDetails.category}`)}</Badge>
                        <Badge variant="outline">{t(`offers.${item.offer.type}`)}</Badge>
                      </div>
                      <h3 className="break-words font-semibold">{item.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {item.cityName}, {item.stateName} ·{" "}
                        {formatInrAmount(
                          item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr,
                          locale,
                        )}
                        {item.offer.type === "RENT" && ` ${t(`periods.${item.offer.period}`)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        aria-label={t("editNamed", { title: item.title })}
                        disabled={remove.isPending}
                        onClick={() => setEditor(item.id)}
                      >
                        {t("edit")}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        aria-label={t("deleteNamed", { title: item.title })}
                        disabled={remove.isPending}
                        onClick={() => {
                          if (window.confirm(t("confirmDelete", { title: item.title }))) remove.mutate(item.id);
                        }}
                      >
                        {remove.isPending && remove.variables === item.id ? t("deleting") : t("delete")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            {remove.isError && <ErrorState message={errorMessage(remove.error, t("deleteFailed"))} />}
            {drafts.hasNextPage && (
              <Button
                type="button"
                variant="outline"
                disabled={drafts.isFetchingNextPage}
                onClick={() => void drafts.fetchNextPage()}
              >
                {drafts.isFetchingNextPage ? t("loading") : t("loadMore")}
              </Button>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function Loading({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      <Skeleton className="h-10 w-1/3" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  const t = useTranslations("SellerGoods");
  return (
    <Alert variant="destructive">
      <TriangleAlert aria-hidden="true" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        {retry && (
          <Button type="button" size="sm" variant="outline" onClick={retry}>
            {t("retry")}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
