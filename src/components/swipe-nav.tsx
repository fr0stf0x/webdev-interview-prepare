"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/language-provider";

const SWIPE_THRESHOLD = 60;

export function SwipeNav({
  prevUrl,
  nextUrl,
  children,
}: {
  prevUrl: string | null;
  nextUrl: string | null;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0 && nextUrl) router.push(nextUrl);
    if (dx > 0 && prevUrl) router.push(prevUrl);
  };

  return (
    <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {children}
      <div className="mt-6 flex items-center justify-between gap-2 border-t pt-4">
        {prevUrl ? (
          <Button variant="outline" size="sm" className="gap-1" render={<Link href={prevUrl} />}>
            <ChevronLeft className="size-4" />
            {t("previous")}
          </Button>
        ) : (
          <Button variant="outline" size="sm" className="gap-1" disabled>
            <ChevronLeft className="size-4" />
            {t("previous")}
          </Button>
        )}
        {nextUrl ? (
          <Button variant="outline" size="sm" className="gap-1" render={<Link href={nextUrl} />}>
            {t("next")}
            <ChevronRight className="size-4" />
          </Button>
        ) : (
          <Button variant="outline" size="sm" className="gap-1" disabled>
            {t("next")}
            <ChevronRight className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
