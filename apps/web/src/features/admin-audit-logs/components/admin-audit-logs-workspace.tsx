"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { type SubmitEvent, useState } from "react";

import { adminAuditLogQuerySchema } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { unwrapApiAction } from "@/lib/api-action-result";

import { getAdminAuditLogsAction } from "../lib/admin-audit-logs-actions";

const PAGE_SIZE = 25;

type FilterState = {
  action: string;
  entityType: string;
  actorUserId: string;
  entityId: string;
};

const emptyFilters: FilterState = {
  action: "",
  entityType: "",
  actorUserId: "",
  entityId: "",
};

export function AdminAuditLogsWorkspace() {
  const t = useTranslations("AdminAuditLogs");
  const locale = useLocale();
  const [draft, setDraft] = useState<FilterState>(emptyFilters);
  const [filters, setFilters] = useState<FilterState>(emptyFilters);
  const [page, setPage] = useState(1);
  const [validationError, setValidationError] = useState(false);

  const queryInput = {
    page,
    pageSize: PAGE_SIZE,
    ...(filters.action.trim() ? { action: filters.action.trim() } : {}),
    ...(filters.entityType.trim() ? { entityType: filters.entityType.trim() } : {}),
    ...(filters.actorUserId.trim() ? { actorUserId: filters.actorUserId.trim() } : {}),
    ...(filters.entityId.trim() ? { entityId: filters.entityId.trim() } : {}),
  };

  const query = useQuery({
    queryKey: ["admin-audit-logs", queryInput],
    queryFn: async () => unwrapApiAction(await getAdminAuditLogsAction(queryInput)),
  });

  function applyFilters(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = adminAuditLogQuerySchema.safeParse({
      page: 1,
      pageSize: PAGE_SIZE,
      ...(draft.action.trim() ? { action: draft.action.trim() } : {}),
      ...(draft.entityType.trim() ? { entityType: draft.entityType.trim() } : {}),
      ...(draft.actorUserId.trim() ? { actorUserId: draft.actorUserId.trim() } : {}),
      ...(draft.entityId.trim() ? { entityId: draft.entityId.trim() } : {}),
    });
    if (!candidate.success) {
      setValidationError(true);
      return;
    }
    setValidationError(false);
    setFilters({ ...draft });
    setPage(1);
  }

  function clearFilters() {
    setValidationError(false);
    setDraft(emptyFilters);
    setFilters(emptyFilters);
    setPage(1);
  }

  const formatter = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="space-y-6">
      <form
        onSubmit={applyFilters}
        className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="grid gap-1.5">
          <Label htmlFor="audit-action">{t("actionLabel")}</Label>
          <Input
            id="audit-action"
            value={draft.action}
            onChange={(event) => setDraft((current) => ({ ...current, action: event.target.value }))}
            placeholder={t("actionPlaceholder")}
            maxLength={120}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="audit-entity-type">{t("entityTypeLabel")}</Label>
          <Input
            id="audit-entity-type"
            value={draft.entityType}
            onChange={(event) => setDraft((current) => ({ ...current, entityType: event.target.value }))}
            placeholder={t("entityTypePlaceholder")}
            maxLength={120}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="audit-actor-id">{t("actorIdLabel")}</Label>
          <Input
            id="audit-actor-id"
            value={draft.actorUserId}
            onChange={(event) => setDraft((current) => ({ ...current, actorUserId: event.target.value }))}
            placeholder={t("uuidPlaceholder")}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="audit-entity-id">{t("entityIdLabel")}</Label>
          <Input
            id="audit-entity-id"
            value={draft.entityId}
            onChange={(event) => setDraft((current) => ({ ...current, entityId: event.target.value }))}
            placeholder={t("uuidPlaceholder")}
          />
        </div>
        {validationError && (
          <Alert variant="destructive" className="sm:col-span-2 lg:col-span-4">
            <AlertDescription>{t("invalidFilters")}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
          <Button type="submit">{t("apply")}</Button>
          <Button type="button" variant="outline" onClick={clearFilters}>
            {t("clear")}
          </Button>
        </div>
      </form>

      {query.isPending && (
        <div className="space-y-3" role="status" aria-label={t("loading")}>
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {query.isError && (
        <Alert variant="destructive" role="alert">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            {t("loadError")}
            <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {query.isSuccess &&
        (query.data.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {t("empty")}
          </p>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("columns.time")}</TableHead>
                    <TableHead>{t("columns.action")}</TableHead>
                    <TableHead>{t("columns.entity")}</TableHead>
                    <TableHead>{t("columns.actor")}</TableHead>
                    <TableHead>{t("columns.metadata")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.data.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatter.format(new Date(item.createdAt))}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">
                          {item.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium">{item.entityType}</div>
                        {item.entityId && <div className="font-mono text-muted-foreground">{item.entityId}</div>}
                      </TableCell>
                      <TableCell className="text-xs">
                        {item.actor ? (
                          <div>
                            <div className="font-medium">
                              {item.actor.fullName ?? item.actor.email ?? item.actor.id}
                            </div>
                            {item.actor.email && item.actor.fullName && (
                              <div className="text-muted-foreground">{item.actor.email}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">{t("systemActor")}</span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-xs text-xs">
                        {Object.keys(item.metadata).length > 0 ? (
                          <details>
                            <summary className="cursor-pointer font-medium text-primary">{t("viewMetadata")}</summary>
                            <pre className="mt-2 max-h-40 overflow-auto rounded-md bg-muted p-2 font-mono text-[11px]">
                              {JSON.stringify(item.metadata, null, 2)}
                            </pre>
                          </details>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-between gap-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1 || query.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                {t("previous")}
              </Button>
              <span className="text-sm text-muted-foreground">{t("page", { page })}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!query.data.hasMore || query.isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                {t("next")}
              </Button>
            </div>
          </div>
        ))}
    </div>
  );
}
