"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

  if (query.isPending) return <p role="status">{t("loading")}</p>;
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
    <div className="space-y-4">
      {query.data.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {query.data.items.map((item) => (
            <Card key={item.id} className="border-border shadow-none">
              <CardContent className="space-y-3 p-5">
                <h2 className="font-semibold">{item.listing.title}</h2>
                <dl className="grid gap-2 text-sm">
                  <div>
                    <dt className="text-muted-foreground">{t("customer")}</dt>
                    <dd className="break-words">{item.customerName}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t("customerAccount")}</dt>
                    <dd className="break-all font-mono">{item.customerUserId ?? t("guest")}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t("seller")}</dt>
                    <dd className="break-words">
                      {item.seller.name || item.seller.username || item.seller.id}
                      {item.seller.username && item.seller.name ? ` (@${item.seller.username})` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t("sellerAccount")}</dt>
                    <dd className="break-all font-mono">{item.seller.id}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t("sellerCapabilities")}</dt>
                    <dd>
                      {item.seller.capabilities.length
                        ? item.seller.capabilities.map((role) => t(`capabilities.${role}`)).join(", ")
                        : t("sellerCapabilityUnavailable")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t("status")}</dt>
                    <dd>{t(`statuses.${item.status}`)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t("createdAt")}</dt>
                    <dd>
                      {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
                        new Date(item.createdAt),
                      )}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <nav className="flex flex-wrap items-center gap-3" aria-label={t("pagination")}>
        <Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>
          {t("previous")}
        </Button>
        <span className="text-sm">{t("page", { page })}</span>
        <Button
          type="button"
          variant="outline"
          disabled={!query.data.hasMore}
          onClick={() => setPage((value) => value + 1)}
        >
          {t("next")}
        </Button>
      </nav>
    </div>
  );
}
