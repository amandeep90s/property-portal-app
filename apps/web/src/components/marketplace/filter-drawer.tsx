"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useIsCompactViewport } from "@/hooks/use-mobile";

type FilterDrawerProps = {
  title: string;
  description: string;
  triggerLabel: string;
  closeLabel: string;
  activeCount: number;
  activeCountLabel: string;
  children: (close: () => void) => ReactNode;
};

export function FilterDrawer({
  title,
  description,
  triggerLabel,
  closeLabel,
  activeCount,
  activeCountLabel,
  children,
}: FilterDrawerProps) {
  const [open, setOpen] = useState(false);
  const isCompact = useIsCompactViewport();
  const close = () => setOpen(false);

  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
      swipeDirection={isCompact ? "down" : "right"}
      showSwipeHandle={isCompact}
    >
      <DrawerTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="h-auto min-h-11 w-full justify-between gap-3 bg-card px-4 py-2.5 text-left lg:w-auto lg:min-w-44"
          />
        }
      >
        <span className="inline-flex min-w-0 items-center gap-2">
          <SlidersHorizontal className="text-primary" aria-hidden="true" />
          <span className="truncate">{triggerLabel}</span>
        </span>
        {activeCount > 0 && (
          <>
            <span
              aria-hidden="true"
              className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground tabular-nums"
            >
              {activeCount}
            </span>
            <span className="sr-only">{activeCountLabel}</span>
          </>
        )}
      </DrawerTrigger>
      <DrawerContent className="bg-card data-[swipe-axis=x]:sm:[--drawer-content-width:28rem]">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 pb-4 pt-4 sm:px-6">
          <div className="min-w-0 space-y-1">
            <DrawerTitle className="text-lg">{title}</DrawerTitle>
            <DrawerDescription className="text-pretty leading-6">{description}</DrawerDescription>
          </div>
          <DrawerClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={closeLabel}
                className="-mr-1.5 shrink-0 text-muted-foreground"
              />
            }
          >
            <X aria-hidden="true" />
          </DrawerClose>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children(close)}</div>
      </DrawerContent>
    </Drawer>
  );
}
