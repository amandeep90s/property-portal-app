"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { AdminGoodsDecision, AdminGoodsQueueResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { formatInrAmount } from "@/lib/format-inr";

import { adminGoodsApi } from "../lib/admin-goods-api";

type GoodsItem = AdminGoodsQueueResponse["items"][number];

export function AdminGoodsWorkspace() {
  const t = useTranslations("AdminGoods");
  const goodsT = useTranslations("SellerGoods");
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<GoodsItem | null>(null);
  const [success, setSuccess] = useState(false);
  const query = useQuery({
    queryKey: ["admin-goods", page],
    queryFn: () => adminGoodsApi.getQueue({ page, pageSize: 20 }),
    gcTime: 0,
    retry: false,
  });
  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: AdminGoodsDecision }) => adminGoodsApi.decide(id, decision),
    onSuccess: async () => {
      setSelected(null);
      setSuccess(true);
      await client.invalidateQueries({ queryKey: ["admin-goods"] });
    },
  });

  return (
    <Card className="min-w-0 rounded-xl border-border/70 bg-card shadow-none">
      <CardHeader className="border-b border-border/70 bg-muted/20">
        <CardTitle className="font-heading text-xl font-medium tracking-tight">{t("queueTitle")}</CardTitle>
        <CardDescription>{t("queueDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 p-4 sm:p-6">
        {success && (
          <Alert role="status">
            <AlertDescription>{t("decisionSuccess")}</AlertDescription>
          </Alert>
        )}
        {query.isPending && (
          <div role="status" aria-label={t("loading")} className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        )}
        {query.isError && (
          <Alert variant="destructive" role="alert">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>
                {query.error instanceof ApiClientError && (query.error.status === 401 || query.error.status === 403)
                  ? t("permissionRequired")
                  : t("loadFailed")}
              </span>
              <Button type="button" variant="outline" onClick={() => void query.refetch()}>
                {t("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {query.data?.items.length === 0 && (
          <p className="rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground">
            {t("empty")}
          </p>
        )}
        {query.data && query.data.items.length > 0 && (
          <div className="overflow-hidden rounded-lg border border-border/70">
            <Table aria-label={t("queueTitle")} className="[&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-5">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("item")}</TableHead>
                  <TableHead>{t("seller")}</TableHead>
                  <TableHead>{t("location")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead>{t("review")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="max-w-72 whitespace-normal">
                      {item.coverImage && (
                        <span className="relative mb-2 block h-16 w-24 overflow-hidden rounded-md bg-muted">
                          <Image src={item.coverImage.url} alt="" fill unoptimized className="object-cover" />
                        </span>
                      )}
                      <p className="wrap-break-word font-medium">{item.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {goodsT(`categories.${item.categoryDetails.category}`)}
                      </p>
                      <p className="break-all font-mono text-xs text-muted-foreground">
                        {t("itemId", { id: item.id })}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-normal">{item.seller.fullName}</TableCell>
                    <TableCell className="whitespace-normal">
                      {item.cityName}, {item.stateName}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{t(`statuses.${item.status}`)}</Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          decide.reset();
                          setSuccess(false);
                          setSelected(item);
                        }}
                      >
                        {t("review")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        {query.data && (
          <nav aria-label={t("pagination")} className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || query.isFetching}
              onClick={() => setPage((current) => current - 1)}
            >
              {t("previous")}
            </Button>
            <span className="text-sm text-muted-foreground">{t("page", { page })}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!query.data.hasMore || page >= 10000 || query.isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              {t("next")}
            </Button>
          </nav>
        )}
        <Dialog
          open={selected !== null}
          onOpenChange={(open) => {
            if (!open && !decide.isPending) setSelected(null);
          }}
        >
          {selected && (
            <GoodsReviewDialog
              item={selected}
              pending={decide.isPending}
              error={decide.error}
              onPublish={() => decide.mutate({ id: selected.id, decision: { status: "PUBLISHED" } })}
              onReject={(reason) => decide.mutate({ id: selected.id, decision: { status: "REJECTED", reason } })}
            />
          )}
        </Dialog>
      </CardContent>
    </Card>
  );
}

function GoodsReviewDialog({
  item,
  pending,
  error,
  onPublish,
  onReject,
}: {
  item: GoodsItem;
  pending: boolean;
  error: unknown;
  onPublish: () => void;
  onReject: (reason: string) => void;
}) {
  const t = useTranslations("AdminGoods");
  const goodsT = useTranslations("SellerGoods");
  const locale = useLocale();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(false);
  const reasonId = useId();
  const offer = item.offer;

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-3xl overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>{item.title}</DialogTitle>
        <DialogDescription>{t("reviewDescription")}</DialogDescription>
      </DialogHeader>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <Detail label={goodsT("fields.category")} value={goodsT(`categories.${item.categoryDetails.category}`)} />
        <Detail label={t("seller")} value={`${item.seller.fullName} (@${item.seller.username})`} />
        <Detail label={t("location")} value={`${item.cityName}, ${item.stateName}, ${item.countryName}`} />
        <Detail label={goodsT("fields.condition")} value={item.condition} />
        <Detail label={goodsT("fields.offerType")} value={goodsT(`offers.${offer.type}`)} />
        <Detail
          label={goodsT(offer.type === "SALE" ? "fields.askingPrice" : "fields.rentalPrice")}
          value={`${formatInrAmount(offer.type === "SALE" ? offer.askingPriceInr : offer.priceInr, locale)}${offer.type === "RENT" ? ` ${goodsT(`periods.${offer.period}`)}` : ""}`}
        />
        {offer.type === "RENT" && offer.depositInr !== undefined && (
          <Detail label={goodsT("fields.deposit")} value={formatInrAmount(offer.depositInr, locale)} />
        )}
        {item.availability && <Detail label={goodsT("fields.availability")} value={item.availability} />}
        {Object.entries(item.categoryDetails.attributes).map(
          ([key, value]) =>
            value !== undefined && <Detail key={key} label={goodsT(`fields.${key}`)} value={String(value)} />,
        )}
        <div className="space-y-1 sm:col-span-2">
          <dt className="text-xs font-medium text-muted-foreground">{goodsT("fields.description")}</dt>
          <dd className="whitespace-pre-wrap wrap-break-word">{item.description}</dd>
        </div>
      </dl>
      <p className="text-sm text-muted-foreground">{t("photosUnavailable")}</p>
      <div className="grid gap-3 border-t border-border pt-4">
        {Boolean(error) && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>
              {error instanceof ApiClientError && error.status === 409 ? t("sellerIneligible") : t("decisionFailed")}
            </AlertDescription>
          </Alert>
        )}
        <div className="grid gap-2">
          <Label htmlFor={reasonId}>{t("rejectReason")}</Label>
          <Textarea
            id={reasonId}
            value={reason}
            maxLength={2000}
            rows={3}
            disabled={pending}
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
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={pending} onClick={onPublish}>
            {t("publish")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => {
              if (!reason.trim()) {
                setReasonError(true);
                return;
              }
              onReject(reason.trim());
            }}
          >
            {t("reject")}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="wrap-break-word">{value}</dd>
    </div>
  );
}
