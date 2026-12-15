"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { ArrowLeft, Package, Plus, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatInrAmount } from "@/lib/format-inr";
import { GoodsDraftForm } from "./components/goods-draft-form";
import { goodsApi } from "./lib/goods-api";
import { useSellerGoodsAccess } from "./lib/use-seller-goods-access";

export function SellerGoodsPage() {
  const t = useTranslations("SellerGoods");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { session, userId, profile, canManage } = useSellerGoodsAccess();
  const drafts = useInfiniteQuery({
    queryKey: ["seller-goods-drafts", userId],
    queryFn: ({ pageParam }) => goodsApi.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: Boolean(userId && canManage),
    retry: false,
  });
  const remove = useMutation({
    mutationFn: goodsApi.remove,
    onSuccess: async () => {
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ["seller-goods-drafts", userId] });
    },
  });
  const submit = useMutation({
    mutationFn: goodsApi.submit,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["seller-goods-drafts", userId] }),
        queryClient.invalidateQueries({ queryKey: ["seller-goods-reviews", userId] }),
      ]);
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
          {userId && canManage && (
            <Link href="/seller/goods/new" className={buttonVariants({ className: "w-fit" })}>
              <Plus aria-hidden="true" />
              {t("create")}
            </Link>
          )}
        </header>

        <Alert>
          <AlertDescription>{t("privateNotice")}</AlertDescription>
        </Alert>
        {submit.isError && (
          <Alert variant="destructive">
            <AlertDescription>
              {submit.error instanceof ApiClientError && submit.error.status === 401
                ? t("signInRequired")
                : submit.error instanceof ApiClientError && submit.error.status === 403
                  ? t("permissionFailed")
                  : submit.error instanceof ApiClientError && submit.error.status === 429
                    ? t("rateLimited")
                    : t("submitFailed")}
            </AlertDescription>
          </Alert>
        )}
        {submit.isSuccess && (
          <Alert>
            <AlertDescription>{t("submitted")}</AlertDescription>
          </Alert>
        )}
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
        {userId && canManage && (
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
                  <Link href="/seller/goods/new" className={buttonVariants({ variant: "outline" })}>
                    {t("create")}
                  </Link>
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
                      <Link
                        href={`/seller/goods/${encodeURIComponent(item.id)}`}
                        className={buttonVariants({ variant: "outline" })}
                        aria-label={t("editNamed", { title: item.title })}
                      >
                        {t("edit")}
                      </Link>
                      <Button
                        type="button"
                        variant="destructive"
                        aria-label={t("deleteNamed", { title: item.title })}
                        disabled={remove.isPending}
                        onClick={() => {
                          remove.reset();
                          setDeleteTarget({ id: item.id, title: item.title });
                        }}
                      >
                        {remove.isPending && remove.variables === item.id ? t("deleting") : t("delete")}
                      </Button>
                      <Button
                        type="button"
                        disabled={submit.isPending || remove.isPending}
                        onClick={() => submit.mutate(item.id)}
                      >
                        {submit.isPending && submit.variables === item.id ? t("submitting") : t("submitForReview")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            <DeleteConfirmationDialog
              open={deleteTarget !== null}
              onOpenChange={(open) => {
                if (!open) setDeleteTarget(null);
              }}
              onConfirm={() => {
                if (deleteTarget) remove.mutate(deleteTarget.id);
              }}
              description={t("confirmDelete", { title: deleteTarget?.title ?? "" })}
              pending={remove.isPending}
              error={remove.isError ? errorMessage(remove.error, t("deleteFailed")) : undefined}
            />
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

export function SellerGoodsEditorPage({ draftId }: { draftId: string | null }) {
  const t = useTranslations("SellerGoods");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session, userId, profile, canManage } = useSellerGoodsAccess();
  const categories = useQuery({
    queryKey: ["goods-categories"],
    queryFn: goodsApi.categories,
    enabled: Boolean(userId && canManage),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const draft = useQuery({
    queryKey: ["seller-goods-draft", userId, draftId],
    queryFn: () => {
      if (!draftId) throw new Error("A goods draft ID is required.");
      return goodsApi.get(draftId);
    },
    enabled: Boolean(userId && canManage && draftId),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  function errorMessage(error: unknown, fallback: string) {
    if (error instanceof ApiClientError) {
      if (error.status === 401) return t("signInRequired");
      if (error.status === 403) return t("permissionFailed");
      if (error.status === 429) return t("rateLimited");
    }
    return fallback;
  }

  const editorError = categories.error ?? draft.error;
  const editorHasError = categories.isError || Boolean(draftId && draft.isError);
  const retryEditor = () => {
    if (categories.isError) void categories.refetch();
    if (draftId && draft.isError) void draft.refetch();
  };

  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Link href="/seller/goods" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("back")}
        </Link>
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
              <h1 className="text-lg font-semibold">{t("capabilityTitle")}</h1>
              <p className="text-sm text-muted-foreground">{t("capabilityDescription")}</p>
              <Link href="/account" className={buttonVariants({ variant: "outline" })}>
                {t("account")}
              </Link>
            </CardContent>
          </Card>
        )}
        {userId && canManage && (categories.isPending || (draftId && draft.isPending)) && (
          <Loading label={t("loading")} />
        )}
        {userId && canManage && editorHasError && (
          <ErrorState message={errorMessage(editorError, t("editorLoadFailed"))} retry={retryEditor} />
        )}
        {userId && canManage && categories.data && (!draftId || draft.data) && (
          <section aria-label={t(draftId ? "edit" : "create")} className="space-y-4">
            <GoodsDraftForm
              key={draftId ?? "new"}
              draft={draftId ? (draft.data ?? null) : null}
              categories={categories.data}
              onCancel={() => router.push("/seller/goods")}
              onSaved={(saved) => {
                queryClient.setQueryData(["seller-goods-draft", userId, saved.id], saved);
                void queryClient.invalidateQueries({ queryKey: ["seller-goods-drafts", userId] });
                router.push("/seller/goods");
              }}
            />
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
