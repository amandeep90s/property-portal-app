"use client";

import { MutationCache, type MutationCacheConfig, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { type ReactNode, useCallback, useEffect, useState } from "react";

import { toast } from "@/components/ui/toast";

export function QueryProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("Notifications");
  const successMessage = t("success");
  const onMutationSuccess = useCallback<NonNullable<MutationCacheConfig["onSuccess"]>>(
    (_data, _variables, _onMutateResult, mutation) => {
      if (mutation.meta?.showSuccessToast !== false) {
        toast.add({ type: "success", title: successMessage });
      }
    },
    [successMessage],
  );
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
          },
        },
        mutationCache: new MutationCache({
          onSuccess: onMutationSuccess,
        }),
      }),
  );
  useEffect(() => {
    queryClient.getMutationCache().config.onSuccess = onMutationSuccess;
  }, [onMutationSuccess, queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
