"use client";

import { CircleUserRound } from "lucide-react";
import { useRef, useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";

import { useProfileAvatarQuery } from "../lib/use-profile-avatar-query";

export function AccountAvatar({
  userId,
  name,
  className,
  roundedSquare = false,
}: {
  userId?: string;
  name: string;
  className?: string;
  roundedSquare?: boolean;
}) {
  const avatar = useProfileAvatarQuery(userId);
  const retried = useRef(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = avatar.data?.url;
  return (
    <Avatar className={className}>
      {url && failedUrl !== url && (
        <AvatarImage
          key={url}
          src={url}
          alt=""
          referrerPolicy="no-referrer"
          className={roundedSquare ? "rounded-lg" : undefined}
          onError={() => {
            setFailedUrl(url);
            if (!retried.current) {
              retried.current = true;
              void avatar.refetch({ cancelRefetch: false });
            }
          }}
        />
      )}
      <AvatarFallback className={roundedSquare ? "rounded-lg" : undefined}>
        {getInitials(name) || <CircleUserRound className="size-4" aria-hidden="true" />}
      </AvatarFallback>
    </Avatar>
  );
}
