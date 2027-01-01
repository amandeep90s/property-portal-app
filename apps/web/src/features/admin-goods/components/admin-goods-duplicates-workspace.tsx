"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { AdminGoodsDuplicateDecision, AdminGoodsDuplicateListResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { goodsDisplayDetails } from "@/features/goods-public/lib/goods-display-details";
import { formatInrAmount } from "@/lib/format-inr";

import { adminGoodsDuplicatesApi } from "../lib/admin-goods-duplicates-api";

type Pair = AdminGoodsDuplicateListResponse["items"][number];
type Outcome = AdminGoodsDuplicateDecision["outcome"];

export function AdminGoodsDuplicatesWorkspace() {
  const t = useTranslations("AdminGoodsDuplicates");
  const goodsT = useTranslations("AdminGoods");
  const client = useQueryClient();
  const reasonId = useId();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<{ pair: Pair; outcome: Outcome } | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(false);
  const [success, setSuccess] = useState(false);
  const query = useQuery({
    queryKey: ["admin-goods-duplicates", page],
    queryFn: () => adminGoodsDuplicatesApi.list({ page, pageSize: 20 }),
    gcTime: 0,
    retry: false,
  });
  const resolve = useMutation({
    mutationFn: adminGoodsDuplicatesApi.resolve,
    onSuccess: async () => {
      setSelected(null);
      setSuccess(true);
      await client.invalidateQueries({ queryKey: ["admin-goods-duplicates"] });
    },
  });

  function select(pair: Pair, outcome: Outcome) {
    resolve.reset();
    setReason("");
    setReasonError(false);
    setSuccess(false);
    setSelected({ pair, outcome });
  }

  function submit() {
    if (!selected) return;
    if (!reason.trim()) {
      setReasonError(true);
      return;
    }
    resolve.mutate({
      sourceId: selected.pair.source.id,
      candidateId: selected.pair.candidate.id,
      sourceUpdatedAt: selected.pair.source.updatedAt,
      candidateUpdatedAt: selected.pair.candidate.updatedAt,
      sourceRevision: selected.pair.source.revision,
      candidateRevision: selected.pair.candidate.revision,
      outcome: selected.outcome,
      reason: reason.trim(),
    });
  }

  return (
    <div className="space-y-4">
      {success && (
        <Alert role="status">
          <AlertDescription>{t("saved")}</AlertDescription>
        </Alert>
      )}
      {query.isPending && (
        <div role="status" aria-label={t("loading")}>
          <Skeleton className="h-32 w-full" />
        </div>
      )}
      {query.isError && (
        <Alert variant="destructive" role="alert">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {query.error instanceof ApiClientError && (query.error.status === 401 || query.error.status === 403)
                ? goodsT("permissionRequired")
                : t("loadFailed")}
            </span>
            <Button type="button" variant="outline" onClick={() => void query.refetch()}>
              {goodsT("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {query.data?.items.length === 0 && (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      )}
      {query.data && query.data.items.length > 0 && (
        <ul className="divide-y divide-border/70 border-y border-border/70">
          {query.data.items.map((pair) => (
            <li key={`${pair.source.id}-${pair.candidate.id}`} className="min-w-0 space-y-5 py-6 first:pt-0 last:pb-0">
              <p className="text-sm font-medium text-muted-foreground">
                {pair.sameSeller ? t("sameSeller") : t("differentSellers")}
              </p>
              <div className="grid gap-4 lg:grid-cols-2">
                <GoodsComparisonItem label={t("submittedItem")} item={pair.source} />
                <GoodsComparisonItem label={t("potentialMatch")} item={pair.candidate} />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={resolve.isPending}
                  onClick={() => select(pair, "SAME_ITEM")}
                >
                  {t("sameItem")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={resolve.isPending}
                  onClick={() => select(pair, "DIFFERENT_ITEMS")}
                >
                  {t("differentItems")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {query.data && (
        <nav
          aria-label={t("pagination")}
          className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4"
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1 || query.isFetching}
            onClick={() => setPage((current) => current - 1)}
          >
            {goodsT("previous")}
          </Button>
          <span className="text-sm text-muted-foreground">{goodsT("page", { page })}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!query.data.hasMore || page >= 10000 || query.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            {goodsT("next")}
          </Button>
        </nav>
      )}
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !resolve.isPending) setSelected(null);
        }}
      >
        <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selected && t(selected.outcome === "SAME_ITEM" ? "sameItem" : "differentItems")}</DialogTitle>
            <DialogDescription>{t("decisionDescription")}</DialogDescription>
          </DialogHeader>
          {resolve.isError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription className="space-y-2">
                <p>
                  {resolve.error instanceof ApiClientError && resolve.error.status === 409
                    ? t("stale")
                    : t("saveFailed")}
                </p>
                {resolve.error instanceof ApiClientError && resolve.error.status === 409 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSelected(null);
                      void query.refetch();
                    }}
                  >
                    {t("refresh")}
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor={reasonId}>{t("reason")}</Label>
            <Textarea
              id={reasonId}
              value={reason}
              maxLength={2000}
              rows={3}
              disabled={resolve.isPending}
              aria-invalid={reasonError}
              aria-describedby={reasonError ? `${reasonId}-error` : undefined}
              onChange={(event) => {
                setReason(event.target.value);
                setReasonError(false);
              }}
            />
            {reasonError && (
              <p id={`${reasonId}-error`} role="alert" className="text-sm text-destructive">
                {t("reasonRequired")}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={resolve.isPending} onClick={() => setSelected(null)}>
              {t("cancel")}
            </Button>
            <Button type="button" disabled={resolve.isPending} onClick={submit}>
              {resolve.isPending ? t("saving") : t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function GoodsComparisonItem({ label, item }: { label: string; item: Pair["source"] }) {
  const t = useTranslations("AdminGoodsDuplicates");
  const goodsT = useTranslations("SellerGoods");
  const locale = useLocale();
  const attributes = goodsDisplayDetails(item.categoryDetails, locale);
  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-border/70 bg-card p-4 sm:p-5">
      <h2 className="font-heading text-lg font-medium tracking-tight">{label}</h2>
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">{t(`statuses.${item.status}`)}</Badge>
        <Badge variant="secondary">{goodsT(`categories.${item.categoryDetails.category}`)}</Badge>
        <Badge variant="outline">{goodsT(`offers.${item.offer.type}`)}</Badge>
      </div>
      <p className="wrap-break-word font-medium">{item.title}</p>
      <p className="break-all font-mono text-xs text-muted-foreground">{t("itemId", { id: item.id })}</p>
      <p className="wrap-break-word text-sm text-muted-foreground">
        {item.cityName}, {item.stateName}
      </p>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <Detail label={goodsT("fields.condition")} value={item.condition} />
        <Detail
          label={goodsT(item.offer.type === "SALE" ? "fields.askingPrice" : "fields.rentalPrice")}
          value={`${formatInrAmount(item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr, locale)}${item.offer.type === "RENT" ? ` ${goodsT(`periods.${item.offer.period}`)}` : ""}`}
        />
        {item.offer.type === "RENT" && item.offer.depositInr !== undefined && (
          <Detail label={goodsT("fields.deposit")} value={formatInrAmount(item.offer.depositInr, locale)} />
        )}
        {attributes.map(({ name, value }) => (
          <Detail key={name} label={goodsT(`fields.${name}`)} value={value} />
        ))}
      </dl>
      <div className="space-y-1 text-sm">
        <p className="text-muted-foreground">{goodsT("fields.description")}</p>
        <p className="whitespace-pre-wrap wrap-break-word">{item.description}</p>
      </div>
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="wrap-break-word">{value}</dd>
    </div>
  );
}
