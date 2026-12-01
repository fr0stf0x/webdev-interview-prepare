import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { LocalizedText } from "@/components/localized-text";

export function SectionCard({
  href,
  title,
  description,
  count,
}: {
  href: string;
  title: React.ReactNode;
  description: React.ReactNode;
  count: number;
}) {
  return (
    <Link href={href} className="block min-w-0">
      <Card className="min-w-0 transition-colors hover:border-foreground/30 active:bg-muted/50">
        <CardContent className="flex items-center justify-between gap-3 px-4">
          <div className="min-w-0">
            <p className="font-medium break-words">{title}</p>
            <p className="line-clamp-2 text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
            <span><LocalizedText id="questionCount" values={{ count }} /></span>
            <ChevronRight className="size-4" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
