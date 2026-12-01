"use client";

import { Lightbulb } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function HintsProgressive({ hints }: { hints: string[] }) {
  const [shown, setShown] = useState(0);

  return (
    <div className="space-y-2">
      {hints.slice(0, shown).map((hint, i) => (
        <div key={i} className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">
          <span className="font-medium text-muted-foreground">Gợi ý {i + 1}: </span>
          {hint}
        </div>
      ))}
      {shown < hints.length && (
        <Button variant="outline" size="sm" className="gap-2" onClick={() => setShown((s) => s + 1)}>
          <Lightbulb className="size-4" />
          Xem gợi ý {shown + 1}/{hints.length}
        </Button>
      )}
    </div>
  );
}
