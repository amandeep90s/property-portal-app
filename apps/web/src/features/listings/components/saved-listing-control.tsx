"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookmarkCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { ApiClientError } from "@repo/api-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

import { savedItemsApi } from "../lib/saved-items-api";

export function SavedListingControl({ listingId }: { listingId: string }) {
  const t = useTranslations("Listings");
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => savedItemsApi.saveListing(listingId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["saved-listings"] });
    },
  });
  const unauthenticated = mutation.error instanceof ApiClientError && mutation.error.status === 401;

  return (
    <div className="grid justify-items-start gap-2 sm:justify-items-end">
      <Button
        type="button"
        variant={mutation.isSuccess ? "secondary" : "outline"}
        size="sm"
        disabled={mutation.isPending || mutation.isSuccess}
        aria-pressed={mutation.isSuccess}
        onClick={() => mutation.mutate()}
      >
        {mutation.isSuccess ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
        {mutation.isPending ? t("saving") : mutation.isSuccess ? t("alreadySaved") : t("save")}
      </Button>
      {mutation.isError && (
        <Alert variant="destructive" className="max-w-64">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription className="text-xs">
            {unauthenticated ? (
              <>
                {t("signInRequired")}{" "}
                <Link href="/login" className="font-medium underline underline-offset-4">
                  {t("signIn")}
                </Link>
              </>
            ) : (
              t("requestFailed")
            )}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
