"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImageOff, Star, Trash2, TriangleAlert } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { type ChangeEvent, useState } from "react";

import type { ListingImageListResponse } from "@repo/contracts";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { sellerListingsApi } from "../lib/seller-listings-api";

type DraftPhoto = ListingImageListResponse["items"][number];

export function SellerDraftPhotos({ draftId, title }: { draftId: string; title: string }) {
  const t = useTranslations("SellerListings");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const queryClient = useQueryClient();
  const queryKey = ["seller-listing-images", draftId];
  const imagesQuery = useQuery({
    queryKey,
    queryFn: () => sellerListingsApi.getImages(draftId),
    // Signed URLs expire after 60s: refetch on focus only once they are 50s old.
    staleTime: 50_000,
    gcTime: 0,
    refetchInterval: 50_000,
    refetchOnWindowFocus: true,
    retry: false,
  });
  const refreshImages = async () => {
    await queryClient.invalidateQueries({ queryKey });
  };
  const uploadMutation = useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.set("file", file);
      return sellerListingsApi.uploadImage(draftId, formData);
    },
    onSuccess: refreshImages,
  });
  const deleteMutation = useMutation({
    mutationFn: (imageId: string) => sellerListingsApi.deleteImage(draftId, imageId),
    onSuccess: async () => {
      setDeleteTarget(null);
      await refreshImages();
    },
  });
  const coverMutation = useMutation({
    mutationFn: (imageId: string) => sellerListingsApi.setCover(draftId, imageId),
    onSuccess: refreshImages,
  });
  const images = [...(imagesQuery.data?.items ?? [])].sort(
    (left, right) => Number(right.isCover) - Number(left.isCover) || left.sortOrder - right.sortOrder,
  );
  const imageMutationPending = uploadMutation.isPending || deleteMutation.isPending || coverMutation.isPending;

  function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) uploadMutation.mutate(file);
  }

  return (
    <Card className="overflow-hidden rounded-xl border-border/80 bg-card shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <h2 className="font-heading text-xl font-medium tracking-tight">{t("photosTitle")}</h2>
        <CardDescription>{t("photosDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
        <label className="flex w-fit cursor-pointer items-center gap-2 rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-disabled:cursor-not-allowed has-disabled:opacity-50">
          {uploadMutation.isPending ? t("uploadingPhoto") : t("uploadPhoto")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={imageMutationPending || images.length >= 20}
            onChange={handleUpload}
          />
        </label>
        <p className="text-xs leading-5 text-muted-foreground">{t("photoUploadLimit")}</p>
        {imagesQuery.isPending && (
          <div role="status" aria-label={t("loadingPhotos")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="aspect-4/3 w-full rounded-lg" />
            ))}
          </div>
        )}
        {imagesQuery.isError && (
          <Alert variant="destructive">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>{t("photoRequestFailed")}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => void imagesQuery.refetch()}>
                {t("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {imagesQuery.isSuccess && images.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-8 text-center">
            <ImageOff className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">{t("noPhotos")}</p>
          </div>
        )}
        {images.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            {images.map((image, index) => (
              <DraftPhoto
                key={`${image.id}-${imagesQuery.dataUpdatedAt}`}
                image={image}
                title={title}
                index={index}
                count={images.length}
                disabled={imageMutationPending}
                onDelete={() => {
                  deleteMutation.reset();
                  setDeleteTarget({
                    id: image.id,
                    label: t("photoAlt", { title: title || t("untitled"), index: index + 1, count: images.length }),
                  });
                }}
                onSetCover={() => coverMutation.mutate(image.id)}
                deleteLabel={t("deletePhoto")}
                coverLabel={t("makeCover")}
                coverStatus={t("coverPhoto")}
              />
            ))}
          </div>
        )}
        <DeleteConfirmationDialog
          open={deleteTarget !== null}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          onConfirm={() => {
            if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          }}
          description={t("confirmDeletePhoto", { photo: deleteTarget?.label ?? "" })}
          pending={deleteMutation.isPending}
          error={deleteMutation.isError ? t("photoUpdateFailed") : undefined}
        />
        {(uploadMutation.isError || coverMutation.isError) && (
          <Alert variant="destructive">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription>
              {uploadMutation.isError ? t("photoUploadFailed") : t("photoUpdateFailed")}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

function DraftPhoto({
  image,
  title,
  index,
  count,
  disabled,
  onDelete,
  onSetCover,
  deleteLabel,
  coverLabel,
  coverStatus,
}: {
  image: DraftPhoto;
  title: string;
  index: number;
  count: number;
  disabled: boolean;
  onDelete: () => void;
  onSetCover: () => void;
  deleteLabel: string;
  coverLabel: string;
  coverStatus: string;
}) {
  const [failed, setFailed] = useState(false);
  const t = useTranslations("SellerListings");
  const alt = t("photoAlt", { title: title || t("untitled"), index: index + 1, count });
  return (
    <article className="overflow-hidden rounded-xl border border-border/80 bg-card">
      <div className="relative aspect-4/3 bg-muted">
        {failed ? (
          <div role="status" className="flex h-full items-center justify-center px-4 text-sm text-muted-foreground">
            {t("photoFailed")}
          </div>
        ) : (
          <Image
            src={image.url}
            alt={alt}
            fill
            unoptimized
            referrerPolicy="no-referrer"
            className="object-contain"
            onError={() => setFailed(true)}
          />
        )}
        {image.isCover && (
          <span className="absolute top-2 left-2 rounded-md bg-background px-2 py-1 text-xs font-medium">
            {coverStatus}
          </span>
        )}
      </div>
      <div className="flex flex-wrap justify-between gap-2 p-3">
        <Button type="button" variant="outline" size="sm" disabled={disabled || image.isCover} onClick={onSetCover}>
          <Star aria-hidden="true" />
          {coverLabel}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={onDelete}
          aria-label={`${deleteLabel}: ${alt}`}
        >
          <Trash2 aria-hidden="true" />
          {deleteLabel}
        </Button>
      </div>
    </article>
  );
}
