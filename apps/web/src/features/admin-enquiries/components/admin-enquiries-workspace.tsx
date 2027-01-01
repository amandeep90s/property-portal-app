"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { unwrapApiAction } from "@/lib/api-action-result";

import { getAdminEnquiriesAction } from "../lib/admin-enquiries-actions";

export function AdminEnquiriesWorkspace() {
  const t = useTranslations("AdminEnquiries");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["admin-enquiries", page],
    queryFn: async () => unwrapApiAction(await getAdminEnquiriesAction({ page, pageSize: 20 })),
    retry: false,
  });

  if (query.isPending) {
    return (
      <div role="status" aria-label={t("loading")} className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <Alert variant="destructive" role="alert">
        <AlertDescription className="flex flex-wrap items-center gap-3">
          <span>{t("requestFailed")}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
            {t("retry")}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {query.data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <ul className="divide-y divide-border/70 border-y border-border/70">
          {query.data.items.map((item) => (
            <li key={item.id} className="space-y-4 py-5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="min-w-0 font-heading text-xl font-medium tracking-tight">{item.listing.title}</h2>
                <Badge variant="outline">{t(`statuses.${item.status}`)}</Badge>
              </div>
              <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">{t("customer")}</dt>
                  <dd className="mt-1 break-words font-medium">{item.customerName}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("customerAccount")}</dt>
                  <dd className="mt-1 break-all font-mono text-xs">{item.customerUserId ?? t("guest")}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("seller")}</dt>
                  <dd className="mt-1 break-words font-medium">
                    {item.seller.name || item.seller.username || item.seller.id}
                    {item.seller.username && item.seller.name ? ` (@${item.seller.username})` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("sellerAccount")}</dt>
                  <dd className="mt-1 break-all font-mono text-xs">{item.seller.id}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("sellerCapabilities")}</dt>
                  <dd className="mt-1">
                    {item.seller.capabilities.length
                      ? item.seller.capabilities.map((role) => t(`capabilities.${role}`)).join(", ")
                      : t("sellerCapabilityUnavailable")}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("createdAt")}</dt>
                  <dd className="mt-1">
                    {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
                      new Date(item.createdAt),
                    )}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
      <nav
        className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4"
        aria-label={t("pagination")}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page === 1}
          onClick={() => setPage((value) => value - 1)}
        >
          {t("previous")}
        </Button>
        <span className="text-sm text-muted-foreground">{t("page", { page })}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!query.data.hasMore}
          onClick={() => setPage((value) => value + 1)}
        >
          {t("next")}
        </Button>
      </nav>
    </div>
  );
}
