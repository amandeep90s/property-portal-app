"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Boxes,
  Clock3,
  LockKeyhole,
  MapPin,
  MessageSquareText,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  Send,
  Tag,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { ApiClientError } from "@repo/api-client";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SellerListToolbar } from "@/features/seller-workspace/components/seller-list-toolbar";
import { SellerSectionNav } from "@/features/seller-workspace/components/seller-section-nav";
import { formatInrAmount } from "@/lib/format-inr";

import { GoodsDraftForm } from "./components/goods-draft-form";
import { GoodsDraftPhotos } from "./components/goods-draft-photos";
import { goodsApi } from "./lib/goods-api";
import { useSellerGoodsAccess } from "./lib/use-seller-goods-access";

export function SellerGoodsPage() {
  const t = useTranslations("SellerGoods");
  const workspaceT = useTranslations("SellerWorkspace");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("UPDATED_DESC");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { session, userId, profile, canManage } = useSellerGoodsAccess();
  const drafts = useInfiniteQuery({
    queryKey: ["seller-goods-drafts", userId, search, sort],
    queryFn: ({ pageParam }) => goodsApi.list(pageParam, search, sort),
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
    <WorkspacePage>
      <WorkspacePageHeader title={t("title")} description={t("description")}>
        <Link href="/seller/goods/new" className={buttonVariants({ size: "sm" })}>
          <Plus aria-hidden="true" />
          {t("create")}
        </Link>
      </WorkspacePageHeader>

      {canManage && (
        <SellerSectionNav
          label={workspaceT("navigationLabel")}
          activeKey="goodsDrafts"
          items={[
            { key: "goodsDrafts", href: "/seller/goods", label: workspaceT("goodsDrafts"), icon: Package },
            {
              key: "goodsReview",
              href: "/seller/goods/reviews",
              label: workspaceT("goodsReview"),
              icon: Clock3,
            },
            {
              key: "goodsManage",
              href: "/seller/goods/listings",
              label: workspaceT("goodsManage"),
              icon: Boxes,
            },
            {
              key: "goodsEnquiries",
              href: "/seller/goods-enquiries",
              label: workspaceT("goodsEnquiries"),
              icon: MessageSquareText,
            },
          ]}
        />
      )}

      <Alert className="rounded-xl border-border/80 bg-card">
        <LockKeyhole className="size-4 text-muted-foreground" aria-hidden="true" />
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
        <Card className="rounded-xl border-border/80 bg-card shadow-none">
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
          <SellerListToolbar
            query={search}
            onQueryChange={setSearch}
            sort={sort}
            onSortChange={setSort}
            total={drafts.data?.pages[0]?.total ?? 0}
            sortOptions={[
              { value: "UPDATED_DESC", label: t("sort.updatedNewest") },
              { value: "UPDATED_ASC", label: t("sort.updatedOldest") },
              { value: "TITLE_ASC", label: t("sort.titleAscending") },
              { value: "TITLE_DESC", label: t("sort.titleDescending") },
            ]}
          />
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Package className="size-4" aria-hidden="true" />
            </span>
            <h2 className="font-heading text-2xl font-medium tracking-tight">{t("drafts")}</h2>
          </div>
          {drafts.isPending && <Loading label={t("loading")} />}
          {drafts.isError && (
            <ErrorState message={errorMessage(drafts.error, t("requestFailed"))} retry={() => void drafts.refetch()} />
          )}
          {drafts.isSuccess && drafts.data.pages.every((page) => page.items.length === 0) && (
            <Card className="overflow-hidden rounded-xl border-dashed border-border/80 bg-card shadow-none">
              <CardContent className="flex min-h-56 flex-col items-center justify-center gap-4 px-6 py-9 text-center sm:px-10">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-primary">
                  <PackagePlus className="size-6" aria-hidden="true" />
                </span>
                <div className="max-w-lg space-y-2">
                  <h3 className="font-heading text-xl font-medium tracking-tight">{t("emptyTitle")}</h3>
                  <p className="text-sm leading-6 text-muted-foreground">{t("empty")}</p>
                </div>
                <Link href="/seller/goods/new" className={buttonVariants({ className: "mt-1" })}>
                  <Plus aria-hidden="true" />
                  {t("create")}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          )}
          {drafts.data?.pages && (
            <div className="grid gap-3 lg:grid-cols-2">
              {drafts.data.pages
                .flatMap((page) => page.items)
                .map((item) => (
                  <Card key={item.id} className="h-full rounded-xl border-border/80 bg-card shadow-none">
                    <CardContent className="flex h-full flex-col gap-4 p-5 sm:p-6">
                      <div className="flex min-w-0 items-start gap-3">
                        {item.coverImage ? (
                          <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                            <Image src={item.coverImage.url} alt="" fill unoptimized className="object-cover" />
                          </span>
                        ) : (
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                            <Package className="size-5" aria-hidden="true" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline">{t("draft")}</Badge>
                            <Badge variant="secondary">{t(`categories.${item.categoryDetails.category}`)}</Badge>
                            <Badge variant="outline">{t(`offers.${item.offer.type}`)}</Badge>
                          </div>
                          <h3 className="line-clamp-2 wrap-break-word font-semibold leading-6">{item.title}</h3>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/70 pt-3 text-sm">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                          {item.cityName}, {item.stateName}
                        </span>
                        <span className="flex items-center gap-1.5 font-medium">
                          <Tag className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                          {formatInrAmount(
                            item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr,
                            locale,
                          )}
                          {item.offer.type === "RENT" && ` ${t(`periods.${item.offer.period}`)}`}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 border-t border-border/70 pt-3">
                        <Link
                          href={`/seller/goods/${encodeURIComponent(item.id)}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                          aria-label={t("editNamed", { title: item.title })}
                        >
                          <Pencil aria-hidden="true" />
                          {t("edit")}
                        </Link>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          aria-label={t("deleteNamed", { title: item.title })}
                          disabled={remove.isPending}
                          onClick={() => {
                            remove.reset();
                            setDeleteTarget({ id: item.id, title: item.title });
                          }}
                        >
                          <Trash2 aria-hidden="true" />
                          {remove.isPending && remove.variables === item.id ? t("deleting") : t("delete")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={submit.isPending || remove.isPending}
                          onClick={() => submit.mutate(item.id)}
                        >
                          <Send aria-hidden="true" />
                          {submit.isPending && submit.variables === item.id ? t("submitting") : t("submitForReview")}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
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
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={drafts.isFetchingNextPage}
                onClick={() => void drafts.fetchNextPage()}
              >
                {drafts.isFetchingNextPage ? t("loading") : t("loadMore")}
              </Button>
            </div>
          )}
        </section>
      )}
    </WorkspacePage>
  );
}

export function SellerGoodsEditorPage({ draftId }: { draftId: string | null }) {
  const t = useTranslations("SellerGoods");
  const workspaceT = useTranslations("SellerWorkspace");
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
    <WorkspacePage>
      <WorkspacePageHeader title={t(draftId ? "edit" : "create")} description={t("description")} />
      {canManage && (
        <SellerSectionNav
          label={workspaceT("navigationLabel")}
          activeKey="goodsDrafts"
          items={[
            { key: "goodsDrafts", href: "/seller/goods", label: workspaceT("goodsDrafts"), icon: Package },
            {
              key: "goodsReview",
              href: "/seller/goods/reviews",
              label: workspaceT("goodsReview"),
              icon: Clock3,
            },
            {
              key: "goodsManage",
              href: "/seller/goods/listings",
              label: workspaceT("goodsManage"),
              icon: Boxes,
            },
            {
              key: "goodsEnquiries",
              href: "/seller/goods-enquiries",
              label: workspaceT("goodsEnquiries"),
              icon: MessageSquareText,
            },
          ]}
        />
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
              router.push(`/seller/goods/${encodeURIComponent(saved.id)}`);
            }}
          />
          {draftId && draft.data && <GoodsDraftPhotos draftId={draft.data.id} title={draft.data.title} />}
        </section>
      )}
    </WorkspacePage>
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
