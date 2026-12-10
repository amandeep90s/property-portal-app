"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { adminServicesApi } from "../lib/admin-services-api";

export function AdminServicesWorkspace() {
  const t = useTranslations("AdminServices");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const page = 1;
  const [success, setSuccess] = useState("");
  const query = useQuery({
    queryKey: ["admin-services", page],
    queryFn: () => adminServicesApi.getQueue({ page, pageSize: 20 }),
    gcTime: 0,
    retry: false,
  });

  const decide = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: "PUBLISHED" | "REJECTED"; reason?: string }) =>
      adminServicesApi.decide(id, status === "PUBLISHED" ? { status } : { status, reason: reason ?? "" }),
    onSuccess: async () => {
      setSuccess(t("decisionSuccess"));
      await queryClient.invalidateQueries({ queryKey: ["admin-services"] });
    },
  });

  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>{t("queueTitle")}</CardTitle>
        <CardDescription>{t("queueDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {success && (
          <Alert role="status">
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}
        {query.isPending && <p role="status">{t("loading")}</p>}
        {query.isError && (
          <div className="space-y-3" role="alert">
            <p>{t("loadFailed")}</p>
            <Button variant="outline" onClick={() => void query.refetch()}>
              {t("retry")}
            </Button>
          </div>
        )}
        {query.data?.items.length === 0 && <p className="text-sm text-muted-foreground">{t("empty")}</p>}
        <ul className="divide-y divide-border rounded-lg border border-border">
          {(query.data?.items ?? []).map((service) => (
            <li key={service.id} className="space-y-4 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <h3 className="font-medium wrap-anywhere">{service.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {service.category.name} · {service.provider.businessName || service.provider.fullName}
                  </p>
                </div>
                <Badge variant="outline">{t(`statuses.${service.status}`)}</Badge>
              </div>
              <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{service.description}</p>
              <p className="text-xs text-muted-foreground">{new Date(service.updatedAt).toLocaleString(locale)}</p>
              <ServiceDecision
                pending={decide.isPending}
                error={decide.isError}
                onPublish={() => decide.mutate({ id: service.id, status: "PUBLISHED" })}
                onReject={(reason) => decide.mutate({ id: service.id, status: "REJECTED", reason })}
                translations={t}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ServiceDecision({
  pending,
  error,
  onPublish,
  onReject,
  translations,
}: {
  pending: boolean;
  error: boolean;
  onPublish: () => void;
  onReject: (reason: string) => void;
  translations: (key: string) => string;
}) {
  const t = translations;
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(false);

  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
      {error && (
        <Alert variant="destructive" className="sm:col-span-2">
          <AlertDescription>{t("decisionFailed")}</AlertDescription>
        </Alert>
      )}
      <label className="grid gap-2 text-sm font-medium">
        {t("rejectReason")}
        <Textarea
          value={reason}
          maxLength={2000}
          rows={3}
          aria-invalid={reasonError}
          onChange={(event) => {
            setReason(event.target.value);
            setReasonError(false);
          }}
        />
      </label>
      <div className="flex flex-wrap items-end gap-2">
        <Button disabled={pending} onClick={onPublish}>
          {t("publish")}
        </Button>
        <Button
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
  );
}
