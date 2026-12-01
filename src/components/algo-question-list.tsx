"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AlgoQuestion } from "@/lib/content/types";

export function AlgoQuestionList({
  sectionSlug,
  questions,
}: {
  sectionSlug: string;
  questions: AlgoQuestion[];
}) {
  const [difficulty, setDifficulty] = useState<string>("all");
  const [pattern, setPattern] = useState<string>("all");

  const allPatterns = useMemo(() => {
    const set = new Set<string>();
    for (const q of questions) set.add(q.pattern);
    return Array.from(set).sort();
  }, [questions]);

  const filtered = questions.filter((q) => {
    if (difficulty !== "all" && q.difficulty !== difficulty) return false;
    if (pattern !== "all" && q.pattern !== pattern) return false;
    return true;
  });

  if (questions.length === 0) {
    return (
      <EmptyState title="Mục này chưa có bài nào" description="Nội dung đang được chuẩn hoá, quay lại sau." />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Select value={difficulty} onValueChange={(v) => setDifficulty(v ?? "all")}>
          <SelectTrigger className="w-[130px]" size="sm">
            <SelectValue placeholder="Difficulty" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Mọi độ khó</SelectItem>
            <SelectItem value="easy">Easy</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="hard">Hard</SelectItem>
          </SelectContent>
        </Select>
        <Select value={pattern} onValueChange={(v) => setPattern(v ?? "all")}>
          <SelectTrigger className="w-[150px]" size="sm">
            <SelectValue placeholder="Pattern" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Mọi pattern</SelectItem>
            {allPatterns.map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Không có bài phù hợp" description="Thử bỏ bớt điều kiện lọc." />
      ) : (
        <ul className="space-y-2">
          {filtered.map((q) => (
            <li key={q.id}>
              <Link
                href={`/algo/${sectionSlug}/${q.id}`}
                className="block rounded-lg border px-4 py-3 transition-colors hover:border-foreground/30 active:bg-muted/50"
              >
                <p className="font-medium">{q.title}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{q.difficulty}</Badge>
                  <Badge variant="outline">{q.pattern}</Badge>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
