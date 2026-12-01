"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AnswerReveal({ children }: { children: React.ReactNode }) {
  const [revealed, setRevealed] = useState(false);

  if (!revealed) {
    return (
      <Button onClick={() => setRevealed(true)} className="gap-2">
        <Eye className="size-4" />
        Xem đáp án
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      {children}
      <Button variant="ghost" size="sm" onClick={() => setRevealed(false)} className="gap-2 text-muted-foreground">
        <EyeOff className="size-4" />
        Ẩn đáp án
      </Button>
    </div>
  );
}
