"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookmarkCheck, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";

import { ApiClientError } from "@repo/api-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { authSessionQueryKey, useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";

import { savedItemsApi } from "../lib/saved-items-api";

export function SavedListingControl({ listingId }: { listingId: string }) {
  const t = useTranslations("Listings");
  const queryClient = useQueryClient();
  const sessionQuery = useAuthSessionQuery();
  const mutation = useMutation({
    mutationFn: () => savedItemsApi.saveListing(listingId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["saved-listings"] });
    },
    onError: (error) => {
      if (error instanceof ApiClientError && error.status === 401) {
        queryClient.setQueryData(authSessionQueryKey, null);
      }
    },
  });

  if (!sessionQuery.data?.user) return null;

  return (
    <div className="grid justify-items-end gap-2">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant={mutation.isSuccess ? "secondary" : "outline"}
              size="icon-lg"
              className="rounded-full border-border bg-background/95 text-primary shadow-sm backdrop-blur-sm hover:border-primary hover:bg-primary hover:text-primary-foreground"
              disabled={mutation.isPending || mutation.isSuccess}
              aria-label={mutation.isSuccess ? t("alreadySaved") : t("save")}
              aria-pressed={mutation.isSuccess}
              onClick={() => mutation.mutate()}
            />
          }
        >
          {mutation.isSuccess ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
        </TooltipTrigger>
        <TooltipContent>{t("save")}</TooltipContent>
      </Tooltip>
      {mutation.isError && (
        <Alert variant="destructive" className="max-w-64">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription className="text-xs">{t("requestFailed")}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
