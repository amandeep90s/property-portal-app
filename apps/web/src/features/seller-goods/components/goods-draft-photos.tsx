"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImageOff, Star, Trash2, TriangleAlert } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { type ChangeEvent, useState } from "react";

import type { GoodsImageListResponse } from "@repo/contracts";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { goodsApi } from "../lib/goods-api";

export function GoodsDraftPhotos({ draftId, title }: { draftId: string; title: string }) {
  const t = useTranslations("SellerGoods");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const client = useQueryClient();
  const queryKey = ["seller-goods-images", draftId];
  const imagesQuery = useQuery({
    queryKey,
    queryFn: () => goodsApi.getImages(draftId),
    staleTime: 50_000,
    gcTime: 0,
    refetchInterval: 50_000,
    refetchOnWindowFocus: true,
    retry: false,
  });
  const refresh = () => client.invalidateQueries({ queryKey });
  const upload = useMutation({
    mutationFn: (data: FormData) => goodsApi.uploadImage(draftId, data),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => goodsApi.deleteImage(draftId, id),
    onSuccess: async () => {
      setDeleteTarget(null);
      await refresh();
    },
  });
  const cover = useMutation({ mutationFn: (id: string) => goodsApi.setCover(draftId, id), onSuccess: refresh });
  const photos: GoodsImageListResponse["items"] = imagesQuery.data?.items ?? [];
  const pending = upload.isPending || remove.isPending || cover.isPending;

  function onUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) {
      const data = new FormData();
      data.set("file", file);
      upload.mutate(data);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-5xl overflow-hidden rounded-xl border-border/80 bg-card shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <h2 className="font-heading text-xl font-medium tracking-tight">{t("photosTitle")}</h2>
        <CardDescription>{t("photosDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-5 sm:p-7">
        <label className="flex w-fit cursor-pointer items-center rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-disabled:cursor-not-allowed has-disabled:opacity-50">
          {upload.isPending ? t("uploadingPhoto") : t("uploadPhoto")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={pending || photos.length >= 12}
            onChange={onUpload}
          />
        </label>
        {imagesQuery.isPending && (
          <div role="status" aria-label={t("loadingPhotos")} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="aspect-4/3 rounded-lg" />
            ))}
          </div>
        )}
        {imagesQuery.isError && (
          <Alert variant="destructive">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription className="flex items-center justify-between gap-3">
              <span>{t("photoRequestFailed")}</span>
              <Button variant="outline" size="sm" onClick={() => void imagesQuery.refetch()}>
                {t("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {imagesQuery.isSuccess && photos.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-8 text-center">
            <ImageOff className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">{t("noPhotos")}</p>
          </div>
        )}
        {photos.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo, index) => (
              <div key={`${photo.id}-${imagesQuery.dataUpdatedAt}`} className="space-y-2">
                <div className="relative aspect-4/3 overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={photo.url}
                    alt={t("photoAlt", { title: title || t("untitled"), index: index + 1, count: photos.length })}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  {photo.isCover && (
                    <span className="absolute left-2 top-2 rounded-md bg-background/90 px-2 py-1 text-xs">
                      {t("coverPhoto")}
                    </span>
                  )}
                </div>
                <div className="flex justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pending || photo.isCover}
                    onClick={() => cover.mutate(photo.id)}
                  >
                    {photo.isCover ? <Star fill="currentColor" /> : <Star />}
                    {t("makeCover")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("deletePhoto")}
                    disabled={pending}
                    onClick={() => setDeleteTarget(photo.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        {(upload.isError || cover.isError) && (
          <Alert variant="destructive">
            <AlertDescription>{upload.isError ? t("photoUploadFailed") : t("photoUpdateFailed")}</AlertDescription>
          </Alert>
        )}
      </CardContent>
      <DeleteConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget);
        }}
        description={t("confirmDeletePhoto", { photo: deleteTarget ?? "" })}
        pending={remove.isPending}
        error={remove.isError ? t("photoUpdateFailed") : undefined}
      />
    </Card>
  );
}
