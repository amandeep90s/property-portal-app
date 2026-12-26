"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { MAX_AVATAR_BYTES } from "@repo/contracts";
import { CircleUserRound, ImagePlus, Trash2, TriangleAlert } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { unwrapApiAction } from "@/lib/api-action-result";
import {
  getProfileAvatarAction,
  removeProfileAvatarAction,
  uploadProfileAvatarAction,
} from "../lib/profile-avatar-actions";

export function ProfileAvatarEditor({ userId }: { userId: string }) {
  const t = useTranslations("Account.avatar");
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [invalidFile, setInvalidFile] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const previewRetried = useRef(false);
  const avatarQueryKey = ["profile-avatar", userId] as const;
  const avatar = useQuery({
    queryKey: avatarQueryKey,
    queryFn: async () => unwrapApiAction(await getProfileAvatarAction()),
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retry: false,
  });
  const updateAvatar = (data: { url: string | null }) => {
    previewRetried.current = false;
    setFailedUrl(null);
    queryClient.setQueryData(avatarQueryKey, data);
  };
  const upload = useMutation({
    onMutate: () => queryClient.cancelQueries({ queryKey: avatarQueryKey }),
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.set("file", file);
      return unwrapApiAction(await uploadProfileAvatarAction(formData));
    },
    onSuccess: updateAvatar,
  });
  const remove = useMutation({
    onMutate: () => queryClient.cancelQueries({ queryKey: avatarQueryKey }),
    mutationFn: async () => unwrapApiAction(await removeProfileAvatarAction()),
    onSuccess: (data) => {
      updateAvatar(data);
      setConfirmOpen(false);
    },
  });
  const pending = upload.isPending || remove.isPending;

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    upload.reset();
    remove.reset();
    const invalid =
      file.size < 1 || file.size > MAX_AVATAR_BYTES || !["image/jpeg", "image/png", "image/webp"].includes(file.type);
    setInvalidFile(invalid);
    if (!invalid) upload.mutate(file);
  }

  return (
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader>
        <h2 className="text-lg font-semibold tracking-tight">{t("title")}</h2>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {avatar.isPending ? (
          <Skeleton className="size-20 rounded-full" />
        ) : avatar.isError ? (
          <Alert variant="destructive">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription className="flex flex-wrap items-center gap-3">
              {t("loadFailed")}
              <Button variant="outline" size="sm" onClick={() => void avatar.refetch()}>
                {t("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <Avatar className="size-20">
              {avatar.data?.url && failedUrl !== avatar.data.url && (
                <AvatarImage
                  key={avatar.data.url}
                  src={avatar.data.url}
                  alt={t("title")}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setFailedUrl(avatar.data?.url ?? null);
                    // A cached signed URL can expire before the preview is mounted again.
                    if (!previewRetried.current) {
                      previewRetried.current = true;
                      void avatar.refetch();
                    }
                  }}
                />
              )}
              <AvatarFallback>
                <CircleUserRound className="size-9" aria-hidden="true" />
              </AvatarFallback>
            </Avatar>
            {failedUrl && failedUrl === avatar.data?.url && (
              <p role="status" className="text-sm text-muted-foreground">
                {t("imageFailed")}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <label
                className={`flex items-center gap-2 rounded-md border border-input px-4 py-2 text-sm font-medium focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring ${pending ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-muted"}`}
              >
                <ImagePlus className="size-4" aria-hidden="true" />
                {upload.isPending ? t("uploading") : avatar.data?.url ? t("replace") : t("upload")}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={pending}
                  onChange={handleFile}
                />
              </label>
              {avatar.data?.url && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => {
                    remove.reset();
                    setConfirmOpen(true);
                  }}
                >
                  <Trash2 aria-hidden="true" />
                  {t("remove")}
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{t("limit")}</p>
          </>
        )}
        {(invalidFile || upload.isError) && (
          <Alert variant="destructive">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription>{invalidFile ? t("invalidFile") : t("uploadFailed")}</AlertDescription>
          </Alert>
        )}
        {(upload.isSuccess || remove.isSuccess) && (
          <p role="status" className="text-sm text-muted-foreground">
            {remove.isSuccess ? t("removed") : t("uploaded")}
          </p>
        )}
        <DeleteConfirmationDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          onConfirm={() => remove.mutate()}
          description={t("confirmRemove")}
          pending={remove.isPending}
          error={remove.isError ? t("removeFailed") : undefined}
        />
      </CardContent>
    </Card>
  );
}
